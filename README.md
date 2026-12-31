# Hussh (formerly Veil) — Zero-Storage Encrypted Chat, Voice & Video

![macOS](https://img.shields.io/badge/macOS-Apple%20Silicon%20(.dmg%20%2F%20.zip)-000000?style=flat-square&logo=apple&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-x64%20(.zip)-0078D6?style=flat-square&logo=windows&logoColor=white)
![iOS](https://img.shields.io/badge/iOS-IPA%20(Unsigned)-111111?style=flat-square&logo=apple&logoColor=white)
![Android](https://img.shields.io/badge/Android-APK-3DDC84?style=flat-square&logo=android&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Relay-Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![E2EE](https://img.shields.io/badge/Crypto-ECDH%20%2B%20AES--256--GCM-22c55e?style=flat-square)

**Hussh** (originally codenamed **Veil**) is a **zero-storage, end-to-end encrypted** private messaging, voice calling, and video calling app across **macOS, Windows, iOS, Android, and Web PWA** — powered by the **Web Crypto API**, **direct P2P WebRTC**, and a stateless **Cloudflare Workers + Durable Objects** relay.

---

## Downloads — All Platforms (v1.0.1)

Download prebuilt binaries from the **[v1.0.1 GitHub Release](https://github.com/AyanPrt43/Hussh/releases/tag/v1.0.1)**:

| Platform | File | Size |
| --- | --- | --- |
| **macOS (Apple Silicon)** | [`Hussh-1.0.1-arm64.dmg`](https://github.com/AyanPrt43/Hussh/releases/download/v1.0.1/Hussh-1.0.1-arm64.dmg) | 119 MB |
| **macOS (Apple Silicon)** | [`Hussh-1.0.1-arm64-mac.zip`](https://github.com/AyanPrt43/Hussh/releases/download/v1.0.1/Hussh-1.0.1-arm64-mac.zip) | 116 MB |
| **Windows (x64)** | [`Hussh-1.0.1-win.zip`](https://github.com/AyanPrt43/Hussh/releases/download/v1.0.1/Hussh-1.0.1-win.zip) | 147 MB |
| **Android** | [`Hussh-1.0.1-android.apk`](https://github.com/AyanPrt43/Hussh/releases/download/v1.0.1/Hussh-1.0.1-android.apk) | 4.9 MB |
| **iOS (Unsigned IPA)** | [`Hussh-1.0.1-ios-unsigned.ipa`](https://github.com/AyanPrt43/Hussh/releases/download/v1.0.1/Hussh-1.0.1-ios-unsigned.ipa) | 2.6 MB |

Legacy **Veil** macOS builds (`Veil-1.0.0-arm64.dmg`, `Veil-1.0.1-arm64.dmg`) are archived under the **[v1.0.0-legacy-veil release](https://github.com/AyanPrt43/Hussh/releases/tag/v1.0.0-legacy-veil)**.

> **iOS installation note:** The `.ipa` is unsigned — sideload via AltStore / Sideloadly / Xcode using your own Apple Developer signing profile.
>
> **macOS Gatekeeper note:** Builds are ad-hoc signed. If prompted, right-click **Hussh.app → Open** (or run `xattr -cr /Applications/Hussh.app`).

---

## Live Screenshots

### Desktop App (macOS & Windows)
![Hussh Desktop Welcome](docs/screenshots/desktop-welcome.png)

### Mobile App (iOS & Android)
<p align="center">
  <img src="docs/screenshots/mobile-welcome.png" alt="Hussh Mobile Welcome" width="320" />
</p>

---

## Privacy & Security Architecture

- **End-to-End Encryption (On-Device):** `ECDH` (P-256) key exchange + `ECDSA` (P-256) signed handshakes + `HKDF-SHA256` key derivation + `AES-256-GCM` authenticated encryption with per-message random IVs.
- **Direct P2P Voice & Video Calls:** WebRTC (`DTLS-SRTP`) peer-to-peer calling with optional Encoded Streams frame-level E2EE.
- **Zero Server Database:** `src/worker.js` is a stateless, ephemeral in-memory WebSocket relay on Cloudflare Workers + Durable Objects — zero stored messages, contacts, keys, or accounts.
- **Encrypted Local Vaults:** Multi-profile IndexedDB locked with `PBKDF2-SHA256` (310,000 iterations) + `AES-256-GCM`, plus password-encrypted `.veilvault` backup export/import and cross-device linking.
- **Device Security Integrations:** macOS Touch ID + Keychain, iOS Face ID / Touch ID (`AVAudioSession`), and Android `BiometricPrompt` + `AudioManager`.
- **Browser Hardening:** Strict `Content-Security-Policy`, `HSTS`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Permissions-Policy`.
- **Per-Platform Signed OTA Updates:** `scripts/ota-publish.mjs` publishes ECDSA P-256 signed UI/JS/CSS updates independently per platform channel (`ios`, `android`, `macos`, `windows`, `linux`).

---

## Run & Build from Source

### Local Zero-Dependency Test Server
```bash
python3 dev_server.py
```
Open `http://localhost:8787` in two browser windows to test pairing via one-time invite link/QR, encrypted messages/media/voice notes, and live WebRTC voice & video calls.

### Deploy Relay to Cloudflare Workers (\$0 Free Plan)
```bash
npm install
npx wrangler login
npx wrangler deploy
```

### Build Desktop (Electron) & Mobile (Capacitor)
```bash
npm run desktop          # Run locally
npm run desktop:mac      # Build macOS .dmg / .zip
npm run desktop:win      # Build Windows .exe (NSIS / portable)
npm run desktop:linux    # Build Linux AppImage / .deb

npm run cap:sync         # Sync ./public into ios/ and android/
npm run cap:ios          # Open Xcode project
npm run cap:android      # Open Android Studio project
```

*(Note: Signing keys `.ota-keys/`, `.env`, `android/app/*.jks`, and `local.properties` are strictly excluded via `.gitignore`.)*

---

## Project Structure

```text
Hussh/
├── public/                 # Shared frontend (HTML, CSS, crypto, webrtc, vault, qr, games)
├── src/                    # Cloudflare Worker blind relay (worker.js) & games engine
├── desktop/                # Electron desktop wrapper (main.js, preload.js, icon.png)
├── ios/                    # Capacitor iOS project (Swift plugins & Xcode config)
├── android/                # Capacitor Android project (Java plugins & Gradle config)
├── overrides/              # Per-platform UI/CSS overrides
├── scripts/                # Signed OTA publisher & helper scripts
├── wrangler.toml           # Cloudflare Workers + Durable Objects config
├── dev_server.py           # Local zero-dependency Python test server
├── docs/screenshots/       # Live desktop & mobile screenshots
└── README.md
```

---

## Author

Built by **Ayan Pratap Sonker** ([@AyanPrt43](https://github.com/AyanPrt43)).
