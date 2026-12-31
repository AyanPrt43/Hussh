import Foundation
import LocalAuthentication
import Security
import Capacitor

@objc(VeilBiometricPlugin)
public class VeilBiometricPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VeilBiometricPlugin"
    public let jsName = "VeilBiometric"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isAvailable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "enroll", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unlock", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "verify", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "disable", returnType: CAPPluginReturnPromise)
    ]

    private let keychainService = "com.veil.chat.vault"

    @objc func isAvailable(_ call: CAPPluginCall) {
        let ctx = LAContext()
        var err: NSError?
        let available = ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err)
        call.resolve(["available": available])
    }

    @objc func enroll(_ call: CAPPluginCall) {
        guard let profileId = call.getString("profileId"), !profileId.isEmpty,
              let passcode = call.getString("passcode"), !passcode.isEmpty else {
            call.reject("Missing profileId or passcode.")
            return
        }

        let ctx = LAContext()
        var err: NSError?
        guard ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err) else {
            call.reject(err?.localizedDescription ?? "Face ID / Touch ID is not available.")
            return
        }

        ctx.evaluatePolicy(
            .deviceOwnerAuthenticationWithBiometrics,
            localizedReason: "Enable Face ID / Touch ID unlock for your Hussh vault"
        ) { [weak self] success, evalErr in
            guard let self = self else { return }
            if !success {
                call.reject(evalErr?.localizedDescription ?? "Biometric enrollment cancelled.")
                return
            }
            guard let data = passcode.data(using: .utf8) else {
                call.reject("Invalid passcode encoding.")
                return
            }

            let deleteQuery: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: self.keychainService,
                kSecAttrAccount as String: profileId
            ]
            SecItemDelete(deleteQuery as CFDictionary)

            let addQuery: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: self.keychainService,
                kSecAttrAccount as String: profileId,
                kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly,
                kSecValueData as String: data
            ]
            let status = SecItemAdd(addQuery as CFDictionary, nil)
            if status == errSecSuccess {
                call.resolve(["enrolled": true])
            } else {
                call.reject("Keychain save failed (status \(status)).")
            }
        }
    }

    @objc func unlock(_ call: CAPPluginCall) {
        guard let profileId = call.getString("profileId"), !profileId.isEmpty else {
            call.reject("Missing profileId.")
            return
        }

        let ctx = LAContext()
        var err: NSError?
        guard ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err) else {
            call.reject(err?.localizedDescription ?? "Face ID / Touch ID is not available.")
            return
        }

        ctx.evaluatePolicy(
            .deviceOwnerAuthenticationWithBiometrics,
            localizedReason: "Unlock your Hussh vault"
        ) { [weak self] success, evalErr in
            guard let self = self else { return }
            if !success {
                call.reject(evalErr?.localizedDescription ?? "Biometric verification failed.")
                return
            }

            let query: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: self.keychainService,
                kSecAttrAccount as String: profileId,
                kSecReturnData as String: true,
                kSecMatchLimit as String: kSecMatchLimitOne
            ]
            var item: CFTypeRef?
            let status = SecItemCopyMatching(query as CFDictionary, &item)
            guard status == errSecSuccess,
                  let data = item as? Data,
                  let passcode = String(data: data, encoding: .utf8) else {
                call.reject("No stored biometric credential for this profile.")
                return
            }
            call.resolve(["passcode": passcode])
        }
    }

    @objc func verify(_ call: CAPPluginCall) {
        let reason = call.getString("reason") ?? "Verify your identity to unlock"
        let ctx = LAContext()
        var err: NSError?
        guard ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err) else {
            call.reject(err?.localizedDescription ?? "Face ID / Touch ID is not available.")
            return
        }
        ctx.evaluatePolicy(
            .deviceOwnerAuthenticationWithBiometrics,
            localizedReason: reason
        ) { success, evalErr in
            if success {
                call.resolve(["verified": true])
            } else {
                call.reject(evalErr?.localizedDescription ?? "Biometric verification failed.")
            }
        }
    }

    @objc func disable(_ call: CAPPluginCall) {
        guard let profileId = call.getString("profileId"), !profileId.isEmpty else {
            call.resolve(["disabled": true])
            return
        }
        let deleteQuery: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: profileId
        ]
        SecItemDelete(deleteQuery as CFDictionary)
        call.resolve(["disabled": true])
    }
}
