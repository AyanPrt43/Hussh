package com.veil.chat;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "VeilBiometric")
public class VeilBiometricPlugin extends Plugin {

    private static final String KEYSTORE_NAME = "AndroidKeyStore";
    private static final String PREFS_NAME = "veil_bio_store";
    private static final String KEY_PREFIX = "veil_bio_";

    private boolean canUseBiometrics() {
        BiometricManager bm = BiometricManager.from(getContext());
        return bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) == BiometricManager.BIOMETRIC_SUCCESS;
    }

    private SecretKey getOrCreateKey(String alias) throws Exception {
        KeyStore ks = KeyStore.getInstance(KEYSTORE_NAME);
        ks.load(null);
        if (ks.containsAlias(alias)) {
            KeyStore.Entry entry = ks.getEntry(alias, null);
            if (entry instanceof KeyStore.SecretKeyEntry) {
                return ((KeyStore.SecretKeyEntry) entry).getSecretKey();
            }
        }
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE_NAME);
        KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(
            alias,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setUserAuthenticationRequired(true)
            .build();
        kg.init(spec);
        return kg.generateKey();
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject res = new JSObject();
        res.put("available", canUseBiometrics());
        call.resolve(res);
    }

    @PluginMethod
    public void enroll(PluginCall call) {
        String profileId = call.getString("profileId");
        String passcode = call.getString("passcode");
        if (profileId == null || profileId.isEmpty() || passcode == null || passcode.isEmpty()) {
            call.reject("Missing profileId or passcode.");
            return;
        }
        if (!canUseBiometrics()) {
            call.reject("Strong biometric authentication is not available on this device.");
            return;
        }

        try {
            SecretKey key = getOrCreateKey(KEY_PREFIX + profileId);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key);

            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle("Enable Biometric Unlock")
                .setSubtitle("Encrypt your Hussh vault passcode with device biometrics")
                .setNegativeButtonText("Cancel")
                .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                .build();

            getActivity().runOnUiThread(() -> {
                BiometricPrompt prompt = new BiometricPrompt(
                    getActivity(),
                    ContextCompat.getMainExecutor(getContext()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                            try {
                                Cipher c = result.getCryptoObject().getCipher();
                                byte[] ct = c.doFinal(passcode.getBytes(StandardCharsets.UTF_8));
                                byte[] iv = c.getIV();
                                JSONObjectRecord rec = new JSONObjectRecord(
                                    Base64.encodeToString(iv, Base64.NO_WRAP),
                                    Base64.encodeToString(ct, Base64.NO_WRAP)
                                );
                                SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                                prefs.edit()
                                    .putString(profileId + "_iv", rec.iv)
                                    .putString(profileId + "_ct", rec.ct)
                                    .apply();
                                JSObject res = new JSObject();
                                res.put("enrolled", true);
                                call.resolve(res);
                            } catch (Exception ex) {
                                call.reject("Failed to encrypt biometric credential: " + ex.getMessage());
                            }
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                            call.reject(errString.toString());
                        }
                    }
                );
                prompt.authenticate(info, new BiometricPrompt.CryptoObject(cipher));
            });
        } catch (Exception ex) {
            call.reject("Biometric setup failed: " + ex.getMessage());
        }
    }

    @PluginMethod
    public void unlock(PluginCall call) {
        String profileId = call.getString("profileId");
        if (profileId == null || profileId.isEmpty()) {
            call.reject("Missing profileId.");
            return;
        }
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String ivB64 = prefs.getString(profileId + "_iv", null);
        String ctB64 = prefs.getString(profileId + "_ct", null);
        if (ivB64 == null || ctB64 == null) {
            call.reject("No stored biometric credential for this profile.");
            return;
        }

        try {
            KeyStore ks = KeyStore.getInstance(KEYSTORE_NAME);
            ks.load(null);
            SecretKey key = (SecretKey) ks.getKey(KEY_PREFIX + profileId, null);
            if (key == null) {
                call.reject("Biometric key missing from Android Keystore.");
                return;
            }
            byte[] iv = Base64.decode(ivB64, Base64.NO_WRAP);
            byte[] ct = Base64.decode(ctB64, Base64.NO_WRAP);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, iv));

            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                .setTitle("Unlock Hussh")
                .setSubtitle("Verify your identity to unlock your local vault")
                .setNegativeButtonText("Use Passcode")
                .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                .build();

            getActivity().runOnUiThread(() -> {
                BiometricPrompt prompt = new BiometricPrompt(
                    getActivity(),
                    ContextCompat.getMainExecutor(getContext()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                            try {
                                Cipher c = result.getCryptoObject().getCipher();
                                byte[] pt = c.doFinal(ct);
                                JSObject res = new JSObject();
                                res.put("passcode", new String(pt, StandardCharsets.UTF_8));
                                call.resolve(res);
                            } catch (Exception ex) {
                                call.reject("Biometric decryption failed: " + ex.getMessage());
                            }
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                            call.reject(errString.toString());
                        }
                    }
                );
                prompt.authenticate(info, new BiometricPrompt.CryptoObject(cipher));
            });
        } catch (Exception ex) {
            call.reject("Biometric unlock failed: " + ex.getMessage());
        }
    }

    @PluginMethod
    public void verify(PluginCall call) {
        if (!canUseBiometrics()) {
            call.reject("Strong biometric authentication is not available on this device.");
            return;
        }
        String subtitle = call.getString("reason", "Verify your identity to unlock locked chat");
        BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
            .setTitle("Unlock Hussh")
            .setSubtitle(subtitle)
            .setNegativeButtonText("Use Passcode")
            .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
            .build();
        getActivity().runOnUiThread(() -> {
            BiometricPrompt prompt = new BiometricPrompt(
                getActivity(),
                ContextCompat.getMainExecutor(getContext()),
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                        JSObject res = new JSObject();
                        res.put("verified", true);
                        call.resolve(res);
                    }

                    @Override
                    public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                        call.reject(errString.toString());
                    }
                }
            );
            prompt.authenticate(info);
        });
    }

    @PluginMethod
    public void disable(PluginCall call) {
        String profileId = call.getString("profileId");
        if (profileId != null && !profileId.isEmpty()) {
            SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().remove(profileId + "_iv").remove(profileId + "_ct").apply();
            try {
                KeyStore ks = KeyStore.getInstance(KEYSTORE_NAME);
                ks.load(null);
                if (ks.containsAlias(KEY_PREFIX + profileId)) {
                    ks.deleteEntry(KEY_PREFIX + profileId);
                }
            } catch (Exception ignored) {
                // Ignore keystore cleanup error
            }
        }
        JSObject res = new JSObject();
        res.put("disabled", true);
        call.resolve(res);
    }

    private static class JSONObjectRecord {
        final String iv;
        final String ct;

        JSONObjectRecord(String iv, String ct) {
            this.iv = iv;
            this.ct = ct;
        }
    }
}
