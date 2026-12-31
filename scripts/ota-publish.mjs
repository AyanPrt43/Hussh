#!/usr/bin/env node
/**
 * Veil Per-Platform Signed OTA Publisher
 *
 * Keeps ./public clean for Capacitor/Electron app bundles while assembling
 * ./.worker-public for Cloudflare Workers with independent per-platform OTA
 * channels at /ota/<platform>/manifest.json and /ota/<platform>/files/...
 *
 * Usage:
 *   node scripts/ota-publish.mjs --platform=ios        # Update ONLY iOS
 *   node scripts/ota-publish.mjs --platform=macos,windows
 *   node scripts/ota-publish.mjs --platform=all        # Update all platforms
 *   node scripts/ota-publish.mjs --auto                # Only platforms whose bundle changed
 *   node scripts/ota-publish.mjs --assemble-only       # Copy ./public + existing ota/ without bumping versions
 *   Add --deploy to run `npx wrangler deploy` afterward.
 */

import crypto from "crypto";
import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const OVERRIDES_DIR = path.join(ROOT, "overrides");
const WORKER_ASSETS_DIR = path.join(ROOT, ".worker-public");
const KEYS_DIR = path.join(ROOT, ".ota-keys");
const KEY_FILE = path.join(KEYS_DIR, "ota-signing.json");
const PUB_OUT_FILE = path.join(PUBLIC_DIR, "js", "ota-public-key.json");
const PKG_FILE = path.join(ROOT, "package.json");
const RELEASE_FILE = path.join(PUBLIC_DIR, "js", "release.js");

export const PLATFORMS = ["ios", "android", "macos", "windows", "linux"];

function readReleaseMetadata() {
  let appVersion = "1.0.0";
  let changelog = [];
  try {
    const pkg = JSON.parse(fs.readFileSync(PKG_FILE, "utf8"));
    if (pkg?.version) appVersion = String(pkg.version);
  } catch {}
  try {
    const raw = fs.readFileSync(RELEASE_FILE, "utf8");
    const verMatch = raw.match(/APP_VERSION\s*=\s*["']([^"']+)["']/);
    if (verMatch?.[1]) appVersion = verMatch[1];
    const logMatch = raw.match(/APP_CHANGELOG\s*=\s*(\[[\s\S]*?\]);/);
    if (logMatch?.[1]) {
      const parsed = JSON.parse(logMatch[1]);
      if (Array.isArray(parsed)) {
        changelog = parsed.map((item) => String(item)).filter(Boolean);
      }
    }
  } catch {}
  return { appVersion, changelog };
}

function ensureSigningKeys() {
  if (fs.existsSync(KEY_FILE)) {
    const saved = JSON.parse(fs.readFileSync(KEY_FILE, "utf8"));
    if (!fs.existsSync(PUB_OUT_FILE)) {
      fs.writeFileSync(PUB_OUT_FILE, JSON.stringify({ spkiB64: saved.spkiB64, jwk: saved.publicJwk }, null, 2));
    }
    return saved;
  }

  const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", {
    namedCurve: "prime256v1"
  });
  const privateJwk = privateKey.export({ format: "jwk" });
  const publicJwk = publicKey.export({ format: "jwk" });
  const spkiB64 = publicKey.export({ type: "spki", format: "der" }).toString("base64");

  fs.mkdirSync(KEYS_DIR, { recursive: true });
  const payload = { spkiB64, publicJwk, privateJwk, createdAt: new Date().toISOString() };
  fs.writeFileSync(KEY_FILE, JSON.stringify(payload, null, 2), { mode: 0o600 });
  fs.writeFileSync(PUB_OUT_FILE, JSON.stringify({ spkiB64, jwk: publicJwk }, null, 2));
  console.log(`Generated new ECDSA P-256 OTA signing keypair at ${path.relative(ROOT, KEY_FILE)}`);
  return payload;
}

function walkFiles(dir, base = dir, out = new Map()) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".DS_Store") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, base, out);
    } else if (entry.isFile()) {
      const rel = path.relative(base, full).split(path.sep).join("/");
      out.set(rel, full);
    }
  }
  return out;
}

