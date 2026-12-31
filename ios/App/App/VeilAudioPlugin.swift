import Foundation
import AVFoundation
import UIKit
import UserNotifications
import BackgroundTasks
import CryptoKit
import Security
import Capacitor

struct BgWatcherEntry: Codable {
    let contactId: String
    let contactName: String
    let channelHash: String
    let aesKeyB64: String
}

struct BgWatcherConfig: Codable {
    let enabled: Bool
    let wsBase: String
    let ownPrefix: String
    let peerId: String
    let previews: String
    let watchers: [BgWatcherEntry]
}

final class VeilBgWatcherManager: NSObject {
    static let shared = VeilBgWatcherManager()
    static let refreshTaskId = "com.veil.chat.relay-refresh"
    private let keychainService = "com.veil.chat.bgwatchers"
    private let keychainAccount = "watchers_v1"

    private let lock = NSLock()
    private var session: URLSession?
    private var tasks: [URLSessionWebSocketTask] = []
    private var bgTaskId: UIBackgroundTaskIdentifier = .invalid
    private var seenIds: Set<String> = []
    private var isActive = false

    func saveConfig(_ config: BgWatcherConfig) {
        guard let data = try? JSONEncoder().encode(config) else { return }
        let delQuery: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: keychainAccount
        ]
        SecItemDelete(delQuery as CFDictionary)
        let addQuery: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: keychainAccount,
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
            kSecValueData as String: data
        ]
        SecItemAdd(addQuery as CFDictionary, nil)
    }

    func clearConfig() {
        stopWatchers()
        let delQuery: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: keychainAccount
        ]
        SecItemDelete(delQuery as CFDictionary)
    }

    func loadConfig() -> BgWatcherConfig? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: keychainAccount,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var item: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &item)
        guard status == errSecSuccess, let data = item as? Data else { return nil }
        return try? JSONDecoder().decode(BgWatcherConfig.self, from: data)
    }

    func startBackgroundSession() {
        lock.lock()
        let alreadyActive = isActive
        lock.unlock()
        if alreadyActive { return }
        guard let config = loadConfig(), config.enabled, !config.watchers.isEmpty else { return }
        if Thread.isMainThread {
            if self.bgTaskId == .invalid {
                self.bgTaskId = UIApplication.shared.beginBackgroundTask(withName: "HusshBgRelay") { [weak self] in
                    self?.stopWatchers()
                }
            }
            self.scheduleRefreshTask()
            self.openSockets(config: config)
        } else {
            DispatchQueue.main.async {
                self.startBackgroundSession()
            }
        }
    }

    func stopWatchers() {
        lock.lock()
        isActive = false
        let currentTasks = tasks
        tasks.removeAll()
        let currentSession = session
        session = nil
        lock.unlock()

        for t in currentTasks {
            t.cancel(with: .normalClosure, reason: nil)
        }
        currentSession?.invalidateAndCancel()

        DispatchQueue.main.async {
            if self.bgTaskId != .invalid {
                UIApplication.shared.endBackgroundTask(self.bgTaskId)
                self.bgTaskId = .invalid
            }
        }
    }

    func scheduleRefreshTask() {
        let req = BGAppRefreshTaskRequest(identifier: Self.refreshTaskId)
        req.earliestBeginDate = Date(timeIntervalSinceNow: 5 * 60)
        try? BGTaskScheduler.shared.submit(req)
    }

    func runQuickRefresh(task: BGAppRefreshTask) {
        scheduleRefreshTask()
        guard let config = loadConfig(), config.enabled, !config.watchers.isEmpty else {
            task.setTaskCompleted(success: true)
            return
        }
        var completed = false
        let finishOnce: (Bool) -> Void = { ok in
            self.lock.lock()
            if completed {
                self.lock.unlock()
                return
            }
            completed = true
            self.lock.unlock()
            self.stopWatchers()
            task.setTaskCompleted(success: ok)
        }
        task.expirationHandler = {
            finishOnce(false)
        }
        openSockets(config: config)
        DispatchQueue.global(qos: .utility).asyncAfter(deadline: .now() + 10.0) {
            finishOnce(true)
        }
    }

    private func openSockets(config: BgWatcherConfig) {
        lock.lock()
        for t in tasks { t.cancel(with: .normalClosure, reason: nil) }
        tasks.removeAll()
        session?.invalidateAndCancel()

        let cfg = URLSessionConfiguration.default
        cfg.waitsForConnectivity = true
        let newSession = URLSession(configuration: cfg)
        self.session = newSession
        self.isActive = true

        var created: [URLSessionWebSocketTask] = []
        let encodedPeer = config.peerId.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? config.peerId
        for w in config.watchers {
            let rawUrl = "\(config.wsBase)/ws/\(w.channelHash)?peer=\(encodedPeer)&bg=1"
            guard let url = URL(string: rawUrl) else { continue }
            let wsTask = newSession.webSocketTask(with: url)
            created.append(wsTask)
            wsTask.resume()
            listen(wsTask: wsTask, watcher: w, config: config)
        }
        self.tasks = created
        lock.unlock()
    }

    private func listen(wsTask: URLSessionWebSocketTask, watcher: BgWatcherEntry, config: BgWatcherConfig) {
        wsTask.receive { [weak self] result in
            guard let self = self else { return }
            self.lock.lock()
            let active = self.isActive
            self.lock.unlock()
            guard active else { return }

            if case .success(let message) = result {
                var rawData: Data?
                switch message {
                case .string(let text):
                    rawData = text.data(using: .utf8)
                case .data(let data):
                    rawData = data
                @unknown default:
                    break
                }
                if let rawData = rawData {
                    self.handleFrame(data: rawData, watcher: watcher, config: config)
                }
                self.listen(wsTask: wsTask, watcher: watcher, config: config)
            }
        }
    }

    private func handleFrame(data: Data, watcher: BgWatcherEntry, config: BgWatcherConfig) {
        guard let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              (obj["type"] as? String) == "relay" else { return }
        if let from = obj["from"] as? String, !config.ownPrefix.isEmpty, from.hasPrefix(config.ownPrefix) {
            return
        }
        guard let payload = obj["payload"] as? [String: Any],
              let ivB64 = payload["iv"] as? String,
              let ctB64 = payload["ct"] as? String,
              let ivData = Data(base64Encoded: ivB64),
              let ctData = Data(base64Encoded: ctB64),
              ctData.count > 16,
              let keyData = Data(base64Encoded: watcher.aesKeyB64) else { return }

        do {
            let nonce = try AES.GCM.Nonce(data: ivData)
            let cipherText = ctData.dropLast(16)
            let tag = ctData.suffix(16)
            let sealedBox = try AES.GCM.SealedBox(nonce: nonce, ciphertext: cipherText, tag: tag)
            let symKey = SymmetricKey(data: keyData)
            let aad = Data(watcher.channelHash.utf8)
            let plainData = try AES.GCM.open(sealedBox, using: symKey, authenticating: aad)
            guard let ev = try? JSONSerialization.jsonObject(with: plainData) as? [String: Any],
                  let kind = ev["kind"] as? String else { return }

            if kind == "chat-msg", let msgObj = ev["msg"] as? [String: Any] {
                let msgId = (msgObj["id"] as? String) ?? UUID().uuidString
                if !markSeenIfNew("msg_\(msgId)") { return }
                let previewText = buildMsgPreview(msgObj: msgObj)
                let mode = config.previews
                let title = (mode == "Hidden") ? "Hussh" : watcher.contactName
                let body = (mode == "Name & Text") ? previewText : "New encrypted message"
                Self.postLocalNotification(
                    id: "msg_\(watcher.contactId)",
                    title: title,
                    body: body,
                    contactId: watcher.contactId,
                    isCall: false
                )
            } else if kind == "call-offer" {
                let fromKey = (obj["from"] as? String) ?? watcher.contactId
                if !markSeenIfNew("call_\(fromKey)_\(Int(Date().timeIntervalSince1970 / 10))") { return }
                let callKind = (ev["callKind"] as? String) == "video" ? "video" : "voice"
                Self.postLocalNotification(
                    id: "call_\(watcher.contactId)",
                    title: watcher.contactName,
                    body: callKind == "video" ? "Incoming video call..." : "Incoming voice call...",
                    contactId: watcher.contactId,
                    isCall: true
                )
            } else if kind == "call-end" {
                let nid = "call_\(watcher.contactId)"
                let center = UNUserNotificationCenter.current()
                center.removePendingNotificationRequests(withIdentifiers: [nid])
                center.removeDeliveredNotifications(withIdentifiers: [nid])
            }
        } catch {
            // Ignore undecryptable frame
        }
    }

    private func markSeenIfNew(_ key: String) -> Bool {
        lock.lock()
        defer { lock.unlock() }
        if seenIds.contains(key) { return false }
        if seenIds.count > 400 { seenIds.removeAll() }
        seenIds.insert(key)
        return true
    }

    private func buildMsgPreview(msgObj: [String: Any]) -> String {
        if let txt = msgObj["text"] as? String, !txt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            return txt.trimmingCharacters(in: .whitespacesAndNewlines)
        }
        if msgObj["viewOnce"] != nil { return "View-once media" }
        if msgObj["voice"] != nil { return "Voice message" }
        if msgObj["video"] != nil { return "Video" }
        if msgObj["photo"] != nil { return "Photo" }
        if msgObj["doc"] != nil { return "Document" }
        if msgObj["location"] != nil { return "Location" }
        if msgObj["contactCard"] != nil { return "Contact" }
        return "New encrypted message"
    }

    static func postLocalNotification(
        id: String,
        title: String,
        body: String,
        contactId: String,
        isCall: Bool,
        completion: ((Bool, Error?) -> Void)? = nil
    ) {
        let center = UNUserNotificationCenter.current()
        let schedule = {
            let content = UNMutableNotificationContent()
            content.title = title
            content.body = body
            content.sound = .default
            if !contactId.isEmpty {
                content.userInfo = ["contactId": contactId]
            }
            if isCall {
                content.categoryIdentifier = "HUSSH_CALL"
            }
            let req = UNNotificationRequest(identifier: id, content: content, trigger: nil)
            center.add(req) { err in
                completion?(err == nil, err)
            }
        }
        center.getNotificationSettings { settings in
            if settings.authorizationStatus == .notDetermined {
                center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
                    if granted {
                        schedule()
                    } else {
                        completion?(false, nil)
                    }
                }
            } else if settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional || settings.authorizationStatus == .ephemeral {
                schedule()
            } else {
                completion?(false, nil)
            }
        }
    }
}

