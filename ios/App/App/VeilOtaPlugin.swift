import Foundation
import CryptoKit
import WebKit
import Capacitor

@objc(VeilOtaPlugin)
public class VeilOtaPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VeilOtaPlugin"
    public let jsName = "VeilOta"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "checkAndDownload", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "applyUpdate", returnType: CAPPluginReturnPromise)
    ]

    private static let defaultOrigin = "https://veil-chat.ayanpratap5.workers.dev"
    private static let publicKeySpkiB64 =
        "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAErGmGIeoa8k84FbVYOPYx86W+pWLCPU0008YYX7NJSVzLIAHHfOO3gfefWWJqG9LcrQyYuG12hL6OSj8CYBTScA=="
    private static let versionKey = "veil_ota_version"
    private static let appVersionKey = "veil_ota_app_version"

    private static func otaRootDir() -> URL? {
        guard let lib = FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask).first else {
            return nil
        }
        return lib.appendingPathComponent("NoCloud", isDirectory: true)
            .appendingPathComponent("veil_ota", isDirectory: true)
    }

    public static func activeBundleDir() -> URL? {
        return otaRootDir()?.appendingPathComponent("active", isDirectory: true)
    }

    public static func clearStoredOta() {
        UserDefaults.standard.removeObject(forKey: versionKey)
        UserDefaults.standard.removeObject(forKey: appVersionKey)
        if let root = otaRootDir() {
            try? FileManager.default.removeItem(at: root)
        }
    }

    private static func currentAppVersion() -> String {
        return (Bundle.main.infoDictionary?["CFBundleVersion"] as? String) ?? "1"
    }

    private static func currentOtaVersion() -> Int64 {
        let savedApp = UserDefaults.standard.string(forKey: appVersionKey) ?? ""
        guard savedApp == currentAppVersion(),
              let active = activeBundleDir(),
              FileManager.default.fileExists(atPath: active.appendingPathComponent("index.html").path) else {
            return 0
        }
        return Int64(UserDefaults.standard.integer(forKey: versionKey)) != 0
            ? Int64(UserDefaults.standard.double(forKey: versionKey))
            : Int64(UserDefaults.standard.object(forKey: versionKey) as? Int64 ?? 0)
    }

    private static func sha256Hex(_ data: Data) -> String {
        let digest = SHA256.hash(data: data)
        return digest.map { String(format: "%02x", $0) }.joined()
    }

    private static func verifyManifest(_ dict: [String: Any]) -> Bool {
        guard let platform = dict["platform"] as? String, platform == "ios",
              let versionNum = dict["version"] as? NSNumber,
              let bundleHash = dict["bundleHash"] as? String,
              let sigB64 = dict["signature"] as? String,
              let files = dict["files"] as? [String: [String: Any]] else {
            return false
        }

        let sortedPaths = files.keys.sorted()
        var lines: [String] = []
        lines.reserveCapacity(sortedPaths.count)
        for rel in sortedPaths {
            guard let hash = files[rel]?["sha256"] as? String else { return false }
            lines.append("\(rel):\(hash)")
        }
        let canonicalLines = lines.joined(separator: "\n")
        guard let linesData = canonicalLines.data(using: .utf8),
              sha256Hex(linesData) == bundleHash else {
            return false
        }

        guard let spkiData = Data(base64Encoded: publicKeySpkiB64),
              let sigData = Data(base64Encoded: sigB64) else {
            return false
        }

        let canonicalMsg = "veil-ota-v1:\(platform):\(versionNum.int64Value):\(bundleHash)"
        guard let msgData = canonicalMsg.data(using: .utf8) else { return false }

        do {
            let pubKey = try P256.Signing.PublicKey(derRepresentation: spkiData)
            let sig = try P256.Signing.ECDSASignature(derRepresentation: sigData)
            return pubKey.isValidSignature(sig, for: msgData)
        } catch {
            return false
        }
    }

    @objc func getStatus(_ call: CAPPluginCall) {
        let ver = Self.currentOtaVersion()
        call.resolve([
            "platform": "ios",
            "version": NSNumber(value: ver),
            "appVersion": Self.currentAppVersion()
        ])
    }

    @objc func checkAndDownload(_ call: CAPPluginCall) {
        let rawOrigin = (call.getString("baseUrl") ?? Self.defaultOrigin)
            .trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        let origin = rawOrigin.isEmpty ? Self.defaultOrigin : rawOrigin

        guard let manifestUrl = URL(string: "\(origin)/ota/ios/manifest.json") else {
            call.reject("Invalid OTA manifest URL.")
            return
        }

        Task {
            do {
                var req = URLRequest(url: manifestUrl, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
                req.setValue("no-cache", forHTTPHeaderField: "Cache-Control")
                let (data, response) = try await URLSession.shared.data(for: req)
                if let http = response as? HTTPURLResponse, http.statusCode != 200 {
                    call.resolve([
                        "updated": false,
                        "platform": "ios",
                        "version": NSNumber(value: Self.currentOtaVersion())
                    ])
                    return
                }

                guard let dict = try JSONSerialization.jsonObject(with: data) as? [String: Any],
                      Self.verifyManifest(dict),
                      let versionNum = dict["version"] as? NSNumber,
                      let files = dict["files"] as? [String: [String: Any]] else {
                    call.reject("OTA manifest verification failed.")
                    return
                }

                let nextVer = versionNum.int64Value
                let curVer = Self.currentOtaVersion()
                if nextVer <= curVer {
                    call.resolve([
                        "updated": false,
                        "platform": "ios",
                        "version": NSNumber(value: curVer)
                    ])
                    return
                }

                guard let root = Self.otaRootDir(),
                      let active = Self.activeBundleDir() else {
                    call.reject("Could not resolve OTA storage directory.")
                    return
                }
                let staging = root.appendingPathComponent("staging", isDirectory: true)
                let fm = FileManager.default
                try? fm.removeItem(at: staging)
                try fm.createDirectory(at: staging, withIntermediateDirectories: true)

                for (relPath, meta) in files {
                    guard let expectedHash = meta["sha256"] as? String else {
                        throw NSError(domain: "VeilOta", code: 2, userInfo: [NSLocalizedDescriptionKey: "Missing hash for \(relPath)"])
                    }
                    let target = staging.appendingPathComponent(relPath).standardizedFileURL
                    let stagingStd = staging.standardizedFileURL
                    guard target.path.hasPrefix(stagingStd.path + "/") else {
                        throw NSError(domain: "VeilOta", code: 3, userInfo: [NSLocalizedDescriptionKey: "Unsafe OTA path \(relPath)"])
                    }

                    let encodedRel = relPath
                        .split(separator: "/")
                        .map { String($0).addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? String($0) }
                        .joined(separator: "/")
                    guard let fileUrl = URL(string: "\(origin)/ota/ios/files/\(encodedRel)") else {
                        throw NSError(domain: "VeilOta", code: 4, userInfo: [NSLocalizedDescriptionKey: "Invalid file URL \(relPath)"])
                    }

                    let fileReq = URLRequest(url: fileUrl, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30)
                    let (fileData, fileResp) = try await URLSession.shared.data(for: fileReq)
                    if let http = fileResp as? HTTPURLResponse, http.statusCode != 200 {
                        throw NSError(domain: "VeilOta", code: 5, userInfo: [NSLocalizedDescriptionKey: "HTTP \(http.statusCode) for \(relPath)"])
                    }
                    if Self.sha256Hex(fileData) != expectedHash {
                        throw NSError(domain: "VeilOta", code: 6, userInfo: [NSLocalizedDescriptionKey: "SHA-256 mismatch for \(relPath)"])
                    }
                    try fm.createDirectory(at: target.deletingLastPathComponent(), withIntermediateDirectories: true)
                    try fileData.write(to: target, options: .atomic)
                }

                let backup = root.appendingPathComponent("backup", isDirectory: true)
                try? fm.removeItem(at: backup)
                if fm.fileExists(atPath: active.path) {
                    try fm.moveItem(at: active, to: backup)
                }
                try fm.moveItem(at: staging, to: active)
                try? fm.removeItem(at: backup)

                UserDefaults.standard.set(NSNumber(value: nextVer), forKey: Self.versionKey)
                UserDefaults.standard.set(Self.currentAppVersion(), forKey: Self.appVersionKey)

                call.resolve([
                    "updated": true,
                    "platform": "ios",
                    "version": NSNumber(value: nextVer)
                ])
            } catch {
                call.reject("OTA update failed: \(error.localizedDescription)")
            }
        }
    }

    @objc func applyUpdate(_ call: CAPPluginCall) {
        guard let active = Self.activeBundleDir(),
              FileManager.default.fileExists(atPath: active.appendingPathComponent("index.html").path) else {
            call.reject("No downloaded OTA bundle available.")
            return
        }
        DispatchQueue.main.async { [weak self] in
            let types: Set<String> = [WKWebsiteDataTypeDiskCache, WKWebsiteDataTypeMemoryCache]
            WKWebsiteDataStore.default().removeData(ofTypes: types, modifiedSince: .distantPast) {
                if let vc = self?.bridge?.viewController as? CAPBridgeViewController {
                    vc.setServerBasePath(path: active.path)
                }
                call.resolve(["applied": true])
            }
        }
    }
}