function sha256Hex(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function copyDirClean(src, dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === ".DS_Store") continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirClean(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

function assemblePublicWithoutTouchingOta() {
  fs.mkdirSync(WORKER_ASSETS_DIR, { recursive: true });
  for (const entry of fs.readdirSync(WORKER_ASSETS_DIR, { withFileTypes: true })) {
    if (entry.name === "ota") continue;
    fs.rmSync(path.join(WORKER_ASSETS_DIR, entry.name), { recursive: true, force: true });
  }
  for (const entry of fs.readdirSync(PUBLIC_DIR, { withFileTypes: true })) {
    if (entry.name === ".DS_Store") continue;
    const s = path.join(PUBLIC_DIR, entry.name);
    const d = path.join(WORKER_ASSETS_DIR, entry.name);
    if (entry.isDirectory()) {
      copyDirClean(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

function collectPlatformBundle(platform) {
  const files = walkFiles(PUBLIC_DIR);
  const overrideDir = path.join(OVERRIDES_DIR, platform);
  if (fs.existsSync(overrideDir)) {
    const overrides = walkFiles(overrideDir);
    for (const [rel, full] of overrides.entries()) {
      files.set(rel, full);
    }
  }
  const entries = {};
  const buffers = new Map();
  const sortedPaths = Array.from(files.keys()).sort();
  for (const rel of sortedPaths) {
    const buf = fs.readFileSync(files.get(rel));
    buffers.set(rel, buf);
    entries[rel] = {
      sha256: sha256Hex(buf),
      size: buf.length
    };
  }
  const canonicalLines = sortedPaths.map((p) => `${p}:${entries[p].sha256}`).join("\n");
  const bundleHash = sha256Hex(Buffer.from(canonicalLines, "utf8"));
  return { entries, buffers, bundleHash };
}

function readExistingManifest(platform) {
  const p = path.join(WORKER_ASSETS_DIR, "ota", platform, "manifest.json");
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return null;
  }
}

function publishPlatform(platform, keys, nextVersion, releaseMeta) {
  const { entries, buffers, bundleHash } = collectPlatformBundle(platform);
  const platformDir = path.join(WORKER_ASSETS_DIR, "ota", platform);
  const filesDir = path.join(platformDir, "files");
  fs.rmSync(platformDir, { recursive: true, force: true });
  fs.mkdirSync(filesDir, { recursive: true });

  for (const [rel, buf] of buffers.entries()) {
    const target = path.join(filesDir, rel);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, buf);
  }

  const canonicalMsg = `veil-ota-v1:${platform}:${nextVersion}:${bundleHash}`;
  const privateKey = crypto.createPrivateKey({ key: keys.privateJwk, format: "jwk" });
  const sig = crypto.sign("sha256", Buffer.from(canonicalMsg, "utf8"), privateKey).toString("base64");

  const manifest = {
    platform,
    version: nextVersion,
    appVersion: releaseMeta?.appVersion || "1.0.0",
    changelog: Array.isArray(releaseMeta?.changelog) ? releaseMeta.changelog : [],
    bundleHash,
    publishedAt: new Date().toISOString(),
    files: entries,
    signature: sig
  };
  fs.writeFileSync(path.join(platformDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  return manifest;
}

function parseArgs(argv) {
  let platformArg = "";
  let auto = false;
  let assembleOnly = false;
  let deploy = false;

  for (const arg of argv) {
    if (arg.startsWith("--platform=")) {
      platformArg = arg.slice("--platform=".length).trim().toLowerCase();
    } else if (arg.startsWith("--platforms=")) {
      platformArg = arg.slice("--platforms=".length).trim().toLowerCase();
    } else if (arg === "--auto") {
      auto = true;
    } else if (arg === "--assemble-only") {
      assembleOnly = true;
    } else if (arg === "--deploy") {
      deploy = true;
    }
  }
  return { platformArg, auto, assembleOnly, deploy };
}

function main() {
  const { platformArg, auto, assembleOnly, deploy } = parseArgs(process.argv.slice(2));
  const keys = ensureSigningKeys();
  assemblePublicWithoutTouchingOta();

  if (!assembleOnly) {
    let targets = [];
    if (platformArg === "all") {
      targets = [...PLATFORMS];
    } else if (platformArg) {
      targets = platformArg
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      for (const t of targets) {
        if (!PLATFORMS.includes(t)) {
          console.error(`Unknown platform "${t}". Valid platforms: ${PLATFORMS.join(", ")}, all`);
          process.exit(1);
        }
      }
    } else if (auto || !platformArg) {
      for (const p of PLATFORMS) {
        const prev = readExistingManifest(p);
        const curr = collectPlatformBundle(p);
        if (!prev || prev.bundleHash !== curr.bundleHash) {
          targets.push(p);
        }
      }
    }

    if (targets.length === 0) {
      console.log("No platform bundles changed; all OTA manifests remain untouched.");
    } else {
      const releaseMeta = readReleaseMetadata();
      const nowVersion = Date.now();
      for (const p of targets) {
        const prev = readExistingManifest(p);
        const ver = prev && prev.version >= nowVersion ? prev.version + 1 : nowVersion;
        const manifest = publishPlatform(p, keys, ver, releaseMeta);
        console.log(
          `[OTA] Published ${p} -> v${manifest.appVersion} (build ${manifest.version}, ${Object.keys(manifest.files).length} files, hash ${manifest.bundleHash.slice(0, 12)})`
        );
      }
      const untouched = PLATFORMS.filter((p) => !targets.includes(p));
      if (untouched.length > 0) {
        console.log(`[OTA] Untouched platforms: ${untouched.join(", ")}`);
      }
    }
  }

  if (deploy) {
    console.log("Deploying ./.worker-public + Worker to Cloudflare...");
    execSync("npx wrangler deploy", { cwd: ROOT, stdio: "inherit" });
  }
}

main();