@objc(VeilAudioPlugin)
public class VeilAudioPlugin: CAPPlugin, CAPBridgedPlugin, NotificationHandlerProtocol {
    public let identifier = "VeilAudioPlugin"
    public let jsName = "VeilAudio"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setSpeakerphoneOn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listAudioRoutes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setAudioRoute", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setProximityEnabled", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "resetAudioRoute", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hapticFeedback", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getNotificationPermissionStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestNotificationPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showNotification", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelNotification", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "syncBackgroundWatchers", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clearBackgroundWatchers", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "consumePendingNotificationContact", returnType: CAPPluginReturnPromise)
    ]

    private var pendingTappedContactId: String?
    private var resignObserver: NSObjectProtocol?
    private var bgObserver: NSObjectProtocol?
    private var activeObserver: NSObjectProtocol?
    private var routeObserver: NSObjectProtocol?
    private var desiredRoute: String?
    private var enforcingRouteLock = false

    override public func load() {
        super.load()
        bridge?.notificationRouter.localNotificationHandler = self
        resignObserver = NotificationCenter.default.addObserver(
            forName: UIApplication.willResignActiveNotification,
            object: nil,
            queue: .main
        ) { _ in
            VeilBgWatcherManager.shared.startBackgroundSession()
        }
        bgObserver = NotificationCenter.default.addObserver(
            forName: UIApplication.didEnterBackgroundNotification,
            object: nil,
            queue: .main
        ) { _ in
            VeilBgWatcherManager.shared.startBackgroundSession()
        }
        activeObserver = NotificationCenter.default.addObserver(
            forName: UIApplication.didBecomeActiveNotification,
            object: nil,
            queue: .main
        ) { _ in
            VeilBgWatcherManager.shared.stopWatchers()
        }
        routeObserver = NotificationCenter.default.addObserver(
            forName: AVAudioSession.routeChangeNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            guard let self = self, self.desiredRoute == "earpiece", !self.enforcingRouteLock else { return }
            let session = AVAudioSession.sharedInstance()
            if self.currentRouteKind(session) == "speaker" {
                self.enforcingRouteLock = true
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.08) {
                    defer { self.enforcingRouteLock = false }
                    guard self.desiredRoute == "earpiece" else { return }
                    let s = AVAudioSession.sharedInstance()
                    if s.category != .playAndRecord || s.mode != .voiceChat || s.categoryOptions.contains(.defaultToSpeaker) || s.categoryOptions.contains(.allowBluetoothA2DP) {
                        try? s.setCategory(.playAndRecord, mode: .voiceChat, options: [.allowBluetooth])
                    }
                    try? s.overrideOutputAudioPort(.none)
                    UIDevice.current.isProximityMonitoringEnabled = true
                }
            }
        }
    }

    deinit {
        if let resignObserver = resignObserver {
            NotificationCenter.default.removeObserver(resignObserver)
        }
        if let bgObserver = bgObserver {
            NotificationCenter.default.removeObserver(bgObserver)
        }
        if let activeObserver = activeObserver {
            NotificationCenter.default.removeObserver(activeObserver)
        }
        if let routeObserver = routeObserver {
            NotificationCenter.default.removeObserver(routeObserver)
        }
    }

    public func willPresent(notification: UNNotification) -> UNNotificationPresentationOptions {
        return [.banner, .list, .sound]
    }

    public func didReceive(response: UNNotificationResponse) {
        if let contactId = response.notification.request.content.userInfo["contactId"] as? String, !contactId.isEmpty {
            pendingTappedContactId = contactId
            notifyListeners("notifClick", data: ["contactId": contactId], retainUntilConsumed: true)
        }
    }

    @objc func consumePendingNotificationContact(_ call: CAPPluginCall) {
        let cid = pendingTappedContactId
        pendingTappedContactId = nil
        call.resolve(["contactId": cid ?? NSNull()])
    }

    private func bluetoothInputPort(_ session: AVAudioSession) -> AVAudioSessionPortDescription? {
        return session.availableInputs?.first(where: {
            $0.portType == .bluetoothHFP || $0.portType == .bluetoothLE || $0.portType == .bluetoothA2DP
        })
    }

    private func builtInMicPort(_ session: AVAudioSession) -> AVAudioSessionPortDescription? {
        return session.availableInputs?.first(where: { $0.portType == .builtInMic })
    }

    private func detectedBluetoothName(_ session: AVAudioSession) -> String? {
        if let inp = bluetoothInputPort(session) {
            return inp.portName
        }
        if let out = session.currentRoute.outputs.first(where: {
            $0.portType == .bluetoothHFP || $0.portType == .bluetoothLE || $0.portType == .bluetoothA2DP
        }) {
            return out.portName
        }
        return nil
    }

    private func detectedWiredName(_ session: AVAudioSession) -> String? {
        if let out = session.currentRoute.outputs.first(where: {
            $0.portType == .headphones || $0.portType == .usbAudio
        }) {
            return out.portName
        }
        return nil
    }

    private func currentRouteKind(_ session: AVAudioSession) -> String {
        for out in session.currentRoute.outputs {
            if out.portType == .builtInSpeaker { return "speaker" }
            if out.portType == .bluetoothHFP || out.portType == .bluetoothLE || out.portType == .bluetoothA2DP {
                return "bluetooth"
            }
            if out.portType == .headphones || out.portType == .usbAudio {
                return "wired"
            }
        }
        return "earpiece"
    }

    private func applyIosAudioRoute(_ route: String, completion: @escaping (Result<[String: Any], Error>) -> Void) {
        DispatchQueue.main.async {
            let session = AVAudioSession.sharedInstance()
            let cleanRoute = route.lowercased()
            self.desiredRoute = cleanRoute
            do {
                let needsResetCat = session.category != .playAndRecord ||
                    session.mode != .voiceChat ||
                    session.categoryOptions.contains(.defaultToSpeaker) ||
                    session.categoryOptions.contains(.allowBluetoothA2DP)
                if needsResetCat {
                    try session.setCategory(
                        .playAndRecord,
                        mode: .voiceChat,
                        options: [.allowBluetooth]
                    )
                    try session.setActive(true)
                }
                let curInputIsBt = session.preferredInput?.portType == .bluetoothHFP || session.preferredInput?.portType == .bluetoothLE
                if cleanRoute == "speaker" {
                    if curInputIsBt, let mic = self.builtInMicPort(session) {
                        try? session.setPreferredInput(mic)
                    }
                    try session.overrideOutputAudioPort(.speaker)
                    UIDevice.current.isProximityMonitoringEnabled = false
                } else if cleanRoute == "bluetooth" {
                    if let bt = self.bluetoothInputPort(session) {
                        try? session.setPreferredInput(bt)
                    }
                    try session.overrideOutputAudioPort(.none)
                    UIDevice.current.isProximityMonitoringEnabled = false
                } else if cleanRoute == "wired" {
                    if curInputIsBt {
                        try? session.setPreferredInput(nil)
                    }
                    try session.overrideOutputAudioPort(.none)
                    UIDevice.current.isProximityMonitoringEnabled = false
                } else {
                    if curInputIsBt, let mic = self.builtInMicPort(session) {
                        try? session.setPreferredInput(mic)
                    }
                    try session.overrideOutputAudioPort(.none)
                    UIDevice.current.isProximityMonitoringEnabled = true
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.28) {
                        guard self.desiredRoute == "earpiece" else { return }
                        let s = AVAudioSession.sharedInstance()
                        if self.currentRouteKind(s) == "speaker" {
                            if s.categoryOptions.contains(.defaultToSpeaker) || s.categoryOptions.contains(.allowBluetoothA2DP) || s.mode != .voiceChat {
                                try? s.setCategory(.playAndRecord, mode: .voiceChat, options: [.allowBluetooth])
                            }
                            try? s.overrideOutputAudioPort(.none)
                        }
                    }
                }
                let active = self.currentRouteKind(session)
                let btName = self.detectedBluetoothName(session)
                completion(.success([
                    "supported": true,
                    "route": cleanRoute,
                    "speakerOn": cleanRoute == "speaker" || active == "speaker",
                    "hasBluetooth": btName != nil,
                    "bluetoothName": btName ?? ""
                ]))
            } catch {
                completion(.failure(error))
            }
        }
    }

    @objc func listAudioRoutes(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let session = AVAudioSession.sharedInstance()
            let btName = self.detectedBluetoothName(session)
            let wiredName = self.detectedWiredName(session)
            let active = self.currentRouteKind(session)
            var routes: [[String: Any]] = [
                ["id": "earpiece", "label": "Phone Earpiece", "kind": "earpiece"],
                ["id": "speaker", "label": "Speaker", "kind": "speaker"]
            ]
            if let wired = wiredName, !wired.isEmpty {
                routes.append(["id": "wired", "label": wired, "kind": "wired"])
            }
            if let bt = btName, !bt.isEmpty {
                routes.append(["id": "bluetooth", "label": bt, "kind": "bluetooth"])
            }
            call.resolve([
                "supported": true,
                "currentRoute": active,
                "hasBluetooth": btName != nil,
                "bluetoothName": btName ?? "",
                "routes": routes
            ])
        }
    }

    @objc func setAudioRoute(_ call: CAPPluginCall) {
        let route = call.getString("route") ?? "earpiece"
        applyIosAudioRoute(route) { res in
            switch res {
            case .success(let payload):
                call.resolve(payload)
            case .failure(let err):
                call.reject("Failed to switch audio route: \(err.localizedDescription)")
            }
        }
    }

    @objc func setProximityEnabled(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? false
        DispatchQueue.main.async {
            UIDevice.current.isProximityMonitoringEnabled = enabled
            call.resolve(["enabled": UIDevice.current.isProximityMonitoringEnabled])
        }
    }

    @objc func setSpeakerphoneOn(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? false
        applyIosAudioRoute(enabled ? "speaker" : "earpiece") { res in
            switch res {
            case .success(let payload):
                call.resolve(payload)
            case .failure(let err):
                call.reject("Failed to switch audio route: \(err.localizedDescription)")
            }
        }
    }

    @objc func resetAudioRoute(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.desiredRoute = nil
            UIDevice.current.isProximityMonitoringEnabled = false
            let session = AVAudioSession.sharedInstance()
            do {
                try? session.setPreferredInput(nil)
                try session.overrideOutputAudioPort(.none)
                try session.setActive(false, options: .notifyOthersOnDeactivation)
            } catch {
                // Ignore audio deactivation errors if media is still settling
            }
            call.resolve(["reset": true])
        }
    }

    @objc func hapticFeedback(_ call: CAPPluginCall) {
        let style = call.getString("style") ?? "medium"
        DispatchQueue.main.async {
            if style == "error" {
                let gen = UINotificationFeedbackGenerator()
                gen.prepare()
                gen.notificationOccurred(.error)
            } else if style == "heavy" {
                let gen = UIImpactFeedbackGenerator(style: .heavy)
                gen.prepare()
                gen.impactOccurred()
            } else if style == "light" {
                let gen = UIImpactFeedbackGenerator(style: .light)
                gen.prepare()
                gen.impactOccurred()
            } else {
                let gen = UIImpactFeedbackGenerator(style: .medium)
                gen.prepare()
                gen.impactOccurred()
            }
            call.resolve(["ok": true])
        }
    }

    @objc func getNotificationPermissionStatus(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            let str: String
            switch settings.authorizationStatus {
            case .authorized, .provisional, .ephemeral:
                str = "granted"
            case .denied:
                str = "denied"
            case .notDetermined:
                str = "default"
            @unknown default:
                str = "default"
            }
            call.resolve(["status": str])
        }
    }

    @objc func requestNotificationPermission(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            call.resolve(["granted": granted])
        }
    }

    @objc func showNotification(_ call: CAPPluginCall) {
        let idStr = call.getString("id") ?? "hussh_msg_\(Int(Date().timeIntervalSince1970))"
        let title = call.getString("title") ?? "Hussh"
        let body = call.getString("body") ?? "New encrypted message"
        let contactId = call.getString("contactId") ?? ""
        let isCall = call.getBool("isCall") ?? false

        VeilBgWatcherManager.postLocalNotification(
            id: idStr,
            title: title,
            body: body,
            contactId: contactId,
            isCall: isCall
        ) { shown, err in
            var res: [String: Any] = ["shown": shown]
            if let err = err {
                res["error"] = err.localizedDescription
            }
            call.resolve(res)
        }
    }

    @objc func cancelNotification(_ call: CAPPluginCall) {
        guard let idStr = call.getString("id"), !idStr.isEmpty else {
            call.resolve(["ok": true])
            return
        }
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [idStr])
        center.removeDeliveredNotifications(withIdentifiers: [idStr])
        call.resolve(["ok": true])
    }

    @objc func syncBackgroundWatchers(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? true
        let wsBase = call.getString("wsBase") ?? ""
        let ownPrefix = call.getString("ownPrefix") ?? ""
        let peerId = call.getString("peerId") ?? ""
        let previews = call.getString("previews") ?? "Name Only"
        let rawList = call.getArray("watchers", JSObject.self) ?? []
        var entries: [BgWatcherEntry] = []
        for item in rawList {
            if let cid = item["contactId"] as? String,
               let cname = item["contactName"] as? String,
               let ch = item["channelHash"] as? String,
               let keyB64 = item["aesKeyB64"] as? String {
                entries.append(BgWatcherEntry(contactId: cid, contactName: cname, channelHash: ch, aesKeyB64: keyB64))
            }
        }
        VeilBgWatcherManager.shared.saveConfig(BgWatcherConfig(
            enabled: enabled,
            wsBase: wsBase,
            ownPrefix: ownPrefix,
            peerId: peerId,
            previews: previews,
            watchers: entries
        ))
        call.resolve(["saved": entries.count])
    }

    @objc func clearBackgroundWatchers(_ call: CAPPluginCall) {
        VeilBgWatcherManager.shared.clearConfig()
        call.resolve(["ok": true])
    }
}
