import Foundation
import Photos
import UIKit
import AVFoundation
import Capacitor

@objc(VeilGalleryPlugin)
public class VeilGalleryPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VeilGalleryPlugin"
    public let jsName = "VeilGallery"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "checkAndRequestPermission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listAlbums", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listMedia", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getMediaFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveMediaToGallery", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "checkMediaExists", returnType: CAPPluginReturnPromise)
    ]

    private let imageManager = PHCachingImageManager()

    private func authStatusString(_ status: PHAuthorizationStatus) -> String {
        switch status {
        case .authorized: return "granted"
        case .limited: return "limited"
        case .denied, .restricted: return "denied"
        case .notDetermined: return "default"
        @unknown default: return "default"
        }
    }

    @objc func checkAndRequestPermission(_ call: CAPPluginCall) {
        let current = PHPhotoLibrary.authorizationStatus(for: .readWrite)
        if current == .authorized || current == .limited {
            call.resolve(["status": authStatusString(current)])
            return
        }
        if current == .denied || current == .restricted {
            call.resolve(["status": "denied"])
            return
        }
        PHPhotoLibrary.requestAuthorization(for: .readWrite) { status in
            call.resolve(["status": self.authStatusString(status)])
        }
    }

    private func makeThumbDataUrl(asset: PHAsset, size: CGSize) -> String? {
        let opts = PHImageRequestOptions()
        opts.isSynchronous = true
        opts.deliveryMode = .highQualityFormat
        opts.resizeMode = .fast
        opts.isNetworkAccessAllowed = true

        var resultUrl: String?
        imageManager.requestImage(for: asset, targetSize: size, contentMode: .aspectFill, options: opts) { img, _ in
            guard let img = img, let jpg = img.jpegData(compressionQuality: 0.72) else { return }
            resultUrl = "data:image/jpeg;base64,\(jpg.base64EncodedString())"
        }
        return resultUrl
    }

    @objc func listAlbums(_ call: CAPPluginCall) {
        let status = PHPhotoLibrary.authorizationStatus(for: .readWrite)
        guard status == .authorized || status == .limited else {
            call.resolve(["albums": [], "status": authStatusString(status)])
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            var out: [[String: Any]] = []
            var seenIds = Set<String>()

            let fetchOpts = PHFetchOptions()
            fetchOpts.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
            fetchOpts.predicate = NSPredicate(format: "mediaType == %d || mediaType == %d", PHAssetMediaType.image.rawValue, PHAssetMediaType.video.rawValue)

            let allAssets = PHAsset.fetchAssets(with: fetchOpts)
            if allAssets.count > 0 {
                let firstAsset = allAssets.object(at: 0)
                let cover = self.makeThumbDataUrl(asset: firstAsset, size: CGSize(width: 150, height: 150)) ?? ""
                out.append([
                    "id": "recents",
                    "title": "Recents",
                    "count": allAssets.count,
                    "coverUrl": cover
                ])
                seenIds.insert("recents")
            }

            var smartSubtypes: [PHAssetCollectionSubtype] = [
                .smartAlbumFavorites,
                .smartAlbumVideos,
                .smartAlbumSelfPortraits,
                .smartAlbumLivePhotos,
                .smartAlbumDepthEffect,
                .smartAlbumPanoramas,
                .smartAlbumSlomoVideos
            ]
            if #available(iOS 15.0, *) {
                smartSubtypes.append(.smartAlbumCinematic)
            }

            let addCollection: (PHAssetCollection) -> Void = { col in
                let lid = col.localIdentifier
                if seenIds.contains(lid) { return }
                let assets = PHAsset.fetchAssets(in: col, options: fetchOpts)
                guard assets.count > 0 else { return }
                seenIds.insert(lid)
                let cover = self.makeThumbDataUrl(asset: assets.object(at: 0), size: CGSize(width: 150, height: 150)) ?? ""
                out.append([
                    "id": lid,
                    "title": col.localizedTitle ?? "Album",
                    "count": assets.count,
                    "coverUrl": cover
                ])
            }

            for sub in smartSubtypes {
                let cols = PHAssetCollection.fetchAssetCollections(with: .smartAlbum, subtype: sub, options: nil)
                cols.enumerateObjects { col, _, _ in
                    addCollection(col)
                }
            }

            let userCols = PHAssetCollection.fetchAssetCollections(with: .album, subtype: .any, options: nil)
            userCols.enumerateObjects { col, _, _ in
                addCollection(col)
            }

            call.resolve(["albums": out, "status": self.authStatusString(status)])
        }
    }

    @objc func listMedia(_ call: CAPPluginCall) {
        let status = PHPhotoLibrary.authorizationStatus(for: .readWrite)
        guard status == .authorized || status == .limited else {
            call.resolve(["items": [], "hasMore": false, "total": 0, "status": authStatusString(status)])
            return
        }
        let albumId = call.getString("albumId") ?? "recents"
        let offset = max(0, call.getInt("offset") ?? 0)
        let limit = min(120, max(1, call.getInt("limit") ?? 60))

        DispatchQueue.global(qos: .userInitiated).async {
            let fetchOpts = PHFetchOptions()
            fetchOpts.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
            fetchOpts.predicate = NSPredicate(format: "mediaType == %d || mediaType == %d", PHAssetMediaType.image.rawValue, PHAssetMediaType.video.rawValue)

            let assets: PHFetchResult<PHAsset>
            if albumId.isEmpty || albumId == "recents" || albumId == "all" {
                assets = PHAsset.fetchAssets(with: fetchOpts)
            } else {
                let cols = PHAssetCollection.fetchAssetCollections(withLocalIdentifiers: [albumId], options: nil)
                if let col = cols.firstObject {
                    assets = PHAsset.fetchAssets(in: col, options: fetchOpts)
                } else {
                    assets = PHAsset.fetchAssets(with: fetchOpts)
                }
            }

            let total = assets.count
            if offset >= total {
                call.resolve(["items": [], "hasMore": false, "total": total, "status": self.authStatusString(status)])
                return
            }

            let endIdx = min(total, offset + limit)
            var items: [[String: Any]] = []
            items.reserveCapacity(endIdx - offset)
            let thumbSize = CGSize(width: 240, height: 240)

            for i in offset..<endIdx {
                let asset = assets.object(at: i)
                guard let thumb = self.makeThumbDataUrl(asset: asset, size: thumbSize) else { continue }
                let isVid = asset.mediaType == .video
                items.append([
                    "id": asset.localIdentifier,
                    "type": isVid ? "video" : "photo",
                    "durationSec": isVid ? max(1, Int(round(asset.duration))) : 0,
                    "width": asset.pixelWidth,
                    "height": asset.pixelHeight,
                    "ts": Int((asset.creationDate?.timeIntervalSince1970 ?? 0) * 1000),
                    "thumbUrl": thumb
                ])
            }

            call.resolve([
                "items": items,
                "hasMore": endIdx < total,
                "total": total,
                "status": self.authStatusString(status)
            ])
        }
    }

    @objc func getMediaFile(_ call: CAPPluginCall) {
        guard let assetId = call.getString("id"), !assetId.isEmpty else {
            call.reject("Missing asset id")
            return
        }
        let hd = call.getBool("hd") ?? true
        let res = PHAsset.fetchAssets(withLocalIdentifiers: [assetId], options: nil)
        guard let asset = res.firstObject else {
            call.reject("Media item not found")
            return
        }

        DispatchQueue.global(qos: .userInitiated).async {
            if asset.mediaType == .video {
                let vOpts = PHVideoRequestOptions()
                vOpts.isNetworkAccessAllowed = true
                vOpts.deliveryMode = hd ? .highQualityFormat : .mediumQualityFormat
                let preset = hd ? AVAssetExportPreset1280x720 : AVAssetExportPreset640x480
                PHImageManager.default().requestExportSession(forVideo: asset, options: vOpts, exportPreset: preset) { session, _ in
                    guard let session = session else {
                        call.reject("Could not export video")
                        return
                    }
                    let outUrl = FileManager.default.temporaryDirectory.appendingPathComponent("hussh_\(UUID().uuidString).mp4")
                    session.outputURL = outUrl
                    session.outputFileType = .mp4
                    session.shouldOptimizeForNetworkUse = true
                    session.exportAsynchronously {
                        defer { try? FileManager.default.removeItem(at: outUrl) }
                        guard session.status == .completed,
                              let data = try? Data(contentsOf: outUrl) else {
                            call.reject(session.error?.localizedDescription ?? "Video export failed")
                            return
                        }
                        let mbStr = ByteCountFormatter.string(fromByteCount: Int64(data.count), countStyle: .file)
                        call.resolve([
                            "type": "video",
                            "dataUrl": "data:video/mp4;base64,\(data.base64EncodedString())",
                            "durationSec": max(1, Int(round(asset.duration))),
                            "sizeLabel": mbStr
                        ])
                    }
                }
            } else {
                let iOpts = PHImageRequestOptions()
                iOpts.isSynchronous = true
                iOpts.isNetworkAccessAllowed = true
                iOpts.deliveryMode = .highQualityFormat
                iOpts.resizeMode = .exact
                let maxPx: CGFloat = hd ? 2048 : 1280
                PHImageManager.default().requestImage(
                    for: asset,
                    targetSize: CGSize(width: maxPx, height: maxPx),
                    contentMode: .aspectFit,
                    options: iOpts
                ) { img, _ in
                    guard let img = img, let jpg = img.jpegData(compressionQuality: hd ? 0.9 : 0.82) else {
                        call.reject("Could not load photo")
                        return
                    }
                    let mbStr = ByteCountFormatter.string(fromByteCount: Int64(jpg.count), countStyle: .file)
                    call.resolve([
                        "type": "photo",
                        "dataUrl": "data:image/jpeg;base64,\(jpg.base64EncodedString())",
                        "sizeLabel": mbStr
                    ])
                }
            }
        }
    }

    private func decodeDataUrlPayload(_ dataUrl: String) -> (mime: String, data: Data)? {
        guard dataUrl.hasPrefix("data:"), let commaIdx = dataUrl.firstIndex(of: ",") else { return nil }
        let header = String(dataUrl[dataUrl.index(dataUrl.startIndex, offsetBy: 5)..<commaIdx])
        let mime = (header.split(separator: ";").first.map(String.init) ?? "application/octet-stream").lowercased()
        let body = String(dataUrl[dataUrl.index(after: commaIdx)...])
        guard let decoded = Data(base64Encoded: body, options: .ignoreUnknownCharacters) else { return nil }
        return (mime, decoded)
    }

    private func findOrCreateHusshAlbum() -> PHAssetCollection? {
        let fetchOpts = PHFetchOptions()
        fetchOpts.predicate = NSPredicate(format: "title = %@", "Hussh")
        if let existing = PHAssetCollection.fetchAssetCollections(with: .album, subtype: .any, options: fetchOpts).firstObject {
            return existing
        }
        var placeholderId: String?
        try? PHPhotoLibrary.shared().performChangesAndWait {
            let req = PHAssetCollectionChangeRequest.creationRequestForAssetCollection(withTitle: "Hussh")
            placeholderId = req.placeholderForCreatedAssetCollection.localIdentifier
        }
        if let pid = placeholderId {
            return PHAssetCollection.fetchAssetCollections(withLocalIdentifiers: [pid], options: nil).firstObject
        }
        return nil
    }

    @objc func saveMediaToGallery(_ call: CAPPluginCall) {
        guard let dataUrl = call.getString("dataUrl"),
              let decoded = decodeDataUrlPayload(dataUrl) else {
            call.reject("Invalid media dataUrl.")
            return
        }
        let kind = call.getString("type") ?? (decoded.mime.hasPrefix("video/") ? "video" : "photo")
        let ensureAuth: (@escaping (PHAuthorizationStatus) -> Void) -> Void = { done in
            let cur = PHPhotoLibrary.authorizationStatus(for: .readWrite)
            if cur == .authorized || cur == .limited {
                done(cur)
                return
            }
            PHPhotoLibrary.requestAuthorization(for: .readWrite) { st in
                done(st)
            }
        }
        ensureAuth { status in
            guard status == .authorized || status == .limited else {
                call.reject("Photo library permission denied.")
                return
            }
            DispatchQueue.global(qos: .userInitiated).async {
                let isVid = kind == "video" || decoded.mime.hasPrefix("video/")
                let ext = isVid ? (decoded.mime.contains("quicktime") ? "mov" : "mp4") : (decoded.mime.contains("png") ? "png" : "jpg")
                let tempUrl = FileManager.default.temporaryDirectory.appendingPathComponent("hussh_save_\(UUID().uuidString).\(ext)")
                do {
                    try decoded.data.write(to: tempUrl, options: .atomic)
                } catch {
                    call.reject("Failed writing temporary media: \(error.localizedDescription)")
                    return
                }
                defer { try? FileManager.default.removeItem(at: tempUrl) }

                let album = self.findOrCreateHusshAlbum()
                var savedId: String?
                do {
                    try PHPhotoLibrary.shared().performChangesAndWait {
                        let req = PHAssetCreationRequest.forAsset()
                        if isVid {
                            req.addResource(with: .video, fileURL: tempUrl, options: nil)
                        } else {
                            req.addResource(with: .photo, fileURL: tempUrl, options: nil)
                        }
                        if let placeholder = req.placeholderForCreatedAsset {
                            savedId = placeholder.localIdentifier
                            if let album = album,
                               let albumReq = PHAssetCollectionChangeRequest(for: album) {
                                albumReq.addAssets([placeholder] as NSFastEnumeration)
                            }
                        }
                    }
                } catch {
                    call.reject("Failed saving to Photos: \(error.localizedDescription)")
                    return
                }

                guard let assetId = savedId, !assetId.isEmpty else {
                    call.reject("Could not obtain saved photo identifier.")
                    return
                }
                call.resolve([
                    "saved": true,
                    "id": assetId,
                    "type": isVid ? "video" : "photo"
                ])
            }
        }
    }

    @objc func checkMediaExists(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        if ids.isEmpty {
            call.resolve(["results": [:]])
            return
        }
        let status = PHPhotoLibrary.authorizationStatus(for: .readWrite)
        guard status == .authorized || status == .limited else {
            call.resolve(["results": [:]])
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            let fetched = PHAsset.fetchAssets(withLocalIdentifiers: ids, options: nil)
            var foundSet = Set<String>()
            fetched.enumerateObjects { asset, _, _ in
                foundSet.insert(asset.localIdentifier)
            }
            var results: [String: Bool] = [:]
            for id in ids {
                results[id] = foundSet.contains(id)
            }
            call.resolve(["results": results])
        }
    }
}
