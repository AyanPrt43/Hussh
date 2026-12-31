import SwiftUI
import UIKit
import WebKit
import ObjectiveC
import Capacitor

private final class VeilNoAccessoryHelper: NSObject {
    @objc var inputAccessoryView: AnyObject? { return nil }
}

private func hideWebViewFormAccessoryBar(_ webView: WKWebView?) {
    guard let scrollView = webView?.scrollView else { return }
    guard let contentView = scrollView.subviews.first(where: {
        String(describing: type(of: $0)).hasPrefix("WKContent")
    }) else { return }

    let noAccClassName = "VeilWKContentNoAccessory"
    if let existingClass = objc_getClass(noAccClassName) as? AnyClass {
        object_setClass(contentView, existingClass)
        return
    }
    guard let baseClass: AnyClass = object_getClass(contentView),
          let newClass = objc_allocateClassPair(baseClass, noAccClassName, 0),
          let method = class_getInstanceMethod(VeilNoAccessoryHelper.self, #selector(getter: VeilNoAccessoryHelper.inputAccessoryView)) else {
        return
    }
    class_addMethod(newClass, #selector(getter: UIResponder.inputAccessoryView), method_getImplementation(method), method_getTypeEncoding(method))
    objc_registerClassPair(newClass)
    object_setClass(contentView, newClass)
}

public class VeilBridgeViewController: CAPBridgeViewController {
    override open func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        hideWebViewFormAccessoryBar(self.webView)
    }

    override open func capacitorDidLoad() {
        let audioPlugin = VeilAudioPlugin()
        bridge?.registerPluginInstance(audioPlugin)
        bridge?.notificationRouter.localNotificationHandler = audioPlugin
        bridge?.registerPluginInstance(VeilBiometricPlugin())
        bridge?.registerPluginInstance(VeilOtaPlugin())
        bridge?.registerPluginInstance(VeilGalleryPlugin())
        bridge?.registerPluginInstance(VeilCameraPlugin())
        DispatchQueue.main.async { [weak self] in
            hideWebViewFormAccessoryBar(self?.webView)
        }
    }

    override open func updateAppLocationIfNeeded() {
        let currentAppVer = (Bundle.main.infoDictionary?["CFBundleVersion"] as? String) ?? "1"
        let savedAppVer = UserDefaults.standard.string(forKey: "veil_ota_app_version") ?? ""
        if isNewBinary || (!savedAppVer.isEmpty && savedAppVer != currentAppVer) {
            VeilOtaPlugin.clearStoredOta()
            return
        }
        if let activeUrl = VeilOtaPlugin.activeBundleDir(),
           FileManager.default.fileExists(atPath: activeUrl.appendingPathComponent("index.html").path) {
            bridge?.setServerBasePath(activeUrl.path)
        }
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        VeilBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
