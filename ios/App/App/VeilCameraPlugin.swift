import Foundation
import AVFoundation
import UIKit
import CoreImage
import Capacitor

@objc(VeilCameraPlugin)
public class VeilCameraPlugin: CAPPlugin, CAPBridgedPlugin, AVCapturePhotoCaptureDelegate, AVCaptureFileOutputRecordingDelegate {
    public let identifier = "VeilCameraPlugin"
    public let jsName = "VeilCamera"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "updateFrame", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "flip", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setZoom", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setFlashMode", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setMode", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "focusAt", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "capturePhoto", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startRecording", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopRecording", returnType: CAPPluginReturnPromise)
    ]

    private let sessionQueue = DispatchQueue(label: "com.veil.camera.session")
    private var session: AVCaptureSession?
    private var videoInput: AVCaptureDeviceInput?
    private var audioInput: AVCaptureDeviceInput?
    private var photoOutput: AVCapturePhotoOutput?
    private var movieOutput: AVCaptureMovieFileOutput?
    private var previewContainer: UIView?
    private var previewLayer: AVCaptureVideoPreviewLayer?

    private var currentFacing: String = "environment"
    private var currentMode: String = "PHOTO"
    private var currentFlash: String = "off"
    private var currentZoom: CGFloat = 1.0
    private var currentFrame: CGRect = .zero
    private var currentCornerRadius: CGFloat = 22.0
    private var isVideoNoteCircle: Bool = false

    private var pendingPhotoCall: CAPPluginCall?
    private var pendingRecCall: CAPPluginCall?
    private var recStartTime: Date?
    private var activeTempMovieUrl: URL?

    private func setWebViewTransparent(_ transparent: Bool) {
        DispatchQueue.main.async {
            guard let wv = self.bridge?.webView else { return }
            if transparent {
                wv.superview?.backgroundColor = .black
                wv.isOpaque = false
                wv.backgroundColor = .clear
                wv.scrollView.isOpaque = false
                wv.scrollView.backgroundColor = .clear
            } else {
                wv.isOpaque = true
                wv.backgroundColor = .black
                wv.scrollView.isOpaque = true
                wv.scrollView.backgroundColor = .black
            }
        }
    }

    private func ensurePreviewHost() {
        DispatchQueue.main.async {
            guard let wv = self.bridge?.webView else { return }
            let container = wv.superview ?? self.bridge?.viewController?.view.window
            if self.previewContainer == nil {
                let targetRect: CGRect
                if self.currentFrame.isEmpty {
                    targetRect = (container != nil && container !== wv) ? wv.bounds : wv.bounds
                } else {
                    targetRect = (container != nil && container !== wv)
                        ? wv.convert(self.currentFrame, to: container!)
                        : self.currentFrame
                }
                let host = UIView(frame: targetRect)
                host.backgroundColor = .black
                host.clipsToBounds = true
                host.layer.cornerRadius = self.currentCornerRadius
                if let parent = container, parent !== wv {
                    parent.backgroundColor = .black
                    parent.insertSubview(host, belowSubview: wv)
                } else {
                    wv.insertSubview(host, at: 0)
                }
                self.previewContainer = host
            }
            if let layer = self.previewLayer, let host = self.previewContainer {
                if layer.superlayer !== host.layer {
                    host.layer.addSublayer(layer)
                }
                self.applyLayoutFrameOnMain()
            }
        }
    }

    private func applyLayoutFrameOnMain() {
        guard let host = self.previewContainer, let wv = self.bridge?.webView else { return }
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        if !self.currentFrame.isEmpty {
            let targetRect = (host.superview != nil && host.superview !== wv)
                ? wv.convert(self.currentFrame, to: host.superview!)
                : self.currentFrame
            host.frame = targetRect
        }
        if self.isVideoNoteCircle {
            host.layer.cornerRadius = min(host.bounds.width, host.bounds.height) / 2.0
            host.layer.borderWidth = 2.5
            host.layer.borderColor = UIColor.white.withAlphaComponent(0.45).cgColor
        } else {
            host.layer.cornerRadius = self.currentCornerRadius
            host.layer.borderWidth = 0
            host.layer.borderColor = nil
        }
        self.previewLayer?.frame = host.bounds
        CATransaction.commit()
    }

    private func pickCameraDevice(facing: String, useUltraWide: Bool = false) -> AVCaptureDevice? {
        if facing == "user" {
            return AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .front)
        }
        if useUltraWide, let uw = AVCaptureDevice.default(.builtInUltraWideCamera, for: .video, position: .back) {
            return uw
        }
        return AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back)
    }

    private func selectFullSensor4x3Format(for device: AVCaptureDevice) {
        var bestFormat: AVCaptureDevice.Format?
        var bestScore: Double = -1

        for fmt in device.formats {
            let desc = fmt.formatDescription
            let dims = CMVideoFormatDescriptionGetDimensions(desc)
            guard dims.width > 0, dims.height > 0 else { continue }
            let ratio = Double(dims.width) / Double(dims.height)
            guard abs(ratio - (4.0 / 3.0)) < 0.06 else { continue }
            let supports30 = fmt.videoSupportedFrameRateRanges.contains { $0.minFrameRate <= 30 && $0.maxFrameRate >= 29.9 }
            guard supports30 else { continue }

            // Maximize field of view (avoid binned/cropped EIS formats) while preferring crisp 1080p-1440p height
            let fov = Double(fmt.videoFieldOfView)
            let dimScore = Double(min(Int(dims.width), 2048)) * 0.001
            let score = fov * 10.0 + dimScore
            if score > bestScore {
                bestScore = score
                bestFormat = fmt
            }
        }

        if let chosen = bestFormat {
            do {
                try device.lockForConfiguration()
                device.activeFormat = chosen
                device.videoZoomFactor = 1.0
                if device.isFocusModeSupported(.continuousAutoFocus) {
                    device.focusMode = .continuousAutoFocus
                }
                if device.isExposureModeSupported(.continuousAutoExposure) {
                    device.exposureMode = .continuousAutoExposure
                }
                device.unlockForConfiguration()
            } catch {
                // Keep default device format if locked
            }
        }
    }

    private func configureSessionSync(facing: String, zoom: CGFloat) -> (ok: Bool, hasUltraWide: Bool, maxZoom: CGFloat) {
        let sess = self.session ?? AVCaptureSession()
        sess.beginConfiguration()
        sess.sessionPreset = .inputPriority

        if let oldVin = self.videoInput {
            sess.removeInput(oldVin)
            self.videoInput = nil
        }

        let wantUltraWide = (facing != "user" && zoom < 0.8)
        guard let dev = self.pickCameraDevice(facing: facing, useUltraWide: wantUltraWide),
              let vin = try? AVCaptureDeviceInput(device: dev),
              sess.canAddInput(vin) else {
            sess.commitConfiguration()
            return (false, false, 2.0)
        }
        sess.addInput(vin)
        self.videoInput = vin

        if self.audioInput == nil,
           let mic = AVCaptureDevice.default(for: .audio),
           let ain = try? AVCaptureDeviceInput(device: mic),
           sess.canAddInput(ain) {
            sess.addInput(ain)
            self.audioInput = ain
        }

        if self.photoOutput == nil {
            let pOut = AVCapturePhotoOutput()
            pOut.isHighResolutionCaptureEnabled = true
            if sess.canAddOutput(pOut) {
                sess.addOutput(pOut)
                self.photoOutput = pOut
            }
        }

        if self.movieOutput == nil {
            let mOut = AVCaptureMovieFileOutput()
            if sess.canAddOutput(mOut) {
                sess.addOutput(mOut)
                self.movieOutput = mOut
            }
        }

        sess.commitConfiguration()

        // Apply uncropped full-FOV 4:3 sensor format after session input is bound
        self.selectFullSensor4x3Format(for: dev)
        self.applyZoomOnDevice(dev, zoom: wantUltraWide ? 1.0 : zoom)

        if let pConn = self.photoOutput?.connection(with: .video) {
            if pConn.isVideoOrientationSupported { pConn.videoOrientation = .portrait }
            if pConn.isVideoMirroringSupported {
                pConn.automaticallyAdjustsVideoMirroring = false
                pConn.isVideoMirrored = (facing == "user")
            }
        }
        if let mConn = self.movieOutput?.connection(with: .video) {
            if mConn.isVideoOrientationSupported { mConn.videoOrientation = .portrait }
            if mConn.isVideoStabilizationSupported {
                mConn.preferredVideoStabilizationMode = .off
            }
            if mConn.isVideoMirroringSupported {
                mConn.automaticallyAdjustsVideoMirroring = false
                mConn.isVideoMirrored = (facing == "user")
            }
        }

        self.session = sess
        if !sess.isRunning {
            sess.startRunning()
        }

        DispatchQueue.main.async {
            if self.previewLayer == nil {
                let layer = AVCaptureVideoPreviewLayer(session: sess)
                layer.videoGravity = .resizeAspectFill
                if let conn = layer.connection, conn.isVideoOrientationSupported {
                    conn.videoOrientation = .portrait
                }
                self.previewLayer = layer
            } else {
                self.previewLayer?.session = sess
            }
            self.ensurePreviewHost()
        }

        let hasUW = (facing != "user" && AVCaptureDevice.default(.builtInUltraWideCamera, for: .video, position: .back) != nil)
        let maxZ = min(6.0, dev.activeFormat.videoMaxZoomFactor)
        return (true, hasUW, maxZ)
    }

    private func applyZoomOnDevice(_ dev: AVCaptureDevice, zoom: CGFloat) {
        let clamped = max(1.0, min(zoom, min(6.0, dev.activeFormat.videoMaxZoomFactor)))
        do {
            try dev.lockForConfiguration()
            dev.videoZoomFactor = clamped
            dev.unlockForConfiguration()
        } catch {}
    }

    private func applyTorchIfRecordingOrVideo() {
        guard let dev = self.videoInput?.device, dev.hasTorch else { return }
        let wantTorch = (self.currentFlash == "on" && (self.currentMode == "VIDEO" || self.currentMode == "VIDEO NOTE"))
        do {
            try dev.lockForConfiguration()
            if wantTorch && dev.isTorchModeSupported(.on) {
                try dev.setTorchModeOn(level: 1.0)
            } else if dev.isTorchModeSupported(.off) {
                dev.torchMode = .off
            }
            dev.unlockForConfiguration()
        } catch {}
    }

    @objc func start(_ call: CAPPluginCall) {
        self.currentFacing = call.getString("facing") ?? "environment"
        self.currentMode = call.getString("mode") ?? "PHOTO"
        self.currentFlash = call.getString("flashMode") ?? "off"
        self.currentZoom = CGFloat(call.getDouble("zoom") ?? 1.0)
        self.isVideoNoteCircle = (self.currentMode == "VIDEO NOTE")
        self.currentCornerRadius = CGFloat(call.getDouble("cornerRadius") ?? 22.0)

        let x = call.getDouble("x") ?? 0
        let y = call.getDouble("y") ?? 0
        let w = call.getDouble("width") ?? 0
        let h = call.getDouble("height") ?? 0
        if w > 0 && h > 0 {
            self.currentFrame = CGRect(x: x, y: y, width: w, height: h)
        }

        let auth = AVCaptureDevice.authorizationStatus(for: .video)
        let startAfterAuth = {
            self.setWebViewTransparent(true)
            self.ensurePreviewHost()
            self.sessionQueue.async {
                let res = self.configureSessionSync(facing: self.currentFacing, zoom: self.currentZoom)
                if res.ok {
                    call.resolve([
                        "started": true,
                        "hasUltraWide": res.hasUltraWide,
                        "maxZoom": res.maxZoom
                    ])
                } else {
                    self.setWebViewTransparent(false)
                    call.reject("Could not start native camera")
                }
            }
        }

        if auth == .authorized {
            startAfterAuth()
        } else if auth == .notDetermined {
            AVCaptureDevice.requestAccess(for: .video) { granted in
                if granted {
                    startAfterAuth()
                } else {
                    call.reject("Camera access denied")
                }
            }
        } else {
            call.reject("Camera access denied")
        }
    }

    @objc func updateFrame(_ call: CAPPluginCall) {
        let x = call.getDouble("x") ?? 0
        let y = call.getDouble("y") ?? 0
        let w = call.getDouble("width") ?? 0
        let h = call.getDouble("height") ?? 0
        self.currentCornerRadius = CGFloat(call.getDouble("cornerRadius") ?? 22.0)
        if let mode = call.getString("mode") {
            self.currentMode = mode
            self.isVideoNoteCircle = (mode == "VIDEO NOTE")
        }
        if w > 0 && h > 0 {
            self.currentFrame = CGRect(x: x, y: y, width: w, height: h)
        }
        DispatchQueue.main.async {
            self.applyLayoutFrameOnMain()
        }
        call.resolve(["ok": true])
    }

    @objc func stop(_ call: CAPPluginCall) {
        self.sessionQueue.async {
            if let dev = self.videoInput?.device, dev.hasTorch, dev.isTorchActive {
                try? dev.lockForConfiguration()
                dev.torchMode = .off
                dev.unlockForConfiguration()
            }
            self.session?.stopRunning()
            self.session = nil
            self.videoInput = nil
            self.audioInput = nil
            self.photoOutput = nil
            self.movieOutput = nil
            DispatchQueue.main.async {
                self.previewLayer?.removeFromSuperlayer()
                self.previewLayer = nil
                self.previewContainer?.removeFromSuperview()
                self.previewContainer = nil
                self.setWebViewTransparent(false)
                call.resolve(["stopped": true])
            }
        }
    }

    @objc func flip(_ call: CAPPluginCall) {
        self.currentFacing = call.getString("facing") ?? (self.currentFacing == "environment" ? "user" : "environment")
        self.currentZoom = 1.0
        self.sessionQueue.async {
            let res = self.configureSessionSync(facing: self.currentFacing, zoom: 1.0)
            call.resolve([
                "ok": res.ok,
                "hasUltraWide": res.hasUltraWide,
                "maxZoom": res.maxZoom
            ])
        }
    }

    @objc func setZoom(_ call: CAPPluginCall) {
        let nextZoom = CGFloat(call.getDouble("zoom") ?? 1.0)
        let prevWasUW = (self.currentFacing != "user" && self.currentZoom < 0.8)
        let nextIsUW = (self.currentFacing != "user" && nextZoom < 0.8)
        self.currentZoom = nextZoom
        self.sessionQueue.async {
            if prevWasUW != nextIsUW {
                _ = self.configureSessionSync(facing: self.currentFacing, zoom: nextZoom)
            } else if let dev = self.videoInput?.device {
                self.applyZoomOnDevice(dev, zoom: nextZoom)
            }
            call.resolve(["zoom": nextZoom])
        }
    }

    @objc func setFlashMode(_ call: CAPPluginCall) {
        self.currentFlash = call.getString("flashMode") ?? "off"
        self.sessionQueue.async {
            self.applyTorchIfRecordingOrVideo()
            call.resolve(["flashMode": self.currentFlash])
        }
    }

    @objc func setMode(_ call: CAPPluginCall) {
        self.currentMode = call.getString("mode") ?? "PHOTO"
        self.isVideoNoteCircle = (self.currentMode == "VIDEO NOTE")
        self.sessionQueue.async {
            self.applyTorchIfRecordingOrVideo()
            DispatchQueue.main.async {
                self.applyLayoutFrameOnMain()
            }
            call.resolve(["mode": self.currentMode])
        }
    }

    @objc func focusAt(_ call: CAPPluginCall) {
        let nx = max(0.0, min(1.0, call.getDouble("x") ?? 0.5))
        let ny = max(0.0, min(1.0, call.getDouble("y") ?? 0.5))
        DispatchQueue.main.async {
            let devPt = self.previewLayer?.captureDevicePointConverted(fromLayerPoint: CGPoint(
                x: nx * (self.previewLayer?.bounds.width ?? 1),
                y: ny * (self.previewLayer?.bounds.height ?? 1)
            )) ?? CGPoint(x: 0.5, y: 0.5)
            self.sessionQueue.async {
                guard let dev = self.videoInput?.device else {
                    call.resolve(["ok": false])
                    return
                }
                do {
                    try dev.lockForConfiguration()
                    if dev.isFocusPointOfInterestSupported {
                        dev.focusPointOfInterest = devPt
                        dev.focusMode = .autoFocus
                    }
                    if dev.isExposurePointOfInterestSupported {
                        dev.exposurePointOfInterest = devPt
                        dev.exposureMode = .continuousAutoExposure
                    }
                    dev.unlockForConfiguration()
                } catch {}
                call.resolve(["ok": true])
            }
        }
    }

    @objc func capturePhoto(_ call: CAPPluginCall) {
        self.sessionQueue.async {
            guard let pOut = self.photoOutput, let dev = self.videoInput?.device else {
                call.reject("Camera photo output unavailable")
                return
            }
            if self.pendingPhotoCall != nil {
                call.reject("Capture already in progress")
                return
            }
            self.pendingPhotoCall = call
            let settings = AVCapturePhotoSettings()
            if dev.hasFlash {
                let wantMode: AVCaptureDevice.FlashMode = self.currentFlash == "on" ? .on : (self.currentFlash == "auto" ? .auto : .off)
                if pOut.supportedFlashModes.contains(wantMode) {
                    settings.flashMode = wantMode
                }
            }
            if let conn = pOut.connection(with: .video) {
                if conn.isVideoOrientationSupported { conn.videoOrientation = .portrait }
                if conn.isVideoMirroringSupported {
                    conn.automaticallyAdjustsVideoMirroring = false
                    conn.isVideoMirrored = (self.currentFacing == "user")
                }
            }
            pOut.capturePhoto(with: settings, delegate: self)
        }
    }

    public func photoOutput(_ output: AVCapturePhotoOutput, didFinishProcessingPhoto photo: AVCapturePhoto, error: Error?) {
        guard let call = self.pendingPhotoCall else { return }
        self.pendingPhotoCall = nil
        if let err = error {
            call.reject(err.localizedDescription)
            return
        }
        guard let rawData = photo.fileDataRepresentation(),
              let rawImg = UIImage(data: rawData) else {
            call.reject("Could not read captured photo")
            return
        }
        let maxDim: CGFloat = 1440
        let sz = rawImg.size
        let scale = min(1.0, maxDim / max(sz.width, sz.height))
        let targetSz = CGSize(width: round(sz.width * scale), height: round(sz.height * scale))
        let renderer = UIGraphicsImageRenderer(size: targetSz)
        let normalized = renderer.image { _ in
            rawImg.draw(in: CGRect(origin: .zero, size: targetSz))
        }
        guard let jpg = normalized.jpegData(compressionQuality: 0.9) else {
            call.reject("Could not encode JPEG")
            return
        }
        call.resolve([
            "dataUrl": "data:image/jpeg;base64,\(jpg.base64EncodedString())",
            "sizeLabel": ByteCountFormatter.string(fromByteCount: Int64(jpg.count), countStyle: .file)
        ])
    }

    @objc func startRecording(_ call: CAPPluginCall) {
        self.sessionQueue.async {
            guard let mOut = self.movieOutput else {
                call.reject("Video recorder unavailable")
                return
            }
            if mOut.isRecording {
                call.resolve(["recording": true])
                return
            }
            self.applyTorchIfRecordingOrVideo()
            if let mConn = mOut.connection(with: .video) {
                if mConn.isVideoOrientationSupported { mConn.videoOrientation = .portrait }
                if mConn.isVideoStabilizationSupported {
                    mConn.preferredVideoStabilizationMode = .off
                }
                if mConn.isVideoMirroringSupported {
                    mConn.automaticallyAdjustsVideoMirroring = false
                    mConn.isVideoMirrored = (self.currentFacing == "user")
                }
            }
            let outUrl = FileManager.default.temporaryDirectory.appendingPathComponent("hussh_cam_\(UUID().uuidString).mp4")
            try? FileManager.default.removeItem(at: outUrl)
            self.activeTempMovieUrl = outUrl
            self.recStartTime = Date()
            mOut.startRecording(to: outUrl, recordingDelegate: self)
            call.resolve(["recording": true])
        }
    }

    @objc func stopRecording(_ call: CAPPluginCall) {
        self.sessionQueue.async {
            guard let mOut = self.movieOutput, mOut.isRecording else {
                call.reject("No active recording")
                return
            }
            self.pendingRecCall = call
            mOut.stopRecording()
        }
    }

    public func fileOutput(_ output: AVCaptureFileOutput, didFinishRecordingTo outputFileURL: URL, from connections: [AVCaptureConnection], error: Error?) {
        if let dev = self.videoInput?.device, dev.hasTorch, dev.isTorchActive {
            try? dev.lockForConfiguration()
            dev.torchMode = .off
            dev.unlockForConfiguration()
        }
        let call = self.pendingRecCall
        self.pendingRecCall = nil
        let durSec = max(1, Int(round(Date().timeIntervalSince(self.recStartTime ?? Date()))))
        defer {
            try? FileManager.default.removeItem(at: outputFileURL)
            self.activeTempMovieUrl = nil
        }
        guard let call = call else { return }
        if let err = error {
            call.reject(err.localizedDescription)
            return
        }
        guard let data = try? Data(contentsOf: outputFileURL), !data.isEmpty else {
            call.reject("Recorded video is empty")
            return
        }
        call.resolve([
            "dataUrl": "data:video/mp4;base64,\(data.base64EncodedString())",
            "durationSec": durSec,
            "sizeLabel": ByteCountFormatter.string(fromByteCount: Int64(data.count), countStyle: .file)
        ])
    }
}
