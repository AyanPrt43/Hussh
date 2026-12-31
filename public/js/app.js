import { randomToken, sha256Hex, canonicalPubKey, signString } from "./crypto.js";
import { GamesController } from "./games/client.js";
import {
  renderGamesInviteOverlayHtml,
  renderGamesLandingHtml,
  renderGameLobbyHtml,
  renderGamesHistoryHtml
} from "./games/ui_lobby.js";
import { renderGamePlayHtml, bindGamePlayEvents } from "./games/ui_play.js";
import { APP_VERSION, APP_CHANGELOG } from "./release.js";
import {
  listProfiles,
  createProfile,
  createLinkedProfile,
  unlockProfile,
  saveProfileVault,
  saveDirectSession,
  autoOpenLastProfile,
  deleteProfile,
  panicWipeAll,
  exportEncryptedBackup,
  importEncryptedBackup,
  isBiometricSupported,
  enrollBiometric,
  disableBiometric,
  unlockWithBiometric
} from "./vault.js";
import { renderQrSvg } from "./qr.js";
import { VeilNetwork } from "./webrtc.js";
import {
  DEFAULT_CHAT_WALLPAPER_ID,
  WALLPAPER_PRESETS,
  WALLPAPER_CATEGORIES,
  filterWallpapersByCategory,
  findWallpaperPreset,
  renderWallpaperLayersHtml,
  renderWallpaperSwatchHtml
} from "./wallpapers.js";
import {
  REACTION_EMOJIS,
  BUBBLE_COLOR_THEMES,
  CHAT_THEME_GROUPS,
  resolveBubbleBg,
  resolveChatAppearancePrefs,
  renderMobileChatHeaderHtml,
  renderChatMenuSheetHtml,
  renderContactInfoScreenHtml,
  renderMediaVaultScreenHtml,
  renderChatThemeScreenHtml,
  renderDisappearingScreenHtml,
  renderMuteSheetHtml,
  renderMsgActionOverlayHtml,
  renderDeleteConfirmSheetHtml,
  renderMobileVoiceBarHtml,
  renderPlusAttachMenuHtml,
  renderInlineAudioComposerHtml,
  renderStickersSheetHtml,
  renderDrawingModalHtml,
  renderQuickGallerySheetHtml,
  renderQuickGalleryBodyHtml,
  renderBiometricLockOverlayHtml,
  renderAccountSwitcherSheetHtml,
  renderChatRowMoreSheetHtml,
  renderCallRowMoreSheetHtml,
  renderCallRowActionMenuHtml,
  renderCallInfoScreenHtml,
  renderUsSectionPageHtml,
  renderUsSettingsSheetHtml,
  renderUnifiedMediaLightboxHtml,
  renderLightboxSlideInnerHtml,
  renderLightboxVideoControlsHtml,
  renderLightboxActionsHtml,
  renderMediaTileActionOverlayHtml
} from "./mobile_ui.js";
import {
  isStandaloneApp,
  isDesktopDevice,
  isCapacitorNative,
  isMacDesktop,
  isWindowsDesktop,
  getDevicePlatformKind,
  hasNativeBiometricBridge,
  enrollNativeBiometric,
  unlockNativeBiometric,
  verifyNativeBiometric,
  disableNativeBiometric,
  getPublicWebOrigin,
  DEFAULT_RELAY_ORIGIN,
  getRelayWsBase,
  parseInviteFromUrlOrToken,
  parseDeviceLinkInput,
  getFriendlyDeviceLabel,
  initDeepLinkListener,
  onAppActiveChange,
  initHardwareBackListener,
  onDesktopLockRequest,
  onDesktopMinimize,
  setAppBadgeCount,
  getPlatformChannel,
  getOtaStatus,
  checkRemoteOtaManifest,
  checkAndDownloadPlatformOta,
  applyPlatformOtaUpdate,
  onElectronOtaReady,
  triggerHaptic,
  getNativeNotificationPermissionStatus,
  requestNativeNotificationPermission,
  showSystemNotification,
  cancelSystemNotification,
  syncBackgroundWatchers,
  clearBackgroundWatchers,
  consumePendingNotificationContact,
  onSystemNotificationClick,
  hasNativeGalleryBridge,
  requestNativeGalleryPermission,
  fetchNativeGalleryAlbums,
  fetchNativeGalleryMedia,
  readNativeGalleryMediaFile,
  canSaveNativeGalleryMedia,
  saveNativeMediaToGallery,
  checkNativeMediaExists,
  canManageDesktopMediaFolder,
  getDesktopMediaSaveDir,
  pickDesktopMediaSaveDir,
  saveDesktopMediaFile,
  checkDesktopMediaExists,
  readDesktopMediaFile,
  hasNativeCameraBridge,
  nativeCamStart,
  nativeCamStop,
  nativeCamUpdateFrame,
  nativeCamFlip,
  nativeCamSetZoom,
  nativeCamSetFlashMode,
  nativeCamSetMode,
  nativeCamFocusAt,
  nativeCamCapturePhoto,
  nativeCamStartRecording,
  nativeCamStopRecording,
  hasModernAudioRoute
} from "./native.js";

const icons = {
  lock: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="4"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  shield: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  phone: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  phoneFill: `<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  chatsOutline: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M16 10c0 3.04-2.91 5.5-6.5 5.5-.85 0-1.66-.14-2.4-.39L4 16.5l.88-2.44C3.72 13.07 3 11.61 3 10c0-3.04 2.91-5.5 6.5-5.5S16 6.96 16 10Z"/><path d="M15.5 15.2c.65.19 1.35.3 2.08.3.68 0 1.33-.11 1.92-.31L22 16.3l-.71-1.95c.93-.79 1.51-1.96 1.51-3.25 0-2.19-1.78-4.01-4.1-4.38"/></svg>`,
  chatsFill: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M16.5 11.2c0 3.04-2.91 5.5-6.5 5.5-.86 0-1.68-.14-2.43-.4L4 17.7l.98-2.55C3.76 14.12 3 12.74 3 11.2c0-3.04 2.91-5.5 6.5-5.5s7 2.46 7 5.5Z"/><path opacity="0.88" d="M17.7 7.8c2.47.46 4.3 2.27 4.3 4.45 0 1.24-.58 2.36-1.52 3.16l.74 1.96-2.58-1.02c-.57.19-1.2.29-1.85.29-.44 0-.87-.04-1.28-.12 1.29-1.02 2.19-2.52 2.19-4.31 0-1.6-.68-3.09-1.78-4.13.59-.2 1.19-.31 1.78-.28Z"/></svg>`,
  video: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="3"/></svg>`,
  mic: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`,
  micOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`,
  camera: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  screen: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="3"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  flip: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/></svg>`,
  endCall: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="22" y1="2" x2="2" y2="22"/></svg>`,
  plus: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  send: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
  back: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
  search: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  user: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  key: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
  bell: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  palette: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>`,
  database: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>`,
  chevron: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
  image: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
  pin: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  doc: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  copy: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  reply: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/></svg>`,
  forward: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 17 20 12 15 7"/><path d="M4 18v-2a4 4 0 0 1 4-4h12"/></svg>`,
  edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
  selectText: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V5h16v2"/><path d="M9 20h6"/><path d="M12 5v15"/></svg>`,
  trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  close: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  arrowIn: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="17" y1="7" x2="7" y2="17"/><polyline points="17 17 7 17 7 7"/></svg>`,
  arrowOut: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>`,
  qrScan: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="7" width="4" height="4" rx="1"/><rect x="13" y="7" width="4" height="4" rx="1"/><rect x="7" y="13" width="4" height="4" rx="1"/><path d="M13 13h4v4h-2"/></svg>`,
  bio: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/></svg>`,
  check1: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  check2: `<svg width="15" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 6 7 17 2 12"/><polyline points="22 10 11 21 8.5 18.5"/></svg>`,
  speakerOn: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  speakerOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`,
  bluetooth: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="6.5 6.5 17.5 17.5 12 23 12 1 17.5 6.5 6.5 17.5"/></svg>`,
  download: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  flash: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  sparkles: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>`,
  crop: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>`,
  sticker: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/></svg>`,
  play: `<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3"/></svg>`,
  pause: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`,
  viewOnce: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a10 10 0 0 1 10 10" /><path d="M12 22a10 10 0 0 1-10-10" stroke-dasharray="3 3"/><path d="M22 12a10 10 0 0 1-10 10"/><path d="M2 12A10 10 0 0 1 12 2" stroke-dasharray="3 3"/><path d="M11 8.5 12.5 7v10"/></svg>`,
  volOn: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`,
  volOff: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
  dots: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>`,
  archive: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>`,
  star: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  starFill: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  pinChat: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`,
  devices: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="14" height="10" rx="2"/><path d="M6 18h6"/><rect x="17" y="9" width="5" height="11" rx="1.5"/></svg>`,
  sync: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>`,
  minimize: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="15 9 12 12 15 15"/></svg>`,
  info: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
  timer: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6"/><path d="M12 2v3"/></svg>`,
  waveform: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><line x1="4" y1="10" x2="4" y2="14"/><line x1="8" y1="6" x2="8" y2="18"/><line x1="12" y1="4" x2="12" y2="20"/><line x1="16" y1="7" x2="16" y2="17"/><line x1="20" y1="10" x2="20" y2="14"/></svg>`,
  arrowUp: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>`,
  settings: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  chevronUp: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 15 12 9 18 15"/></svg>`,
  chevronDown: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
  heart: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  heartRed: `<svg width="18" height="18" viewBox="0 0 24 24" fill="#ef4444" stroke="#ef4444" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  ban: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>`,
  markUnread: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><circle cx="12" cy="10" r="2.2" fill="currentColor" stroke="none"/></svg>`,
  minimizeCall: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
  checkCircle: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>`,
  shareSquare: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><polyline points="12 15 12 9"/><polyline points="9 11.5 12 8.5 15 11.5"/></svg>`,
  veilMark: `<img src="/icon.png" alt="Hussh" style="width:68px;height:68px;border-radius:18px;object-fit:cover;box-shadow:0 10px 28px rgba(0,0,0,0.45);display:block;" />`
};

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const blobUrlCache = new Map();

function ensurePlayableMediaUrl(src) {
  if (!src || typeof src !== "string") return "";
  if (!src.startsWith("data:")) return src;
  const hit = blobUrlCache.get(src);
  if (hit) return hit;
  try {
    const marker = src.indexOf(";base64,");
    const b64Start = marker >= 0 ? marker + 8 : src.indexOf(",") + 1;
    if (b64Start <= 0) return src;
    const rawHeader = marker >= 0 ? src.slice(5, marker) : src.slice(5, b64Start - 1);
    const mime = (rawHeader.split(";")[0] || "application/octet-stream").trim();
    const bin = atob(src.slice(b64Start));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
    blobUrlCache.set(src, url);
    return url;
  } catch {
    return src;
  }
}

const resolvedMediaCache = new Map();

function makeTinyMediaBlurPreview(src, maxPx = 110) {
  if (!src || typeof src !== "string" || !src.startsWith("data:image/")) return Promise.resolve("");
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 100;
        const h = img.naturalHeight || img.height || 100;
        const scale = Math.min(1, maxPx / Math.max(w, h));
        const c = document.createElement("canvas");
        c.width = Math.max(12, Math.round(w * scale));
        c.height = Math.max(12, Math.round(h * scale));
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.48));
      } catch {
        resolve("");
      }
    };
    img.onerror = () => resolve("");
    img.src = src;
  });
}

async function saveMessageMediaToDevice(m) {
  if (!m || m.deleted || m.viewOnce || m.localMediaRef) return false;
  const isVid = Boolean(m.video && typeof m.video.src === "string" && !m.video.src.startsWith("data:image/"));
  const rawSrc = isVid ? m.video?.src : (m.photo || (typeof m.video?.src === "string" && m.video.src.startsWith("data:image/") ? m.video.src : ""));
  if (!rawSrc || !rawSrc.startsWith("data:")) return false;

  if (!m.mediaPreview) {
    if (isVid && m.video?.poster) {
      m.mediaPreview = await makeTinyMediaBlurPreview(m.video.poster, 120);
    } else if (!isVid) {
      m.mediaPreview = await makeTinyMediaBlurPreview(rawSrc, 120);
    }
  }

  if (canSaveNativeGalleryMedia()) {
    try {
      const res = await saveNativeMediaToGallery({ dataUrl: rawSrc, type: isVid ? "video" : "photo" });
      if (res?.saved && res?.id) {
        resolvedMediaCache.set(m.id, rawSrc);
        m.localMediaRef = {
          id: res.id,
          type: isVid ? "video" : "photo",
          channel: getPlatformChannel(),
          savedAt: Date.now()
        };
        if (m.mediaPreview) {
          if (isVid && m.video) {
            m.video.poster = m.video.poster || m.mediaPreview;
            delete m.video.src;
          } else {
            delete m.photo;
          }
        }
        return true;
      }
    } catch {
      return false;
    }
  } else if (canManageDesktopMediaFolder()) {
    try {
      const res = await saveDesktopMediaFile({
        dataUrl: rawSrc,
        type: isVid ? "video" : "photo",
        msgId: m.id,
        dirPath: appState.mediaSaveDir || undefined
      });
      if (res?.saved && res?.filePath) {
        appState.mediaSaveDir = res.dirPath || appState.mediaSaveDir;
        resolvedMediaCache.set(m.id, rawSrc);
        m.localMediaRef = {
          filePath: res.filePath,
          mime: res.mime || (isVid ? "video/mp4" : "image/jpeg"),
          type: isVid ? "video" : "photo",
          channel: getPlatformChannel(),
          savedAt: Date.now()
        };
        if (m.mediaPreview) {
          if (isVid && m.video) {
            m.video.poster = m.video.poster || m.mediaPreview;
            delete m.video.src;
          } else {
            delete m.photo;
          }
        }
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

async function loadMessageMediaSrc(m) {
  if (!m) return "";
  if (m.photo) return m.photo;
  if (m.video?.src) return m.video.src;
  const cached = resolvedMediaCache.get(m.id);
  if (cached) return cached;
  const ref = m.localMediaRef;
  if (!ref) return "";

  if (ref.id && isCapacitorNative()) {
    try {
      const res = await readNativeGalleryMediaFile(ref.id, true);
      if (res?.dataUrl) {
        resolvedMediaCache.set(m.id, res.dataUrl);
        appState.missingMediaByMsgId[m.id] = false;
        return res.dataUrl;
      }
    } catch {}
    const existsMap = await checkNativeMediaExists([ref.id]);
    if (existsMap && existsMap[ref.id] === false) {
      appState.missingMediaByMsgId[m.id] = true;
      return "";
    }
  } else if (ref.filePath && canManageDesktopMediaFolder()) {
    const res = await readDesktopMediaFile(ref.filePath, ref.mime || "");
    if (res?.exists && res.dataUrl) {
      resolvedMediaCache.set(m.id, res.dataUrl);
      appState.missingMediaByMsgId[m.id] = false;
      return res.dataUrl;
    }
    if (res && res.exists === false) {
      appState.missingMediaByMsgId[m.id] = true;
      return "";
    }
  }
  return "";
}

async function checkSingleMessageMediaExists(m) {
  const ref = m?.localMediaRef;
  if (!ref) return true;
  if (ref.id && isCapacitorNative()) {
    const map = await checkNativeMediaExists([ref.id]);
    if (map && typeof map[ref.id] === "boolean") {
      appState.missingMediaByMsgId[m.id] = !map[ref.id];
      return map[ref.id];
    }
    return !appState.missingMediaByMsgId[m.id];
  }
  if (ref.filePath && canManageDesktopMediaFolder()) {
    const map = await checkDesktopMediaExists([ref.filePath]);
    if (map && typeof map[ref.filePath] === "boolean") {
      appState.missingMediaByMsgId[m.id] = !map[ref.filePath];
      return map[ref.filePath];
    }
    return !appState.missingMediaByMsgId[m.id];
  }
  return true;
}

async function refreshVisibleChatMediaStatus(contactId) {
  if (!appState.vault || !contactId) return;
  const msgs = getMsgs(contactId);
  if (!msgs.length) return;

  // Backfill any unsaved media first cleanly
  let savedAny = false;
  for (const m of msgs) {
    if (!m.localMediaRef && !m.viewOnce && !m.deleted && (m.photo || m.video?.src)) {
      if (await saveMessageMediaToDevice(m)) savedAny = true;
    }
  }
  if (savedAny) await persistVault();

  const refMsgs = msgs.filter((m) => m.localMediaRef && !m.deleted && !m.viewOnce);
  if (refMsgs.length === 0) return;

  let changedMissing = false;
  if (isCapacitorNative()) {
    const ids = refMsgs.map((m) => m.localMediaRef.id).filter(Boolean);
    const existsMap = await checkNativeMediaExists(ids);
    if (existsMap) {
      for (const m of refMsgs) {
        const id = m.localMediaRef.id;
        if (!id || typeof existsMap[id] !== "boolean") continue;
        const isMissing = !existsMap[id];
        if (Boolean(appState.missingMediaByMsgId[m.id]) !== isMissing) {
          appState.missingMediaByMsgId[m.id] = isMissing;
          if (isMissing) resolvedMediaCache.delete(m.id);
          changedMissing = true;
          updateMessageRowDom(m);
        }
        if (!isMissing && !m.photo && !m.video?.src && !resolvedMediaCache.has(m.id)) {
          loadMessageMediaSrc(m).then((src) => {
            if (src && appState.selectedContactId === contactId && appState.screen === "chat") {
              updateMessageRowDom(m);
            }
          });
        }
      }
    }
  } else if (canManageDesktopMediaFolder()) {
    const paths = refMsgs.map((m) => m.localMediaRef.filePath).filter(Boolean);
    const existsMap = await checkDesktopMediaExists(paths);
    if (existsMap) {
      for (const m of refMsgs) {
        const fp = m.localMediaRef.filePath;
        if (!fp || typeof existsMap[fp] !== "boolean") continue;
        const isMissing = !existsMap[fp];
        if (Boolean(appState.missingMediaByMsgId[m.id]) !== isMissing) {
          appState.missingMediaByMsgId[m.id] = isMissing;
          if (isMissing) resolvedMediaCache.delete(m.id);
          changedMissing = true;
          updateMessageRowDom(m);
        }
        if (!isMissing && !m.photo && !m.video?.src && !resolvedMediaCache.has(m.id)) {
          loadMessageMediaSrc(m).then((src) => {
            if (src && appState.selectedContactId === contactId && appState.screen === "chat") {
              updateMessageRowDom(m);
            }
          });
        }
      }
    }
  }
  if (changedMissing) {
    renderChatExtrasSafe();
  }
}

function renderChatExtrasSafe() {
  if (appState.selectedContactId && appState.screen === "chat") {
    updateChatExtrasDom();
  }
}

function isOnWifiConnection() {
  if (isDesktopDevice() && !isCapacitorNative()) return true;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!conn) return true;
  if (conn.type) {
    return conn.type === "wifi" || conn.type === "ethernet";
  }
  return true;
}

function resolveAutoMediaPref(typeKey, prefs = appState.vault?.prefs) {
  const fallback = prefs?.autoMedia || "Always";
  const val = prefs?.[typeKey];
  return val || fallback;
}

function shouldAutoDownloadMedia(msg) {
  if (!msg || msg.deleted || msg.viewOnce) return true;
  const prefs = appState.vault?.prefs || {};
  const isVid = Boolean(msg.video && typeof msg.video.src === "string" && !msg.video.src.startsWith("data:image/"));
  const isPhoto = Boolean(msg.photo || (msg.video && typeof msg.video.src === "string" && msg.video.src.startsWith("data:image/")));
  const isDoc = Boolean(msg.doc);
  let rule = "Always";
  if (isPhoto) rule = resolveAutoMediaPref("autoMediaPhotos", prefs);
  else if (isVid) rule = resolveAutoMediaPref("autoMediaVideos", prefs);
  else if (isDoc) rule = resolveAutoMediaPref("autoMediaDocs", prefs);
  else return true;
  if (rule === "Never") return false;
  if (rule === "Wi-Fi Only") return isOnWifiConnection();
  return true;
}

function openDeferredMediaDb() {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open("veil_deferred_media_v1", 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("items")) db.createObjectStore("items");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPutDeferredMedia(msgId, payload) {
  const db = await openDeferredMediaDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("items", "readwrite");
      tx.objectStore("items").put(payload, msgId);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function idbGetDeferredMedia(msgId) {
  const db = await openDeferredMediaDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("items", "readonly");
      const req = tx.objectStore("items").get(msgId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbDeleteDeferredMedia(msgId) {
  const db = await openDeferredMediaDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("items", "readwrite");
      tx.objectStore("items").delete(msgId);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function preloadMediaVaultThumbs(contactId) {
  if (!contactId || !appState.vault) return;
  const msgs = getMsgs(contactId);
  let loadedAny = false;
  for (const m of msgs) {
    if (m.deleted || m.viewOnce || m.deferredMedia) continue;
    if (!m.photo && !m.video?.src && m.localMediaRef && !resolvedMediaCache.has(m.id)) {
      const src = await loadMessageMediaSrc(m).catch(() => "");
      if (src) loadedAny = true;
    }
  }
  if (loadedAny && (appState.mobileSubView === "media-vault" || appState.desktopInfoView === "media-vault")) {
    if (window.innerWidth >= 768) renderOverlaysOnly();
    else render();
  }
}

const TRANSPARENT_VIDEO_POSTER =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

function captureVideoPosterDataUrl(src, maxPx = 420) {
  const playable = ensurePlayableMediaUrl(src);
  if (!playable) return Promise.resolve("");
  return new Promise((resolve) => {
    let settled = false;
    const vid = document.createElement("video");
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = "auto";
    const finish = (out) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        vid.pause();
        vid.removeAttribute("src");
        vid.load();
      } catch {}
      resolve(out || "");
    };
    const timer = setTimeout(() => finish(""), 1400);
    const drawFrame = () => {
      try {
        const vw = vid.videoWidth;
        const vh = vid.videoHeight;
        if (!vw || !vh) {
          finish("");
          return;
        }
        const scale = Math.min(1, maxPx / Math.max(vw, vh));
        const cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(vw * scale));
        cv.height = Math.max(1, Math.round(vh * scale));
        cv.getContext("2d")?.drawImage(vid, 0, 0, cv.width, cv.height);
        finish(cv.toDataURL("image/jpeg", 0.72));
      } catch {
        finish("");
      }
    };
    vid.onseeked = drawFrame;
    vid.onloadeddata = () => {
      try {
        const dur = Number(vid.duration);
        const seekAt = Number.isFinite(dur) && dur > 0.15 ? Math.min(0.1, dur / 3) : 0;
        if (seekAt > 0 && vid.currentTime < 0.02) {
          vid.currentTime = seekAt;
          return;
        }
      } catch {}
      drawFrame();
    };
    vid.onerror = () => finish("");
    vid.src = playable;
  });
}

function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function generateShortInviteCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < 5; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function parseInviteInput(raw) {
  return parseInviteFromUrlOrToken(raw);
}

const appState = {
  profiles: [],
  authMode: "unlock", // 'unlock' | 'create' | 'import'
  selectedProfileId: null,
  activeProfileId: null,
  vaultKey: null,
  vault: null, // decrypted vault data
  pendingInviteToken: parseInviteInput(location.hash),
  activeInviteToken: null,
  activeInviteLink: "",
  activeInviteShortCode: "",
  typingByContact: {},
  accountSwitcherOpen: false,
  sessionVaults: {},
  returnProfileId: null,
  bgScreenLocked: false,
  screen: "home", // 'home' | 'calls' | 'chat' | 'invite' | 'settings'
  railTab: "home",
  chatFilter: "all", // 'all' | 'unread' | 'archived' | 'starred'
  sidebarMoreOpen: true,
  desktopMenuOpen: false,
  sidebarFooterMenuOpen: false,
  editSidebarOpen: false,
  settingsPopupOpen: false,
  settingsSearch: "",
  linkSetup: null, // { linkToken, passcode, deviceId, waiting }
  syncOnlinePeers: [],
  profileTab: "overview",
  profileSearchOpen: false,
  profileSearchQuery: "",
  wpCategory: "all",
  settingsCat: null,
  editingProfile: false,
  sharingProfile: false,
  selectedContactId: null,
  search: "",
  draftText: "",
  unreadByContact: {},
  onlineByContact: {},
  attachOpen: false,
  docSubmenu: false,
  cameraModal: false,
  qrScannerOpen: false,
  qrScanFacing: "environment",
  qrScanStream: null,
  qrScanTimer: null,
  contactPickerOpen: false,
  activeMsgId: null,
  replyTo: null,
  editingMsgId: null,
  forwardMsgId: null,
  recordingVoice: false,
  mediaRecorder: null,
  recordedChunks: [],
  recordStartedAt: 0,
  camStream: null,
  callOverlay: null, // { contactId, kind, incoming, state, muted, camOff, sharing, startedAt, frameE2ee }
  localStream: null,
  remoteStream: null,
  toast: "",
  toastTimer: null,
  idleTimer: null,
  biometricAvailable: false,
  nativeNotifPerm: typeof Notification !== "undefined" ? Notification.permission : "default",
  bioPromptInFlight: false,
  autoBioPromptedProfileId: null,
  skipAutoBioPrompt: false,
  passcodeModal: null,
  suppressBgLock: false,
  bannerNotif: null,
  bannerTimer: null,
  photoPreviewSrc: "",
  mediaLightbox: null, // { items, index, menuOpen, isChatMedia, contactId }
  mediaTileMenu: null, // { msgId, contactId }
  pendingScrollToMsgId: null,
  usFlyingHearts: false,
  chatContextMenu: null, // { contactId, x, y }
  contactInfoId: null,
  desktopInfoView: null, // null | 'media-vault' | 'chat-theme' | 'disappearing'
  mobileSubView: null, // null | 'contact-info' | 'media-vault' | 'chat-theme' | 'disappearing'
  mediaVaultTab: "media", // 'media' | 'links' | 'docs'
  chatHeaderMenuOpen: false,
  chatSearchOpen: false,
  chatSearchQuery: "",
  chatSearchIdx: 0,
  muteSheetOpen: false,
  msgActionModalId: null,
  msgActionMoreOpen: false,
  msgActionAnchor: null,
  selectingMsgTextId: null,
  voiceLocked: false,
  voiceElapsedSec: 0,
  voiceSlideArmed: false,
  audioMode: "idle", // 'idle' | 'recording' | 'preview'
  audioPreviewData: null, // { dataUrl, durSec, playing }
  audioLiveLevels: Array(84).fill(0),
  stickersOpen: false,
  drawingOpen: false,
  drawColor: "#ffffff",
  gallerySheetOpen: false,
  galleryExpanded: false,
  galleryTab: "photos",
  galleryActiveAlbum: null,
  galleryActiveAlbumTitle: "",
  gallerySelectedIds: [],
  galleryDeviceItems: [],
  galleryAlbums: [],
  galleryNativeItems: [],
  galleryNativeHasMore: false,
  galleryNativeStatus: "default",
  galleryHd: true,
  galleryFromCamera: false,
  camRecentNative: [],
  lockScreen: null,
  usUnlocked: false,
  usActiveTab: "notes",
  usSettingsOpen: false,
  usShowForm: "",
  pendingAcceptGameInvite: false,
  myGameEcdsaFp: "",
  playingVoiceId: null,
  mobileAnimPush: "",
  msgSelectMode: false,
  selectedMsgIds: [],
  deleteSheetOpen: false,
  themeResetMenuOpen: false,
  bubblePickerOpen: false,
  lockedChatUnlockedIds: {},
  starredFilterContactId: null,
  linkedDeviceDetailId: null,
  linkedLearnMoreOpen: false,
  qrScannerForLink: false,
  qrLinkCodeInputOpen: false,
  chatsMoreMenuOpen: false,
  chatListSelectMode: false,
  selectedChatIds: [],
  chatRowMoreSheetId: null,
  callsMoreMenuOpen: false,
  callsFilter: "all", // 'all' | 'favorites'
  callsPickerKind: null, // null | 'voice' | 'video'
  callRowActionLogId: null,
  callRowActionMoreOpen: false,
  callRowMoreSheetLogId: null,
  callInfoContactId: null,
  callInfoName: "",
  otaModal: null, // null | { stage: 'available' | 'updating' | 'error', version, fileCount, totalBytes, progress, statusText, platform, manifest }
  dismissedOtaVersion: 0,
  otaInfo: {
    platform: getPlatformChannel(),
    version: 0,
    pendingApply: false,
    checking: false,
    lastCheckedAt: 0
  },
  photoPreviewViewOnceId: null,
  videoPreviewData: null,
  mediaSaveDir: "",
  missingMediaByMsgId: {},
  camUi: {
    open: false,
    nativeActive: false,
    hasUltraWide: false,
    facing: "environment",
    mode: "PHOTO",
    flashMode: "off",
    flashOn: false,
    zoom: 1,
    zoomMin: 1,
    zoomMax: 2,
    filter: "none",
    filterMenuOpen: false,
    recording: false,
    recSeconds: 0,
    focusBox: null
  },
  mediaEditor: null,
  ringtoneTimer: null,
  audioCtx: null
};

const net = new VeilNetwork({
  onRelayStatus: () => {},
  onSocketOpen: (contactId) => {
    flushPendingForContact(contactId);
  },
  onPeerPresence: (contactId, online) => {
    appState.onlineByContact[contactId] = online;
    if (typeof updatePresenceDom === "function") {
      updatePresenceDom(contactId, online);
    } else {
      renderSafe();
    }
  },
  onUsSignal: async (contactId, ev) => {
    await handleIncomingUsPartnerSignal(contactId, ev);
  },
  onPairSuccess: async ({ peerProfile, session }) => {
    if (!appState.vault) return;
    let existing = appState.vault.contacts.find((c) => c.channelHash === session.channelHash);
    if (!existing) {
      existing = {
        id: `c_${randomToken(6)}`,
        name: peerProfile.displayName || "Friend",
        username: peerProfile.username || "@veil",
        statusNote: peerProfile.statusNote || "",
        ecdhPubJwk: peerProfile.ecdhPubJwk,
        ecdsaPubJwk: peerProfile.ecdsaPubJwk,
        channelHash: session.channelHash,
        safetyNumber: session.safetyNumber,
        verified: false,
        addedAt: Date.now()
      };
      appState.vault.contacts.unshift(existing);
      appState.vault.chatsByPeer[existing.id] = [];
      await persistVault();
      broadcastSyncOp({ op: "contact-upsert", contact: existing });
    }
    appState.activeInviteToken = null;
    appState.activeInviteLink = "";
    appState.sharingProfile = false;
    appState.selectedContactId = existing.id;
    appState.screen = "chat";
    await net.connectContact(existing, appState.vault.keys, appState.vault.deviceId);
    syncGamesPartnerContext(existing).catch(() => {});
    syncNativeBgWatchers().catch(() => {});
    showToast(`Paired securely with ${existing.name}`);
    render();
  },
  onGameSignal: async (contactId, ev) => {
    const c = getContact(contactId);
    if (!c || c.blocked || !c.ecdsaPubJwk) return;
    const pFp = await getEcdsaFp(c.ecdsaPubJwk);
    gamesCtrl.handleIncomingPartnerSignal(
      {
        contactId: c.id,
        channelHash: c.channelHash,
        partnerFingerprint: pFp,
        partnerName: c.name,
        partnerAvatar: c.avatarUrl || ""
      },
      ev
    );
  },
  onDeviceLinkBundle: async (bundle) => {
    if (!appState.linkSetup || !bundle?.keys || !bundle?.profile) return;
    try {
      const setup = appState.linkSetup;
      const linkedData = {
        ...bundle,
        deviceId: setup.deviceId,
        deviceRole: "linked",
        deviceName: getFriendlyDeviceLabel(),
        devicePlatform: getPlatformChannel()
      };
      const res = await createLinkedProfile({ linkedData, passcode: setup.passcode });
      appState.linkSetup = null;
      await onVaultUnlocked(res);
      showToast("Device linked & chats synced!");
    } catch (err) {
      showToast(err?.message || "Failed saving linked vault");
    }
  },
  onSyncSocketOpen: () => {
    if (!appState.vault) return;
    net.sendSyncEvent(
      {
        kind: "sync-hello",
        deviceId: appState.vault.deviceId,
        deviceName: appState.vault.deviceName || getFriendlyDeviceLabel(),
        platform: appState.vault.devicePlatform || getPlatformChannel()
      },
      { queue: false }
    ).catch(() => {});
  },
  onSyncPeers: (peers) => {
    appState.syncOnlinePeers = Array.isArray(peers) ? peers : [];
    if (appState.settingsPopupOpen || appState.screen === "settings") {
      renderOverlaysOnly();
    }
  },
  onSyncEvent: async (ev, fromPeer) => {
    await handleDeviceSyncEvent(ev, fromPeer);
  },
  onEncryptedChatEvent: async (contactId, ev) => {
    if (!appState.vault) return;
    if (getContact(contactId)?.blocked) return;
    const list = getMsgs(contactId);
    if (ev.kind === "chat-msg") {
      if (ev.senderDeviceId && ev.senderDeviceId === appState.vault.deviceId) return;
      if (list.some((m) => m.id === ev.msg.id)) return;
      const fromOwnOtherDevice =
        Boolean(ev.senderFingerprint) && ev.senderFingerprint === appState.vault.keys.fingerprint;
      const peerContact = getContact(contactId);
      const chatUnlocked = !peerContact?.locked || Boolean(appState.lockedChatUnlockedIds[contactId]);
      const isViewing =
        !fromOwnOtherDevice &&
        chatUnlocked &&
        !appState.lockScreen &&
        appState.selectedContactId === contactId &&
        appState.screen === "chat" &&
        document.visibilityState === "visible";
      const storedMsg = {
        ...ev.msg,
        me: fromOwnOtherDevice,
        status: fromOwnOtherDevice ? ev.msg.status || "sent" : ev.msg.status,
        ackedSeen: fromOwnOtherDevice ? true : isViewing
      };
      let needsAutoSave = !fromOwnOtherDevice && !storedMsg.viewOnce && (storedMsg.photo || storedMsg.video?.src);
      const hasAnyIncomingMedia = !fromOwnOtherDevice && !storedMsg.viewOnce && (storedMsg.photo || storedMsg.video?.src || storedMsg.doc?.url);
      if (hasAnyIncomingMedia && !shouldAutoDownloadMedia(storedMsg)) {
        needsAutoSave = false;
        const isVid = Boolean(storedMsg.video?.src && !storedMsg.video.src.startsWith("data:image/"));
        const isDoc = Boolean(storedMsg.doc?.url);
        const mediaType = isDoc ? "doc" : isVid ? "video" : "photo";
        const deferredPayload = {};
        if (storedMsg.photo) deferredPayload.photo = storedMsg.photo;
        if (storedMsg.video) deferredPayload.video = { ...storedMsg.video };
        if (storedMsg.doc) deferredPayload.doc = { ...storedMsg.doc };
        const rawStr = storedMsg.photo || storedMsg.video?.src || storedMsg.doc?.url || "";
        const approxBytes = Math.round(rawStr.length * 0.72);
        await idbPutDeferredMedia(storedMsg.id, deferredPayload);
        if (!storedMsg.mediaPreview) {
          if (isVid && storedMsg.video?.poster) {
            storedMsg.mediaPreview = await makeTinyMediaBlurPreview(storedMsg.video.poster, 100);
          } else if (storedMsg.photo) {
            storedMsg.mediaPreview = await makeTinyMediaBlurPreview(storedMsg.photo, 100);
          }
        }
        storedMsg.deferredMedia = {
          type: mediaType,
          name: storedMsg.doc?.name || "",
          ext: storedMsg.doc?.ext || "",
          size: storedMsg.doc?.size || (approxBytes > 0 ? formatBytes(approxBytes) : ""),
          sizeBytes: approxBytes
        };
        delete storedMsg.photo;
        if (storedMsg.video) {
          delete storedMsg.video.src;
        }
        if (storedMsg.doc) {
          delete storedMsg.doc.url;
        }
      }
      list.push(storedMsg);
      if (fromOwnOtherDevice) {
        appState.unreadByContact[contactId] = 0;
        syncAppBadge();
      } else if (!isViewing) {
        appState.unreadByContact[contactId] = (appState.unreadByContact[contactId] || 0) + 1;
        syncAppBadge();
        notifyPeerMessage(contactId, ev.msg);
      } else if (!appState.callOverlay && !getContact(contactId)?.muted) {
        playTone(620, 0.06);
      }
      await persistVault();
      const syncStoredMsg = cloneMsgForSync(storedMsg);
      if (needsAutoSave) {
        saveMessageMediaToDevice(storedMsg).then(async (didSave) => {
          if (didSave) {
            await persistVault();
            if (appState.selectedContactId === contactId && appState.screen === "chat") {
              updateMessageRowDom(storedMsg);
            }
          }
        });
      }
      if (appState.typingByContact[contactId]) {
        appState.typingByContact[contactId] = false;
        if (typeof updateTypingUiDom === "function") updateTypingUiDom(contactId);
      }
      if (appState.selectedContactId === contactId && appState.screen === "chat" && chatUnlocked) {
        appendMessageToChatDom(storedMsg);
        resetChatLockIdleTimer();
      }
      updatePeerListItemDom(contactId);

      const c = peerContact;
      if (c && !fromOwnOtherDevice) {
        const ackStatus = isViewing && appState.vault.prefs.readReceipts !== false ? "seen" : "delivered";
        net.sendEncrypted(c, { kind: "msg-ack", ids: [ev.msg.id], status: ackStatus }).catch(() => {});
        broadcastSyncOp({ op: "msg-upsert", contactId: c.id, contactSnapshot: stripContactForSync(c), msg: syncStoredMsg });
      }
    } else if (ev.kind === "chat-typing") {
      if (ev.senderDeviceId && ev.senderDeviceId === appState.vault.deviceId) return;
      if (ev.senderFingerprint && ev.senderFingerprint === appState.vault.keys.fingerprint) return;
      setRemoteTypingState(contactId, Boolean(ev.typing));
    } else if (ev.kind === "msg-ack") {
      const rank = { sent: 1, delivered: 2, seen: 3 };
      const nextStatus = ev.status === "seen" ? "seen" : "delivered";
      let updated = false;
      for (const m of list) {
        if (m.me && Array.isArray(ev.ids) && ev.ids.includes(m.id)) {
          if ((rank[nextStatus] || 0) > (rank[m.status || "sent"] || 1)) {
            m.status = nextStatus;
            updateMessageTickDom(m);
            updated = true;
          }
        }
      }
      if (updated) {
        await persistVault();
      }
    } else if (ev.kind === "msg-edit") {
      const m = list.find((x) => x.id === ev.id);
      if (m && !m.deleted) {
        m.text = ev.text;
        m.edited = true;
        await persistVault();
        updateMessageRowDom(m);
        updatePeerListItemDom(contactId);
        broadcastSyncOp({ op: "msg-edit", contactId, id: m.id, text: ev.text });
      }
    } else if (ev.kind === "msg-delete") {
      const m = list.find((x) => x.id === ev.id);
      if (m) {
        m.deleted = true;
        m.text = "This message was deleted";
        delete m.photo;
        delete m.video;
        delete m.viewOnce;
        delete m.voice;
        delete m.doc;
        delete m.location;
        delete m.contactCard;
        delete m.replyTo;
        await persistVault();
        updateMessageRowDom(m);
        updatePeerListItemDom(contactId);
        broadcastSyncOp({ op: "msg-delete", contactId, id: m.id, text: m.text });
      }
    } else if (ev.kind === "msg-react") {
      if (ev.senderDeviceId && ev.senderDeviceId === appState.vault.deviceId) return;
      const m = list.find((x) => x.id === ev.id);
      if (m && !m.deleted) {
        const fromOwnOtherDevice =
          Boolean(ev.senderFingerprint) && ev.senderFingerprint === appState.vault.keys.fingerprint;
        applyMsgReaction(m, ev.emoji, fromOwnOtherDevice, ev.action || null);
        await persistVault();
        updateMessageRowDom(m);
        if (!fromOwnOtherDevice) {
          broadcastSyncOp({
            op: "msg-react",
            contactId,
            channelHash: c?.channelHash,
            id: m.id,
            emoji: ev.emoji,
            me: false,
            action: ev.action || null
          });
        }
      }
    } else if (ev.kind === "chat-setting-sync") {
      if (ev.senderDeviceId && ev.senderDeviceId === appState.vault.deviceId) return;
      const c = getContact(contactId);
      if (!c) return;
      const fromOwnOtherDevice =
        Boolean(ev.senderFingerprint) && ev.senderFingerprint === appState.vault.keys.fingerprint;
      const actorName = fromOwnOtherDevice ? "You" : c.name;
      let sysText = "";
      if (ev.setting === "theme") {
        const sanitizedTheme = !fromOwnOtherDevice && ev.chatTheme
          ? {
              wallpaperId: ev.chatTheme.wallpaperId === "custom" ? DEFAULT_CHAT_WALLPAPER_ID : (ev.chatTheme.wallpaperId || DEFAULT_CHAT_WALLPAPER_ID),
              chatWallpaper: ev.chatTheme.chatWallpaper === "custom" ? DEFAULT_CHAT_WALLPAPER_ID : (ev.chatTheme.chatWallpaper || DEFAULT_CHAT_WALLPAPER_ID),
              bubbleId: ev.chatTheme.bubbleId || "forest"
            }
          : (ev.chatTheme ? { ...ev.chatTheme } : null);
        if (sanitizedTheme) c.chatTheme = sanitizedTheme;
        else delete c.chatTheme;
        sysText = sanitizedTheme
          ? `${actorName} changed the chat theme to ${ev.label || "Custom"}`
          : `${actorName} reset the chat theme to default`;
      } else if (ev.setting === "disappearing") {
        const val = ev.disappearing || "Off";
        c.disappearing = val;
        sysText =
          val === "Off"
            ? `${actorName} turned off disappearing messages.`
            : `${actorName} turned on disappearing messages (${val}).`;
      }
      if (ev.setting === "theme") {
        await persistVault();
        broadcastSyncOp({ op: "contact-theme", contactId: c.id, channelHash: c.channelHash, chatTheme: c.chatTheme ? { ...c.chatTheme } : null });
      }
      if (sysText) {
        if (!ev.msgId || !list.some((x) => x.id === ev.msgId)) {
          const sysMsg = {
            id: ev.msgId || `m_${randomToken(8)}`,
            system: true,
            systemKind: ev.setting,
            text: sysText,
            time: nowTime(),
            ts: Date.now()
          };
          list.push(sysMsg);
          if (!fromOwnOtherDevice) {
            broadcastSyncOp({ op: "msg-upsert", contactId: c.id, contactSnapshot: stripContactForSync(c), msg: sysMsg });
          }
        }
        await persistVault();
        if (appState.selectedContactId === contactId && appState.screen === "chat") {
          renderSafe();
        } else {
          updatePeerListItemDom(contactId);
        }
      } else if (ev.setting === "theme") {
        if (appState.selectedContactId === contactId && appState.screen === "chat") renderSafe();
      }
    }
  },
  onIncomingCall: (contactId, kind, callId = null) => {
    if (getContact(contactId)?.blocked) return;
    if (appState.callOverlay && appState.callOverlay.state !== "ended") return;
    const c = getContact(contactId);
    const desktop = isDesktopDevice();
    const defaultRoute = desktop ? "default" : (kind === "video" ? "speaker" : "earpiece");
    appState.callOverlay = {
      contactId,
      callId,
      kind,
      incoming: true,
      state: "ringing",
      muted: false,
      speakerOn: desktop ? true : kind === "video",
      audioRoute: defaultRoute,
      audioRoutes: [],
      routeMenuOpen: false,
      camOff: kind !== "video",
      sharing: false,
      startedAt: Date.now(),
      frameE2ee: false
    };
    startRingtone();
    renderCallLayer();
    if (document.hidden || !document.hasFocus() || isCapacitorNative()) {
      showSystemNotification({
        id: `call_${contactId}`,
        title: c?.name || "Hussh",
        body: kind === "video" ? "Incoming video call..." : "Incoming voice call...",
        contactId,
        isCall: true
      });
    }
  },
  onCallHandledElsewhere: (contactId, callId, _action) => {
    stopRingtone();
    if (contactId) cancelSystemNotification(`call_${contactId}`);
    if (appState.callOverlay && appState.callOverlay.incoming) {
      if (!callId || !appState.callOverlay.callId || appState.callOverlay.callId === callId) {
        appState.callOverlay = null;
        appState.localStream = null;
        appState.remoteStream = null;
        renderCallLayer();
      }
    }
  },
  onCallState: (state) => {
    if (appState.callOverlay) {
      appState.callOverlay.state = state;
      if (state === "connected" && !appState.callOverlay.connectedAt) {
        appState.callOverlay.connectedAt = Date.now();
        stopRingtone();
        if (appState.callOverlay.contactId) {
          cancelSystemNotification(`call_${appState.callOverlay.contactId}`);
        }
        const desktop = isDesktopDevice();
        const ch = getPlatformChannel();
        if (!desktop && appState.callOverlay.kind === "voice") {
          net.setProximitySensor(true).catch(() => {});
        }
        if (!desktop && (ch === "android" || hasModernAudioRoute())) {
          applyActiveCallAudioRoute().catch(() => {});
        } else {
          net.getAvailableAudioRoutes().then((info) => {
            if (appState.callOverlay && !appState.callOverlay.incoming) {
              appState.callOverlay.audioRoutes = info?.routes || [];
              if (desktop && info?.hasBluetooth) {
                applyActiveCallAudioRoute().catch(() => {});
              }
            }
          }).catch(() => {});
        }
      }
      renderCallLayer();
    }
  },
  onStreams: (localStream, remoteStream, frameE2ee) => {
    appState.localStream = localStream;
    appState.remoteStream = remoteStream;
    if (appState.callOverlay) appState.callOverlay.frameE2ee = frameE2ee;
    attachMediaStreams();
  },
  onCallEnded: async () => {
    stopRingtone();
    net.setProximitySensor(false).catch(() => {});
    if (appState.callOverlay?.contactId) {
      cancelSystemNotification(`call_${appState.callOverlay.contactId}`);
    }
    if (appState.callOverlay && appState.vault) {
      const c = getContact(appState.callOverlay.contactId);
      const durSec = appState.callOverlay.connectedAt
        ? Math.max(1, Math.round((Date.now() - appState.callOverlay.connectedAt) / 1000))
        : 0;
      const mm = String(Math.floor(durSec / 60)).padStart(2, "0");
      const ss = String(durSec % 60).padStart(2, "0");
      const wasIncoming = Boolean(appState.callOverlay.incoming);
      const kind = appState.callOverlay.kind || "voice";
      const durLabel = durSec > 0 ? `${mm}:${ss}` : "Missed";
      const chatDurLabel = durSec > 0 ? `${Math.floor(durSec / 60)}:${ss}` : (wasIncoming ? "Missed" : "No answer");
      const newCallLog = {
        id: `call_${randomToken(5)}`,
        contactId: appState.callOverlay.contactId,
        name: c ? c.name : "Peer",
        kind,
        dir: wasIncoming ? "incoming" : "outgoing",
        status: durSec > 0 ? "answered" : "missed",
        duration: durLabel,
        dateLabel: formatCallDateLabel(Date.now()),
        time: nowTime(),
        ts: Date.now()
      };
      appState.vault.callLogs.unshift(newCallLog);
      broadcastSyncOp({ op: "call-log-upsert", channelHash: c?.channelHash || "", log: newCallLog });
      if (c) {
        const callMsg = {
          id: `m_call_${randomToken(6)}`,
          me: !wasIncoming,
          time: nowTime(),
          ts: Date.now(),
          callInfo: {
            kind,
            dir: wasIncoming ? "incoming" : "outgoing",
            status: durSec > 0 ? "answered" : "missed",
            durationSec: durSec,
            durationText: chatDurLabel
          },
          status: "seen"
        };
        getMsgs(c.id).push(callMsg);
        broadcastSyncOp({ op: "msg-upsert", contactId: c.id, contactSnapshot: stripContactForSync(c), msg: callMsg });
      }
      await persistVault();
    }
    appState.callOverlay = null;
    appState.localStream = null;
    appState.remoteStream = null;
    render();
    if (appState.otaInfo.pendingApply) {
      appState.otaInfo.pendingApply = false;
      showToast("Applying downloaded update...");
      setTimeout(() => {
        applyPlatformOtaUpdate().catch(() => {});
      }, 600);
    }
  }
});

function showToast(msg) {
  appState.toast = msg;
  clearTimeout(appState.toastTimer);
  renderOverlaysOnly();
  appState.toastTimer = setTimeout(() => {
    appState.toast = "";
    renderOverlaysOnly();
  }, 2800);
}

let activeRingNodes = [];
let activeRingSession = 0;

function stopActiveRingNodes() {
  activeRingSession += 1;
  const nodes = activeRingNodes.splice(0, activeRingNodes.length);
  for (const item of nodes) {
    try {
      item.gain?.gain?.cancelScheduledValues?.(0);
      item.gain?.gain?.setValueAtTime?.(0, 0);
      item.osc?.stop?.(0);
      item.osc?.disconnect?.();
      item.gain?.disconnect?.();
    } catch {}
  }
}

async function closeAudioCtx() {
  stopActiveRingNodes();
  if (appState.audioCtx && appState.audioCtx.state !== "closed") {
    try {
      await appState.audioCtx.close();
    } catch {
      // Ignore close race
    }
  }
  appState.audioCtx = null;
}

function ensureAudioCtx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!appState.audioCtx || appState.audioCtx.state === "closed") {
    appState.audioCtx = new Ctx();
  }
  if (appState.audioCtx.state === "suspended") {
    appState.audioCtx.resume().catch(() => {});
  }
  return appState.audioCtx;
}

function playTone(freq = 520, sec = 0.12, vol = 0.04, delaySec = 0) {
  if (!appState.vault?.prefs?.sounds) return;
  if (!appState.callOverlay?.incoming) return;
  const session = activeRingSession;
  try {
    const ctx = ensureAudioCtx();
    if (!ctx || session !== activeRingSession) return;
    const t0 = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + sec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    const entry = { osc, gain };
    activeRingNodes.push(entry);
    osc.onended = () => {
      const idx = activeRingNodes.indexOf(entry);
      if (idx >= 0) activeRingNodes.splice(idx, 1);
      try { osc.disconnect(); gain.disconnect(); } catch {}
    };
    osc.start(t0);
    osc.stop(t0 + sec + 0.01);
  } catch {
    // Ignore autoplay restriction
  }
}

function buildChimeWavUrl(freqA, freqB) {
  const rate = 8000;
  const half = Math.floor(rate * 0.075);
  const total = half * 2;
  const buf = new ArrayBuffer(44 + total * 2);
  const view = new DataView(buf);
  const writeStr = (off, s) => {
    for (let i = 0; i < s.length; i += 1) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + total * 2, true);
  writeStr(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, total * 2, true);
  for (let i = 0; i < total; i += 1) {
    const f = i < half ? freqA : freqB;
    const localIdx = i < half ? i : i - half;
    const env = Math.sin((Math.PI * localIdx) / half);
    const sample = Math.sin((2 * Math.PI * f * i) / rate) * env * 0.25;
    view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
  }
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

let muteWavUrl = null;
let unmuteWavUrl = null;

function playMuteChime(isMuted) {
  if (appState.vault?.prefs?.sounds === false) return;
  try {
    if (!muteWavUrl) muteWavUrl = buildChimeWavUrl(580, 390);
    if (!unmuteWavUrl) unmuteWavUrl = buildChimeWavUrl(420, 660);
    const audio = new Audio(isMuted ? muteWavUrl : unmuteWavUrl);
    audio.volume = 0.55;
    audio.play().catch(() => {});
  } catch {
    // Ignore autoplay restriction
  }
}

function playInstrumentTone(freq, durSec = 0.45, vol = 0.055, delaySec = 0) {
  if (!appState.vault?.prefs?.sounds) return;
  if (!appState.callOverlay?.incoming) return;
  const session = activeRingSession;
  try {
    const ctx = ensureAudioCtx();
    if (!ctx || session !== activeRingSession) return;
    const t0 = ctx.currentTime + delaySec;

    // Warm piano/marimba blend: fundamental + gentle 2nd harmonic shimmer + soft bell 3rd partial
    const partials = [
      { mult: 1, gainScale: 1.0, type: "triangle" },
      { mult: 2, gainScale: 0.34, type: "sine" },
      { mult: 3, gainScale: 0.12, type: "sine" }
    ];
    for (const part of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = part.type;
      osc.frequency.setValueAtTime(freq * part.mult, t0);
      const peak = Math.max(0.0005, vol * part.gainScale);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + 0.018);
      gain.gain.exponentialRampToValueAtTime(peak * 0.45, t0 + Math.min(durSec * 0.45, 0.18));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      const entry = { osc, gain };
      activeRingNodes.push(entry);
      osc.onended = () => {
        const idx = activeRingNodes.indexOf(entry);
        if (idx >= 0) activeRingNodes.splice(idx, 1);
        try { osc.disconnect(); gain.disconnect(); } catch {}
      };
      osc.start(t0);
      osc.stop(t0 + durSec + 0.02);
    }
  } catch {
    // Ignore autoplay restriction
  }
}

function playRingBurst() {
  if (!appState.callOverlay?.incoming) return;
  // Serene instrumental acoustic/piano-style melody (Amaj9 -> F#m7 arpeggiated motif)
  const melody = [
    { f: 440.0, d: 0.55, v: 0.048, t: 0.0 },   // A4
    { f: 554.37, d: 0.52, v: 0.052, t: 0.24 }, // C#5
    { f: 659.25, d: 0.55, v: 0.055, t: 0.48 }, // E5
    { f: 830.61, d: 0.72, v: 0.052, t: 0.72 }, // G#5
    { f: 659.25, d: 0.48, v: 0.045, t: 1.12 }, // E5
    { f: 739.99, d: 0.60, v: 0.052, t: 1.38 }, // F#5
    { f: 554.37, d: 0.56, v: 0.046, t: 1.66 }, // C#5
    { f: 659.25, d: 0.92, v: 0.050, t: 1.94 }  // E5 resolve
  ];
  // Gentle bass pad accompaniment
  playInstrumentTone(220.0, 1.05, 0.030, 0.0);
  playInstrumentTone(185.0, 1.15, 0.028, 1.38);
  for (const n of melody) {
    playInstrumentTone(n.f, n.d, n.v, n.t);
  }
  navigator.vibrate?.([180, 120, 220]);
}

function startRingtone() {
  stopRingtone();
  playRingBurst();
  appState.ringtoneTimer = setInterval(() => {
    if (!appState.callOverlay?.incoming) {
      stopRingtone();
      return;
    }
    playRingBurst();
  }, 3400);
}

function stopRingtone() {
  if (appState.ringtoneTimer) {
    clearInterval(appState.ringtoneTimer);
    appState.ringtoneTimer = null;
  }
  stopActiveRingNodes();
}

function showNotifBanner(contactId, msg) {
  const c = getContact(contactId);
  const isLocked = Boolean(c?.locked && !appState.lockedChatUnlockedIds[contactId]);
  const unreadCnt = Math.max(1, appState.unreadByContact[contactId] || 1);
  const mode = appState.vault?.prefs?.previews || "Name Only";
  const title = !isLocked && mode === "Hidden" ? "New Encrypted Message" : (c ? c.name : "Hussh");
  const body = isLocked
    ? (unreadCnt === 1 ? "1 New Message" : `${unreadCnt} New Messages`)
    : mode === "Name & Text"
      ? msgPreview(msg)
      : (mode === "Name Only" ? "Sent you an encrypted message" : "Tap to open Hussh");
  appState.bannerNotif = {
    contactId,
    contact: c,
    title,
    body
  };
  clearTimeout(appState.bannerTimer);
  renderOverlaysOnly();
  appState.bannerTimer = setTimeout(() => {
    appState.bannerNotif = null;
    renderOverlaysOnly();
  }, 4500);
}

function notifyPeerMessage(contactId, msg) {
  const peer = getContact(contactId);
  if (peer?.muted || peer?.blocked) return;
  const isLocked = Boolean(peer?.locked && !appState.lockedChatUnlockedIds[contactId]);
  const unreadCnt = Math.max(1, appState.unreadByContact[contactId] || 1);
  playTone(660, 0.09);
  const allowPush = appState.vault?.prefs?.pushAlerts !== false;
  const shouldOsNotify = allowPush && (document.hidden || !document.hasFocus() || isCapacitorNative());
  if (!shouldOsNotify) {
    showNotifBanner(contactId, msg);
  }
  if (!allowPush) return;
  if (shouldOsNotify) {
    const mode = appState.vault.prefs.previews;
    const title = !isLocked && mode === "Hidden" ? "Hussh" : peer ? peer.name : "Hussh";
    const body = isLocked
      ? (unreadCnt === 1 ? "1 New Message" : `${unreadCnt} New Messages`)
      : mode === "Name & Text"
        ? msgPreview(msg)
        : "New encrypted message";
    showSystemNotification({
      id: `msg_${contactId}`,
      title,
      body,
      contactId,
      isCall: false
    });
  }
}

async function syncNativeBgWatchers() {
  if (!isCapacitorNative() || !appState.vault?.keys || !appState.vault?.deviceId) return;
  const data = appState.vault;
  const enabled = data.prefs?.pushAlerts !== false;
  const previews = data.prefs?.previews || "Name Only";
  const ownPrefix = `p_${data.keys.fingerprint}`;
  const rawDev = String(data.deviceId || "dev").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 18) || "dev";
  const peerId = `notify_${data.keys.fingerprint}_${rawDev}`.slice(0, 64);
  const wsBase = getRelayWsBase();
  const watchers = [];
  for (const c of data.contacts || []) {
    if (!c || c.blocked || c.muted) continue;
    try {
      let session = net.sockets.get(c.channelHash)?.session || null;
      if (!session || !session.messageKeyRawB64) {
        session = await derivePairSession(data.keys.ecdhPrivJwk, c.ecdhPubJwk, data.keys.ecdhPubJwk);
      }
      if (session?.channelHash && session?.messageKeyRawB64) {
        watchers.push({
          contactId: c.id,
          contactName: c.name || "Hussh",
          channelHash: session.channelHash,
          aesKeyB64: session.messageKeyRawB64
        });
      }
    } catch {
      // Ignore invalid contact key
    }
  }
  await syncBackgroundWatchers({
    enabled,
    wsBase,
    ownPrefix,
    peerId,
    previews,
    watchers
  });
}

async function sendSeenAcksForContact(contactId) {
  if (!appState.vault || !contactId || appState.vault.prefs.readReceipts === false) return;
  const c = getContact(contactId);
  if (!c) return;
  const list = getMsgs(contactId);
  const ids = [];
  for (const m of list) {
    if (!m.me && !m.ackedSeen) {
      m.ackedSeen = true;
      ids.push(m.id);
    }
  }
  if (ids.length > 0) {
    await persistVault();
    net.sendEncrypted(c, { kind: "msg-ack", ids, status: "seen" }).catch(() => {});
    broadcastSyncOp({ op: "mark-seen", contactId: c.id, channelHash: c.channelHash });
  }
}

async function persistVault() {
  if (!appState.activeProfileId || !appState.vaultKey || !appState.vault) return;
  await saveProfileVault(appState.activeProfileId, appState.vaultKey, appState.vault);
}

function getContact(id = appState.selectedContactId) {
  return appState.vault?.contacts.find((c) => c.id === id) || null;
}

function getMsgs(contactId = appState.selectedContactId) {
  if (!appState.vault || !contactId) return [];
  if (!appState.vault.chatsByPeer[contactId]) appState.vault.chatsByPeer[contactId] = [];
  const list = appState.vault.chatsByPeer[contactId];
  const now = Date.now();
  if (list.some((m) => m.expiresAt && m.expiresAt <= now)) {
    appState.vault.chatsByPeer[contactId] = list.filter((m) => !m.expiresAt || m.expiresAt > now);
    persistVault().catch(() => {});
  }
  return appState.vault.chatsByPeer[contactId];
}

function applyMsgReaction(m, emoji, isMe, explicitAction = null) {
  if (!m) return "none";
  if (!Array.isArray(m.reactions)) m.reactions = [];
  const idx = m.reactions.findIndex((r) => Boolean(r.me) === Boolean(isMe));
  if (explicitAction === "remove") {
    if (idx >= 0) m.reactions.splice(idx, 1);
    return "remove";
  }
  if (explicitAction === "set") {
    if (idx >= 0) m.reactions[idx] = { emoji, me: Boolean(isMe) };
    else m.reactions.push({ emoji, me: Boolean(isMe) });
    return "set";
  }
  if (idx >= 0) {
    if (m.reactions[idx].emoji === emoji) {
      m.reactions.splice(idx, 1);
      return "remove";
    }
    m.reactions[idx] = { emoji, me: Boolean(isMe) };
    return "set";
  }
  m.reactions.push({ emoji, me: Boolean(isMe) });
  return "set";
}

function formatReactionGroups(reactions) {
  const counts = new Map();
  for (const r of reactions) {
    if (!r || !r.emoji) continue;
    counts.set(r.emoji, (counts.get(r.emoji) || 0) + 1);
  }
  return [...counts.entries()];
}

function renderMsgReactionsHtml(reactions) {
  const groups = formatReactionGroups(reactions);
  if (groups.length === 0) return "";
  return `<div class="msg-react-pill">${groups
    .map(([em, cnt]) => `<span class="msg-react-chip"><span>${esc(em)}</span>${cnt > 1 ? `<span class="msg-react-cnt">${cnt}</span>` : ""}</span>`)
    .join("")}</div>`;
}

async function copyTextToClipboard(text) {
  const str = String(text || "");
  if (!str) return false;
  try {
    if (typeof window.veilDesktop?.copyText === "function") {
      await window.veilDesktop.copyText(str);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = str;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, str.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    if (ok) return true;
  } catch {}
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(str);
      return true;
    }
  } catch {}
  return false;
}

function getChatDayKey(ts) {
  const d = ts ? new Date(Number(ts)) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatChatDateLabel(ts, nowMs = Date.now()) {
  if (!ts) return "Today";
  const d = new Date(Number(ts));
  if (Number.isNaN(d.getTime())) return "Today";
  const n = new Date(nowMs);
  const dStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const nStart = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  const diffDays = Math.round((nStart - dStart) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays === -1) return "Tomorrow";
  if (diffDays >= 2 && diffDays < 7) {
    return d.toLocaleDateString([], { weekday: "long" });
  }
  return d.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
}

function parseDayKeyToTs(dayKey) {
  const parts = String(dayKey || "").split("-").map(Number);
  if (parts.length !== 3 || parts.some((x) => !Number.isFinite(x))) return 0;
  return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0).getTime();
}

function renderDateDividerHtml(ts) {
  const key = getChatDayKey(ts || Date.now());
  return `<div class="chat-date-divider" data-day-key="${esc(key)}"><span class="chat-sys-pill chat-date-pill">${esc(formatChatDateLabel(ts || Date.now()))}</span></div>`;
}

function refreshChatDateDividersDom() {
  const nowMs = Date.now();
  document.querySelectorAll("#chat-stream .chat-date-divider[data-day-key]").forEach((div) => {
    const ts = parseDayKeyToTs(div.dataset.dayKey);
    const pill = div.querySelector(".chat-date-pill");
    if (pill && ts) pill.textContent = formatChatDateLabel(ts, nowMs);
  });
}

let midnightDateTimer = null;
let lastKnownCalendarDayKey = "";

function scheduleMidnightDateRollover() {
  clearTimeout(midnightDateTimer);
  lastKnownCalendarDayKey = getChatDayKey(Date.now());
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 150);
  const waitMs = Math.max(1000, Math.min(86400000, nextMidnight.getTime() - now.getTime()));
  midnightDateTimer = setTimeout(() => {
    refreshChatDateDividersDom();
    scheduleMidnightDateRollover();
  }, waitMs);
}

function highlightSearchTextHtml(rawText, query) {
  const str = String(rawText || "");
  const q = String(query || "").trim();
  if (!q) return esc(str);
  const lowerStr = str.toLowerCase();
  const lowerQ = q.toLowerCase();
  let out = "";
  let pos = 0;
  let idx = lowerStr.indexOf(lowerQ, pos);
  if (idx === -1) return esc(str);
  while (idx !== -1) {
    if (idx > pos) out += esc(str.slice(pos, idx));
    out += `<mark class="msg-search-mark">${esc(str.slice(idx, idx + q.length))}</mark>`;
    pos = idx + q.length;
    idx = lowerStr.indexOf(lowerQ, pos);
  }
  if (pos < str.length) out += esc(str.slice(pos));
  return out;
}

function getChatSearchMatches(msgs, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return [];
  return msgs
    .filter((m) => {
      if (m.deleted) return false;
      return Boolean(
        (m.text && m.text.toLowerCase().includes(q)) ||
        (m.doc?.name && m.doc.name.toLowerCase().includes(q)) ||
        (m.location?.label && m.location.label.toLowerCase().includes(q)) ||
        (m.replyTo?.preview && m.replyTo.preview.toLowerCase().includes(q))
      );
    })
    .map((m) => m.id);
}

function parseDisappearingMs(val) {
  const map = { "30s": 30000, "5m": 300000, "1h": 3600000, "24h": 86400000, "7d": 604800000, "90d": 7776000000 };
  return map[val] || 0;
}

function resetChatSubState() {
  stopLocalTypingSignal();
  appState.mobileSubView = null;
  appState.desktopInfoView = null;
  appState.contactInfoId = null;
  appState.chatHeaderMenuOpen = false;
  appState.chatSearchOpen = false;
  appState.chatSearchQuery = "";
  appState.chatSearchIdx = 0;
  appState.muteSheetOpen = false;
  appState.msgActionModalId = null;
  appState.msgActionMoreOpen = false;
  appState.msgSelectMode = false;
  appState.selectedMsgIds = [];
  appState.deleteSheetOpen = false;
  appState.themeResetMenuOpen = false;
  appState.bubblePickerOpen = false;
}

function msgPreview(m) {
  if (!m) return "";
  if (m.deleted) return "Deleted message";
  if (m.callInfo) {
    const lbl = m.callInfo.kind === "video" ? "Video call" : "Voice call";
    return `${lbl} · ${m.callInfo.durationText || (m.callInfo.status === "missed" ? "Missed" : "0:00")}`;
  }
  if (m.viewOnce) return m.video ? "View-once Video" : "View-once Photo";
  if (m.video) return m.video.asGif ? "GIF" : m.video.isVideoNote ? "Video Note" : "Video";
  if (m.photo) return "Photo";
  if (m.voice) return `Voice (${m.voice})`;
  if (m.doc) return m.doc.name;
  if (m.location) return m.location.label;
  if (m.contactCard) return m.contactCard.name;
  return m.text || "";
}

const CHAT_LOCK_IDLE_MS = 5 * 60 * 1000;
let chatLockIdleTimer = null;
let lastChatLockActivityBumpAt = 0;

function resetIdleTimer() {
  clearTimeout(appState.idleTimer);
  appState.idleTimer = null;
}

function clearChatLockIdleTimer() {
  clearTimeout(chatLockIdleTimer);
  chatLockIdleTimer = null;
}

function resetChatLockIdleTimer() {
  clearChatLockIdleTimer();
  if (!appState.vault) return;
  if (appState.screen === "us" && appState.usUnlocked) {
    chatLockIdleTimer = setTimeout(() => {
      lockOpenLockedChatsAndReturnHome("Us locked due to 5 min inactivity");
    }, CHAT_LOCK_IDLE_MS);
    return;
  }
  if (appState.screen !== "chat") return;
  const c = getContact(appState.selectedContactId);
  if (!c || !c.locked || !appState.lockedChatUnlockedIds[c.id]) return;
  chatLockIdleTimer = setTimeout(() => {
    lockOpenLockedChatsAndReturnHome("Chat locked due to 5 min inactivity");
  }, CHAT_LOCK_IDLE_MS);
}

function bumpChatLockActivity() {
  const now = Date.now();
  if (now - lastChatLockActivityBumpAt < 1000) return;
  lastChatLockActivityBumpAt = now;
  resetChatLockIdleTimer();
}

function lockOpenLockedChatsAndReturnHome(reason = "") {
  clearChatLockIdleTimer();
  if (!appState.vault) return false;
  const unlockedIds = Object.keys(appState.lockedChatUnlockedIds || {}).filter((k) => appState.lockedChatUnlockedIds[k]);
  const curContact = appState.selectedContactId ? getContact(appState.selectedContactId) : null;
  const viewingLockedChat = appState.screen === "chat" && Boolean(curContact?.locked);
  const infoLockedContact = appState.contactInfoId ? getContact(appState.contactInfoId) : null;
  const hasLockedCtx = unlockedIds.length > 0 || viewingLockedChat || Boolean(infoLockedContact?.locked);
  const viewingUs = Boolean(appState.usUnlocked || appState.screen === "us");
  if (!hasLockedCtx && !viewingUs) return false;

  appState.lockedChatUnlockedIds = {};
  appState.usUnlocked = false;
  appState.usSettingsOpen = false;
  appState.usShowForm = "";
  appState.msgActionModalId = null;
  appState.msgActionMoreOpen = false;
  appState.chatHeaderMenuOpen = false;
  appState.muteSheetOpen = false;
  appState.deleteSheetOpen = false;
  appState.attachOpen = false;
  appState.stickersOpen = false;
  appState.drawingOpen = false;
  appState.gallerySheetOpen = false;
  appState.msgSelectMode = false;
  appState.selectedMsgIds = [];
  appState.activeMsgId = null;
  appState.replyTo = null;
  appState.editingMsgId = null;
  appState.contactInfoId = null;
  appState.desktopInfoView = null;
  appState.mobileSubView = null;
  appState.starredFilterContactId = null;
  appState.chatSearchOpen = false;
  if (appState.lockScreen?.target === "chat" || appState.lockScreen?.target === "us") {
    appState.lockScreen = null;
  }
  stopCameraModalStream();
  appState.camUi.open = false;

  appState.selectedContactId = null;
  appState.screen = "home";
  appState.railTab = "home";
  render();
  if (reason) showToast(reason);
  return true;
}

async function getEcdsaFp(ecdsaPubJwk) {
  if (!ecdsaPubJwk) return "";
  const hex = await sha256Hex(canonicalPubKey(ecdsaPubJwk));
  return hex.slice(0, 8).toUpperCase();
}

const gamesCtrl = new GamesController({
  getPlayerInfo: () => {
    if (!appState.vault || !appState.myGameEcdsaFp) return null;
    return {
      fingerprint: appState.myGameEcdsaFp,
      displayName: appState.vault.profile?.displayName || "You",
      avatarUrl: appState.vault.profile?.avatarUrl || "",
      ecdsaPubJwk: appState.vault.keys?.ecdsaPubJwk || null
    };
  },
  signChallenge: async (roomHash, playerId, partnerId, nonce) => {
    const priv = appState.vault?.keys?.ecdsaPrivJwk;
    if (!priv) throw new Error("Missing signing key");
    return signString(priv, `hussh-game-auth-v1:${roomHash}:${playerId}:${partnerId}:${nonce}`);
  },
  sendInvitePing: (contactId, pingPayload) => {
    const c = getContact(contactId);
    if (!c) return;
    net.sendEncrypted(c, { kind: "game-signal", ...pingPayload }).catch(() => {});
  },
  saveApprovedMemory: async (noteText) => {
    if (!appState.vault || !noteText) return;
    const us = ensureUsSectionVault();
    const timeLabel = new Date().toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
    us.notes.unshift({ id: `un_${randomToken(6)}`, text: noteText, ts: Date.now(), timeLabel });
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
  },
  notifyToast: (msg) => showToast(msg),
  triggerHaptic: (kind) => triggerHaptic(kind),
  onRender: () => {
    if (appState.usUnlocked || appState.screen === "us") {
      renderSafe();
    } else if (appState.vault) {
      updateUsNavBadgesDom();
    }
  }
});

const LOVE_QUOTES = [
  "In every lifetime, my heart would still recognize yours first.",
  "Two souls, one quiet little universe built just for us.",
  "You are my favorite place to go when my mind searches for peace.",
  "Every love story is beautiful, but ours is my favorite.",
  "Right here with you is always my favorite place to be."
];

function getUsPartnerContact() {
  const us = ensureUsSectionVault();
  if (!us.partnerContactId || !appState.vault) return null;
  return getContact(us.partnerContactId) || null;
}

function hasUsUnseenBadge() {
  if (!appState.vault) return false;
  const us = appState.vault.usSection || {};
  return Boolean(us.hasUnseenActivity || us.pendingPartnerInvite || us.acceptedLoveNotice || gamesCtrl.pendingInvite);
}

function updateUsNavBadgesDom() {
  const show = hasUsUnseenBadge();
  document.querySelectorAll('[data-act="nav"][data-screen="us"]').forEach((btn) => {
    const slot = btn.querySelector('[data-nav-ico="us"] > span') || btn;
    let dot = slot.querySelector(".us-nav-dot");
    if (show && !dot) {
      dot = document.createElement("span");
      dot.className = btn.classList.contains("desktop-nav-item") ? "us-nav-dot desktop" : "us-nav-dot";
      slot.appendChild(dot);
    } else if (!show && dot) {
      dot.remove();
    }
  });
}

let flyingHeartsTimer = null;
function triggerUsFlyingHearts() {
  clearTimeout(flyingHeartsTimer);
  const existing = document.getElementById("us-hearts-portal");
  if (existing) existing.remove();
  const portal = document.createElement("div");
  portal.id = "us-hearts-portal";
  portal.className = "us-hearts-overlay";
  portal.setAttribute("aria-hidden", "true");
  const glyphs = ["❤️", "💖", "💕", "💘", "💗", "❤️"];
  let html = "";
  for (let i = 0; i < 34; i += 1) {
    const left = Math.round(4 + Math.random() * 92);
    const delay = (Math.random() * 1.4).toFixed(2);
    const dur = (2.1 + Math.random() * 1.3).toFixed(2);
    const size = Math.round(18 + Math.random() * 18);
    const drift = Math.round(-26 + Math.random() * 52);
    const glyph = glyphs[i % glyphs.length];
    html += `<span class="us-heart-particle" style="left:${left}%;font-size:${size}px;animation-delay:${delay}s;animation-duration:${dur}s;--drift:${drift}px;">${glyph}</span>`;
  }
  portal.innerHTML = html;
  document.body.appendChild(portal);
  flyingHeartsTimer = setTimeout(() => {
    portal.remove();
    flyingHeartsTimer = null;
  }, 3600);
}

async function sendUsPartnerSignal(c, payload) {
  if (!c || !appState.vault) return;
  const full = {
    kind: "us-signal",
    senderDeviceId: appState.vault.deviceId,
    senderFingerprint: appState.vault.keys.fingerprint,
    ts: Date.now(),
    ...payload
  };
  try {
    await net.sendEncrypted(c, full);
  } catch {
    await queuePendingOp(c.id, full);
  }
}

function mergeUsItemsById(localArr, incomingArr, delSet) {
  const byId = new Map();
  for (const item of Array.isArray(localArr) ? localArr : []) {
    if (item && item.id && !delSet.has(item.id)) byId.set(item.id, item);
  }
  for (const item of Array.isArray(incomingArr) ? incomingArr : []) {
    if (item && item.id && !delSet.has(item.id) && !byId.has(item.id)) byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort((a, b) => (b.ts || 0) - (a.ts || 0));
}

async function handleIncomingUsPartnerSignal(contactId, ev) {
  if (!appState.vault || !ev) return;
  if (ev.senderDeviceId && ev.senderDeviceId === appState.vault.deviceId) return;
  const c = getContact(contactId);
  if (!c || c.blocked) return;
  const us = ensureUsSectionVault();
  const viewingUs = appState.screen === "us" && appState.usUnlocked && !appState.lockScreen;
  const delSet = new Set(us.deletedIds || []);

  if (ev.action === "partner-invite") {
    us.pendingPartnerInvite = {
      contactId: c.id,
      fromName: c.name || ev.fromName || "Partner",
      fromUsername: c.username || ev.fromUsername || "",
      quote: ev.quote || LOVE_QUOTES[0],
      ts: ev.ts || Date.now()
    };
    if (!viewingUs) us.hasUnseenActivity = true;
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    if (viewingUs) renderSafe();
    else {
      updateUsNavBadgesDom();
      showToast(`❤️ ${c.name} invited you to Us`);
    }
    return;
  }

  if (ev.action === "partner-accept") {
    us.partnerContactId = c.id;
    us.partnerName = c.name || ev.name || us.partnerName;
    us.sentPartnerInviteContactId = "";
    if (!us.togetherSince && ev.togetherSince) us.togetherSince = String(ev.togetherSince);
    if (ev.snapshot) {
      us.notes = mergeUsItemsById(us.notes, ev.snapshot.notes, delSet);
      us.memories = mergeUsItemsById(us.memories, ev.snapshot.memories, delSet);
      us.dates = mergeUsItemsById(us.dates, ev.snapshot.dates, delSet);
    }
    us.acceptedLoveNotice = {
      contactId: c.id,
      fromName: c.name || ev.name || "Your partner",
      fromUsername: c.username || ev.username || "",
      quote: ev.quote || LOVE_QUOTES[1],
      ts: Date.now()
    };
    if (!viewingUs) us.hasUnseenActivity = true;
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    if (viewingUs) {
      renderSafe();
      triggerUsFlyingHearts();
    } else {
      updateUsNavBadgesDom();
      showToast(`❤️ ${c.name} accepted your Us invite!`);
    }
    return;
  }

  if (ev.action === "item-upsert" && ev.kindKey && ev.item?.id) {
    if (delSet.has(ev.item.id)) return;
    if (ev.kindKey === "note") {
      us.notes = mergeUsItemsById(us.notes, [ev.item], delSet);
    } else if (ev.kindKey === "memory") {
      us.memories = mergeUsItemsById(us.memories, [ev.item], delSet);
    } else if (ev.kindKey === "date") {
      us.dates = mergeUsItemsById(us.dates, [ev.item], delSet);
    }
    if (!viewingUs) us.hasUnseenActivity = true;
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    if (viewingUs) renderSafe();
    else updateUsNavBadgesDom();
    return;
  }

  if (ev.action === "item-delete" && ev.id) {
    delSet.add(ev.id);
    us.deletedIds = Array.from(delSet).slice(-250);
    us.notes = us.notes.filter((x) => x.id !== ev.id);
    us.memories = us.memories.filter((x) => x.id !== ev.id);
    us.dates = us.dates.filter((x) => x.id !== ev.id);
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    if (viewingUs) renderSafe();
    return;
  }

  if (ev.action === "meta-update") {
    if (typeof ev.togetherSince === "string") us.togetherSince = ev.togetherSince;
    if (!viewingUs) us.hasUnseenActivity = true;
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    if (viewingUs) renderSafe();
    else updateUsNavBadgesDom();
  }
}

async function syncGamesPartnerContext(preferredContact = null) {
  if (!appState.vault) return;
  if (!appState.myGameEcdsaFp && appState.vault.keys?.ecdsaPubJwk) {
    appState.myGameEcdsaFp = await getEcdsaFp(appState.vault.keys.ecdsaPubJwk);
  }
  const target =
    preferredContact ||
    (gamesCtrl.partnerRef?.contactId ? getContact(gamesCtrl.partnerRef.contactId) : null) ||
    (appState.vault.contacts || []).find((c) => !c.blocked && c.ecdsaPubJwk);
  if (!target || !target.ecdsaPubJwk) return;
  const pFp = await getEcdsaFp(target.ecdsaPubJwk);
  gamesCtrl.setPartner({
    contactId: target.id,
    channelHash: target.channelHash,
    partnerFingerprint: pFp,
    partnerName: target.name,
    partnerAvatar: target.avatarUrl || ""
  });
}

function lockVaultNow(manual = false) {
  clearChatLockIdleTimer();
  stopRingtone();
  net.disconnectAll();
  gamesCtrl.resetOnVaultLock();
  appState.myGameEcdsaFp = "";
  appState.pendingAcceptGameInvite = false;
  stopCameraModalStream();
  stopQrScanner();
  appState.lockedChatUnlockedIds = {};
  appState.usUnlocked = false;
  appState.usSettingsOpen = false;
  appState.usShowForm = "";
  if (manual) {
    appState.sessionVaults = {};
    appState.returnProfileId = null;
  }
  appState.bgScreenLocked = false;
  appState.accountSwitcherOpen = false;
  appState.activeProfileId = null;
  appState.vaultKey = null;
  appState.vault = null;
  appState.selectedContactId = null;
  appState.callOverlay = null;
  appState.photoPreviewSrc = "";
  appState.mediaLightbox = null;
  if (typeof resetLbZoom === "function") resetLbZoom(false);
  appState.selectingMsgTextId = null;
  appState.mediaTileMenu = null;
  appState.pendingScrollToMsgId = null;
  appState.usFlyingHearts = false;
  appState.chatContextMenu = null;
  appState.contactInfoId = null;
  appState.desktopInfoView = null;
  appState.sidebarFooterMenuOpen = false;
  appState.editSidebarOpen = false;
  appState.settingsPopupOpen = false;
  appState.settingsSearch = "";
  appState.passcodeModal = null;
  appState.linkSetup = null;
  appState.syncOnlinePeers = [];
  appState.photoPreviewViewOnceId = null;
  appState.videoPreviewData = null;
  appState.mediaEditor = null;
  appState.camUi.open = false;
  appState.autoBioPromptedProfileId = null;
  appState.skipAutoBioPrompt = Boolean(manual);
  appState.authMode = "unlock";
  render();
}

function cloneMsgForSync(m, overrideSrc = "") {
  if (!m || typeof m !== "object") return m;
  const out = { ...m };
  delete out.localMediaRef;
  if (m.video) {
    out.video = { ...m.video };
    if (overrideSrc && !out.video.src) out.video.src = overrideSrc;
  } else if (overrideSrc && !out.photo) {
    out.photo = overrideSrc;
  }
  if (m.doc) out.doc = { ...m.doc };
  if (Array.isArray(m.reactions)) out.reactions = m.reactions.map((r) => ({ ...r }));
  return out;
}

function stripContactForSync(c) {
  if (!c) return null;
  return {
    id: c.id,
    name: c.name,
    username: c.username,
    statusNote: c.statusNote || "",
    avatarUrl: c.avatarUrl || "",
    ecdhPubJwk: c.ecdhPubJwk,
    ecdsaPubJwk: c.ecdsaPubJwk,
    channelHash: c.channelHash,
    safetyNumber: c.safetyNumber,
    verified: Boolean(c.verified),
    pinned: Boolean(c.pinned),
    archived: Boolean(c.archived),
    muted: Boolean(c.muted),
    mutedUntil: Number(c.mutedUntil || 0),
    blocked: Boolean(c.blocked),
    favorite: Boolean(c.favorite),
    locked: Boolean(c.locked),
    lockPassHash: c.lockPassHash || undefined,
    lockPassLen: c.lockPassLen || undefined,
    lockPassIsNum: c.lockPassIsNum,
    disappearing: c.disappearing || "Off",
    chatTheme: c.chatTheme ? { ...c.chatTheme } : undefined,
    localCustomWallpaper: c.localCustomWallpaper || undefined,
    addedAt: c.addedAt || Date.now()
  };
}

async function broadcastSyncOp(opPayload) {
  if (!appState.vault) return;
  if (net.syncEntry?.ws?.readyState !== WebSocket.OPEN) {
    await net.connectDeviceSync(appState.vault).catch(() => {});
  }
  const mySyncId = `sync_${appState.vault.deviceId}`;
  const targetSyncIds = new Set();
  for (const dev of appState.vault.linkedDevices || []) {
    if (dev && dev.id && dev.id !== appState.vault.deviceId) {
      targetSyncIds.add(`sync_${dev.id}`);
    }
  }
  for (const onlinePeer of appState.syncOnlinePeers || []) {
    if (typeof onlinePeer === "string" && onlinePeer.startsWith("sync_") && onlinePeer !== mySyncId) {
      targetSyncIds.add(onlinePeer);
    }
  }
  for (const toPeerId of targetSyncIds) {
    net.sendSyncEvent({ kind: "sync-op", ...opPayload }, { toPeerId, queue: true }).catch(() => {});
  }
}

async function sendSyncSnapshotToPeer(targetSyncPeerId) {
  if (!appState.vault || !targetSyncPeerId) return;
  const v = appState.vault;
  const contacts = (v.contacts || []).map(stripContactForSync).filter(Boolean);
  await net
    .sendSyncEvent(
      {
        kind: "sync-contacts",
        profile: v.profile,
        contacts,
        linkedDevices: v.linkedDevices || [],
        callLogs: (v.callLogs || []).slice(0, 60),
        deletedCallLogIds: (v.deletedCallLogIds || []).slice(-200),
        usSection: v.usSection ? sanitizeUsForSync(v.usSection) : null
      },
      { toPeerId: targetSyncPeerId, queue: false }
    )
    .catch(() => {});

  for (const c of v.contacts || []) {
    const msgs = getMsgs(c.id);
    if (msgs.length === 0) continue;
    let batch = [];
    let batchBytes = 0;
    for (const m of msgs) {
      let liveSrc = "";
      if (m.localMediaRef && !m.photo && !m.video?.src && !appState.missingMediaByMsgId?.[m.id]) {
        liveSrc = await loadMessageMediaSrc(m).catch(() => "");
      }
      const outboundMsg = cloneMsgForSync(m, liveSrc);
      const mSize = JSON.stringify(outboundMsg).length;
      if (batch.length >= 12 || (batch.length > 0 && batchBytes + mSize > 120000)) {
        await net
          .sendSyncEvent(
            { kind: "sync-msgs", channelHash: c.channelHash, contactId: c.id, msgs: batch },
            { toPeerId: targetSyncPeerId, queue: false }
          )
          .catch(() => {});
        batch = [];
        batchBytes = 0;
      }
      if (mSize < 8000000) {
        batch.push(outboundMsg);
        batchBytes += mSize;
      }
    }
    if (batch.length > 0) {
      await net
        .sendSyncEvent(
          { kind: "sync-msgs", channelHash: c.channelHash, contactId: c.id, msgs: batch },
          { toPeerId: targetSyncPeerId, queue: false }
        )
        .catch(() => {});
    }
  }
}

function findContactBySyncRef(contactId, channelHash) {
  if (!appState.vault) return null;
  return (
    appState.vault.contacts.find((c) => (channelHash && c.channelHash === channelHash) || c.id === contactId) || null
  );
}

async function handleDeviceSyncEvent(ev, fromPeer) {
  if (!ev || !appState.vault) return;
  if (ev.kind === "sync-hello") {
    const devId = ev.deviceId;
    if (devId && devId !== appState.vault.deviceId) {
      if (!Array.isArray(appState.vault.linkedDevices)) appState.vault.linkedDevices = [];
      const existingDev = appState.vault.linkedDevices.find((d) => d.id === devId);
      if (existingDev) {
        existingDev.lastSeenAt = Date.now();
        existingDev.name = ev.deviceName || existingDev.name;
        existingDev.platform = ev.platform || existingDev.platform;
      } else {
        appState.vault.linkedDevices.push({
          id: devId,
          name: ev.deviceName || "Linked Device",
          platform: ev.platform || "web",
          role: "linked",
          linkedAt: Date.now(),
          lastSeenAt: Date.now()
        });
      }
      await persistVault();
      if (fromPeer) {
        await sendSyncSnapshotToPeer(fromPeer);
      }
    }
    return;
  }

  if (ev.kind === "sync-contacts") {
    let changed = false;
    if (ev.profile) {
      appState.vault.profile = { ...appState.vault.profile, ...ev.profile };
      changed = true;
    }
    if (ev.usSection && typeof ev.usSection === "object") {
      appState.vault.usSection = { ...ensureUsSectionVault(), ...ev.usSection };
      changed = true;
    }
    if (Array.isArray(ev.linkedDevices)) {
      const merged = new Map((appState.vault.linkedDevices || []).map((d) => [d.id, d]));
      for (const d of ev.linkedDevices) {
        if (d && d.id && d.id !== appState.vault.deviceId) {
          merged.set(d.id, { ...(merged.get(d.id) || {}), ...d });
        }
      }
      appState.vault.linkedDevices = Array.from(merged.values());
      changed = true;
    }
    if (Array.isArray(ev.contacts)) {
      for (const sc of ev.contacts) {
        const localC = findContactBySyncRef(sc.id, sc.channelHash);
        if (!localC) {
          appState.vault.contacts.push(sc);
          if (!appState.vault.chatsByPeer[sc.id]) appState.vault.chatsByPeer[sc.id] = [];
          net.connectContact(sc, appState.vault.keys, appState.vault.deviceId);
          changed = true;
        } else {
          Object.assign(localC, {
            name: sc.name,
            username: sc.username,
            statusNote: sc.statusNote,
            verified: Boolean(localC.verified || sc.verified),
            pinned: Boolean(sc.pinned),
            archived: Boolean(sc.archived),
            muted: Boolean(sc.muted),
            mutedUntil: Number(sc.mutedUntil || 0),
            blocked: Boolean(sc.blocked),
            favorite: Boolean(sc.favorite),
            locked: Boolean(sc.locked),
            lockPassHash: sc.lockPassHash,
            lockPassLen: sc.lockPassLen,
            lockPassIsNum: sc.lockPassIsNum,
            disappearing: sc.disappearing || "Off"
          });
          if (sc.chatTheme) localC.chatTheme = { ...sc.chatTheme };
          else delete localC.chatTheme;
          changed = true;
        }
      }
    }
    if (Array.isArray(ev.deletedCallLogIds) && ev.deletedCallLogIds.length > 0) {
      if (!Array.isArray(appState.vault.deletedCallLogIds)) appState.vault.deletedCallLogIds = [];
      const delSet = new Set(appState.vault.deletedCallLogIds);
      for (const did of ev.deletedCallLogIds) {
        if (did && !delSet.has(did)) {
          delSet.add(did);
          appState.vault.deletedCallLogIds.push(did);
        }
      }
      appState.vault.deletedCallLogIds = appState.vault.deletedCallLogIds.slice(-250);
      const beforeLen = (appState.vault.callLogs || []).length;
      appState.vault.callLogs = (appState.vault.callLogs || []).filter((l) => !delSet.has(l.id));
      if (appState.vault.callLogs.length !== beforeLen) changed = true;
    }
    if (Array.isArray(ev.callLogs) && ev.callLogs.length > 0) {
      const delSet = new Set(appState.vault.deletedCallLogIds || []);
      const seenIds = new Set((appState.vault.callLogs || []).map((x) => x.id));
      for (const log of ev.callLogs) {
        if (log && log.id && !delSet.has(log.id) && !seenIds.has(log.id)) {
          appState.vault.callLogs.push(log);
          seenIds.add(log.id);
          changed = true;
        }
      }
      appState.vault.callLogs.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    }
    if (changed) {
      await persistVault();
      renderSafe();
    }
    return;
  }

  if (ev.kind === "sync-msgs" && Array.isArray(ev.msgs)) {
    const c = findContactBySyncRef(ev.contactId, ev.channelHash);
    if (!c) return;
    const list = getMsgs(c.id);
    const byId = new Map(list.map((m) => [m.id, m]));
    let added = false;
    const newlyHydratedMsgs = [];
    for (const rawM of ev.msgs) {
      if (!rawM || !rawM.id) continue;
      const m = cloneMsgForSync(rawM);
      const existing = byId.get(m.id);
      if (!existing) {
        list.push(m);
        byId.set(m.id, m);
        added = true;
      } else {
        let updatedRow = false;
        if (!existing.photo && m.photo) {
          existing.photo = m.photo;
          updatedRow = true;
        }
        if (m.video?.src && (!existing.video || !existing.video.src)) {
          existing.video = { ...(existing.video || {}), ...m.video };
          updatedRow = true;
        } else if (!existing.video && m.video) {
          existing.video = m.video;
          updatedRow = true;
        } else if (existing.video && m.video?.poster && !existing.video.poster) {
          existing.video.poster = m.video.poster;
          updatedRow = true;
        }
        if (!existing.audioUrl && m.audioUrl) {
          existing.audioUrl = m.audioUrl;
          updatedRow = true;
        }
        if (updatedRow) {
          added = true;
          newlyHydratedMsgs.push(existing);
        }
      }
    }
    if (added) {
      list.sort((a, b) => (a.ts || 0) - (b.ts || 0));
      await persistVault();
      for (const m of newlyHydratedMsgs) {
        if (!m.viewOnce && !m.deleted && (m.photo || m.video?.src)) {
          saveMessageMediaToDevice(m).then(async (didSave) => {
            if (didSave) {
              await persistVault();
              if (appState.selectedContactId === c.id && appState.screen === "chat") {
                updateMessageRowDom(m);
              }
            }
          });
        }
      }
      for (const m of list) {
        if (!m.localMediaRef && !m.viewOnce && !m.deleted && (m.photo || m.video?.src)) {
          saveMessageMediaToDevice(m).then(async (didSave) => {
            if (didSave) {
              await persistVault();
              if (appState.selectedContactId === c.id && appState.screen === "chat") {
                updateMessageRowDom(m);
              }
            }
          });
        }
      }
      if (appState.selectedContactId === c.id && appState.screen === "chat") {
        renderSafe();
      } else {
        updatePeerListItemDom();
      }
    }
    return;
  }

  if (ev.kind === "sync-op") {
    if (ev.op === "unlink-self" && ev.targetDeviceId === appState.vault.deviceId) {
      const id = appState.activeProfileId;
      lockVaultNow();
      if (id) await deleteProfile(id);
      appState.profiles = await listProfiles();
      appState.authMode = appState.profiles.length > 0 ? "unlock" : "welcome";
      render();
      showToast("This device was unlinked from the primary account");
      return;
    }

    if (ev.op === "devices-update" && Array.isArray(ev.linkedDevices)) {
      appState.vault.linkedDevices = ev.linkedDevices.filter((d) => d && d.id !== appState.vault.deviceId);
      await persistVault();
      if (appState.settingsPopupOpen || appState.screen === "settings") renderOverlaysOnly();
      return;
    }

    if (ev.op === "call-handled") {
      if (appState.callOverlay && appState.callOverlay.incoming) {
        if (!ev.callId || !appState.callOverlay.callId || appState.callOverlay.callId === ev.callId) {
          stopRingtone();
          net.dismissIncomingCall(false);
          if (appState.callOverlay.contactId) {
            cancelSystemNotification(`call_${appState.callOverlay.contactId}`);
          }
          appState.callOverlay = null;
          appState.localStream = null;
          appState.remoteStream = null;
          renderCallLayer();
        }
      }
      return;
    }

    if (ev.op === "profile-update" && ev.profile) {
      appState.vault.profile = { ...appState.vault.profile, ...ev.profile };
      await persistVault();
      renderSafe();
      return;
    }

    if (ev.op === "wallpaper-update" && appState.vault?.prefs) {
      if (typeof ev.chatWallpaper === "string") appState.vault.prefs.chatWallpaper = ev.chatWallpaper;
      if (typeof ev.customWallpaper === "string") appState.vault.prefs.customWallpaper = ev.customWallpaper;
      await persistVault();
      renderSafe();
      return;
    }

    if (ev.op === "local-custom-wallpaper") {
      const c = findContactBySyncRef(ev.contactId, ev.channelHash);
      if (c) {
        if (ev.dataUrl) c.localCustomWallpaper = ev.dataUrl;
        else delete c.localCustomWallpaper;
        await persistVault();
        if (appState.selectedContactId === c.id && appState.screen === "chat") renderSafe();
      }
      return;
    }

    if (ev.op === "contact-upsert" && ev.contact) {
      let c = findContactBySyncRef(ev.contact.id, ev.contact.channelHash);
      if (!c) {
        c = stripContactForSync(ev.contact);
        appState.vault.contacts.unshift(c);
        if (!appState.vault.chatsByPeer[c.id]) appState.vault.chatsByPeer[c.id] = [];
        net.connectContact(c, appState.vault.keys, appState.vault.deviceId);
      } else {
        const localId = c.id;
        Object.assign(c, ev.contact);
        c.id = localId;
        if (ev.contact.chatTheme) c.chatTheme = { ...ev.contact.chatTheme };
        else delete c.chatTheme;
        if (c.archived && appState.selectedContactId === c.id && appState.chatFilter === "all") {
          appState.screen = "home";
          appState.selectedContactId = null;
        }
      }
      await persistVault();
      syncNativeBgWatchers().catch(() => {});
      renderSafe();
      return;
    }

    if (ev.op === "call-log-upsert" && ev.log?.id) {
      const delSet = new Set(appState.vault.deletedCallLogIds || []);
      if (delSet.has(ev.log.id)) return;
      if (!Array.isArray(appState.vault.callLogs)) appState.vault.callLogs = [];
      if (!appState.vault.callLogs.some((l) => l.id === ev.log.id)) {
        const matchedC = findContactBySyncRef(ev.log.contactId, ev.channelHash);
        const syncedLog = {
          ...ev.log,
          contactId: matchedC ? matchedC.id : ev.log.contactId,
          dateLabel: ev.log.dateLabel || formatCallDateLabel(ev.log.ts || Date.now())
        };
        appState.vault.callLogs.unshift(syncedLog);
        appState.vault.callLogs.sort((a, b) => (b.ts || 0) - (a.ts || 0));
        await persistVault();
        render();
      }
      return;
    }

    if (ev.op === "call-log-delete" && ev.id) {
      if (!Array.isArray(appState.vault.deletedCallLogIds)) appState.vault.deletedCallLogIds = [];
      if (!appState.vault.deletedCallLogIds.includes(ev.id)) {
        appState.vault.deletedCallLogIds.push(ev.id);
        appState.vault.deletedCallLogIds = appState.vault.deletedCallLogIds.slice(-250);
      }
      appState.vault.callLogs = getNormalizedCallLogs().filter((l) => l.id !== ev.id);
      await persistVault();
      render();
      return;
    }

    if (ev.op === "call-logs-clear") {
      if (!Array.isArray(appState.vault.deletedCallLogIds)) appState.vault.deletedCallLogIds = [];
      const set = new Set(appState.vault.deletedCallLogIds);
      for (const id of ev.ids || []) if (id) set.add(id);
      for (const l of getNormalizedCallLogs()) if (l.id) set.add(l.id);
      appState.vault.deletedCallLogIds = Array.from(set).slice(-250);
      appState.vault.callLogs = [];
      await persistVault();
      render();
      return;
    }

    if (ev.op === "chat-unread-set") {
      const c = findContactBySyncRef(ev.contactId, ev.channelHash);
      if (c) {
        appState.unreadByContact[c.id] = Math.max(0, Number(ev.unread || 0));
        syncAppBadge();
        render();
      }
      return;
    }

    if (ev.op === "chats-mark-all-read") {
      for (const ref of ev.contactRefs || []) {
        const c = findContactBySyncRef(ref?.id, ref?.channelHash);
        if (c) appState.unreadByContact[c.id] = 0;
      }
      syncAppBadge();
      render();
      return;
    }

    if (ev.op === "contact-theme") {
      const c = findContactBySyncRef(ev.contactId, ev.channelHash);
      if (c) {
        if (ev.chatTheme) c.chatTheme = { ...ev.chatTheme };
        else delete c.chatTheme;
        await persistVault();
        render();
      }
      return;
    }

    if (ev.op === "contact-clear") {
      const c = findContactBySyncRef(ev.contactId, ev.channelHash);
      if (c) {
        appState.vault.chatsByPeer[c.id] = [];
        appState.unreadByContact[c.id] = 0;
        await persistVault();
        render();
      }
      return;
    }

    if (ev.op === "contact-delete") {
      const c = findContactBySyncRef(ev.contactId, ev.channelHash);
      if (c) {
        net.disconnectContact(c);
        appState.vault.contacts = appState.vault.contacts.filter((x) => x.id !== c.id);
        delete appState.vault.chatsByPeer[c.id];
        delete appState.unreadByContact[c.id];
        if (appState.selectedContactId === c.id) {
          appState.selectedContactId = null;
          appState.screen = "home";
        }
        await persistVault();
        syncNativeBgWatchers().catch(() => {});
        render();
      }
      return;
    }

    if (ev.op === "mark-seen") {
      const c = findContactBySyncRef(ev.contactId, ev.channelHash);
      if (c) {
        appState.unreadByContact[c.id] = 0;
        syncAppBadge();
        updatePeerListItemDom();
      }
      return;
    }

    if (ev.op === "msg-upsert" && ev.msg) {
      const incomingMsg = cloneMsgForSync(ev.msg);
      let c = findContactBySyncRef(ev.contactId, ev.channelHash || ev.contactSnapshot?.channelHash);
      if (!c && ev.contactSnapshot) {
        c = stripContactForSync(ev.contactSnapshot);
        appState.vault.contacts.unshift(c);
        appState.vault.chatsByPeer[c.id] = [];
        net.connectContact(c, appState.vault.keys, appState.vault.deviceId);
      }
      if (!c) return;
      const list = getMsgs(c.id);
      const existing = list.find((m) => m.id === incomingMsg.id);
      if (!existing) {
        list.push(incomingMsg);
        list.sort((a, b) => (a.ts || 0) - (b.ts || 0));
        await persistVault();
        if (!incomingMsg.viewOnce && (incomingMsg.photo || incomingMsg.video?.src)) {
          saveMessageMediaToDevice(incomingMsg).then(async (didSave) => {
            if (didSave) {
              await persistVault();
              if (appState.selectedContactId === c.id && appState.screen === "chat") {
                updateMessageRowDom(incomingMsg);
              }
            }
          });
        }
        if (appState.selectedContactId === c.id && appState.screen === "chat") {
          appendMessageToChatDom(incomingMsg);
        }
        updatePeerListItemDom();
      } else {
        let updated = false;
        if (!existing.photo && incomingMsg.photo) {
          existing.photo = incomingMsg.photo;
          updated = true;
        }
        if (incomingMsg.video?.src && (!existing.video || !existing.video.src)) {
          existing.video = { ...(existing.video || {}), ...incomingMsg.video };
          updated = true;
        } else if (!existing.video && incomingMsg.video) {
          existing.video = incomingMsg.video;
          updated = true;
        } else if (existing.video && incomingMsg.video?.poster && !existing.video.poster) {
          existing.video.poster = incomingMsg.video.poster;
          updated = true;
        }
        if (!existing.audioUrl && incomingMsg.audioUrl) {
          existing.audioUrl = incomingMsg.audioUrl;
          updated = true;
        }
        if (updated) {
          await persistVault();
          saveMessageMediaToDevice(existing).then(async (didSave) => {
            if (didSave) await persistVault();
            updateMessageRowDom(existing);
          });
          updateMessageRowDom(existing);
          updatePeerListItemDom();
        }
      }
      return;
    }

    if (ev.op === "msg-edit") {
      const c = findContactBySyncRef(ev.contactId, ev.channelHash);
      const m = c ? getMsgs(c.id).find((x) => x.id === ev.id) : null;
      if (m && !m.deleted) {
        m.text = ev.text;
        m.edited = true;
        await persistVault();
        updateMessageRowDom(m);
        updatePeerListItemDom();
      }
      return;
    }

    if (ev.op === "msg-delete") {
      const c = findContactBySyncRef(ev.contactId, ev.channelHash);
      const m = c ? getMsgs(c.id).find((x) => x.id === ev.id) : null;
      if (m) {
        m.deleted = true;
        m.text = ev.text || "This message was deleted";
        delete m.photo;
        delete m.video;
        delete m.viewOnce;
        delete m.voice;
        delete m.doc;
        delete m.location;
        delete m.contactCard;
        delete m.replyTo;
        await persistVault();
        updateMessageRowDom(m);
        updatePeerListItemDom();
      }
      return;
    }

    if (ev.op === "msg-star") {
      const c = findContactBySyncRef(ev.contactId, ev.channelHash);
      const m = c ? getMsgs(c.id).find((x) => x.id === ev.id) : null;
      if (m && !m.deleted) {
        m.starred = Boolean(ev.starred);
        await persistVault();
        updateMessageRowDom(m);
      }
      return;
    }

    if (ev.op === "msg-react") {
      const c = findContactBySyncRef(ev.contactId, ev.channelHash);
      const m = c ? getMsgs(c.id).find((x) => x.id === ev.id) : null;
      if (m && !m.deleted) {
        applyMsgReaction(m, ev.emoji, Boolean(ev.me), ev.action || null);
        await persistVault();
        updateMessageRowDom(m);
      }
      return;
    }

    if (ev.op === "us-sync" && ev.usSection && typeof ev.usSection === "object") {
      appState.vault.usSection = { ...ensureUsSectionVault(), ...ev.usSection };
      await persistVault();
      if (appState.screen === "us" && appState.usUnlocked) {
        renderSafe();
      } else {
        updateUsNavBadgesDom();
      }
      return;
    }
  }
}

async function buildDeviceLinkBundle(targetDevice) {
  const v = appState.vault;
  if (!v) throw new Error("Unlock vault first.");
  if (!Array.isArray(v.linkedDevices)) v.linkedDevices = [];

  const existing = v.linkedDevices.find((d) => d.id === targetDevice.id);
  const rec = {
    id: targetDevice.id,
    name: targetDevice.name || "Linked Device",
    platform: targetDevice.platform || "web",
    role: "linked",
    linkedAt: Date.now(),
    lastSeenAt: Date.now()
  };
  if (existing) Object.assign(existing, rec);
  else v.linkedDevices.push(rec);

  const selfEntry = {
    id: v.deviceId,
    name: v.deviceName || getFriendlyDeviceLabel(),
    platform: v.devicePlatform || getPlatformChannel(),
    role: v.deviceRole || "primary",
    linkedAt: Date.now(),
    lastSeenAt: Date.now()
  };
  const allOtherDevices = [selfEntry, ...v.linkedDevices.filter((d) => d.id !== targetDevice.id)];

  // Keep single-frame link payload well under 3.5 MB; chunked sync fills any remaining heavy media
  const compactChats = {};
  let approxBytes = 0;
  for (const [cid, list] of Object.entries(v.chatsByPeer || {})) {
    const out = [];
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const m = list[i];
      const sz = JSON.stringify(m).length;
      if (approxBytes + sz < 2200000) {
        out.unshift(m);
        approxBytes += sz;
      } else {
        const light = { ...m };
        if (light.photo && light.photo.length > 40000) delete light.photo;
        if (light.video) delete light.video;
        if (light.audioUrl) delete light.audioUrl;
        out.unshift(light);
      }
    }
    compactChats[cid] = out;
  }

  return {
    version: 1,
    syncSecret: v.syncSecret,
    linkedDevices: allOtherDevices,
    profile: { ...v.profile },
    keys: v.keys,
    contacts: (v.contacts || []).map(stripContactForSync),
    chatsByPeer: compactChats,
    callLogs: (v.callLogs || []).slice(0, 60),
    prefs: { ...v.prefs }
  };
}

async function linkDeviceFromPrimary(linkToken) {
  if (!appState.vault) return;
  showToast("Linking device securely...");
  try {
    const linked = await net.pairLinkedDeviceAsPrimary(linkToken, appState.vault.deviceId, buildDeviceLinkBundle);
    await persistVault();
    broadcastSyncOp({ op: "devices-update", linkedDevices: appState.vault.linkedDevices });
    showToast(`Linked ${linked.name} (${linked.platform})!`);
    render();
  } catch (err) {
    showToast(err?.message || "Could not link device");
  }
}

function getAccountCardMeta(p) {
  if (!p) return null;
  const cached = appState.sessionVaults?.[p.id]?.data?.profile;
  if (cached) return { displayName: cached.displayName, username: cached.username, avatarUrl: cached.avatarUrl || "" };
  try {
    const map = JSON.parse(localStorage.getItem("veil_acct_meta_v1") || "{}");
    return map[p.id] || null;
  } catch {
    return null;
  }
}

function saveAccountCardMeta(id, profile) {
  if (!id || !profile) return;
  try {
    const map = JSON.parse(localStorage.getItem("veil_acct_meta_v1") || "{}");
    map[id] = {
      displayName: profile.displayName || "Hussh User",
      username: profile.username || "@hussh",
      avatarUrl: profile.avatarUrl || ""
    };
    localStorage.setItem("veil_acct_meta_v1", JSON.stringify(map));
  } catch {}
}

async function switchToAccount(targetId) {
  if (!targetId) return;
  appState.accountSwitcherOpen = false;
  if (targetId === appState.activeProfileId && appState.vault) {
    appState.screen = "home";
    appState.railTab = "home";
    render();
    return;
  }
  if (appState.activeProfileId && appState.vault && appState.vaultKey) {
    appState.sessionVaults[appState.activeProfileId] = {
      id: appState.activeProfileId,
      vaultKey: appState.vaultKey,
      data: appState.vault
    };
    await persistVault().catch(() => {});
  }
  stopRingtone();
  net.disconnectAll();
  stopCameraModalStream();
  stopQrScanner();
  resetChatSubState();

  const cached = appState.sessionVaults[targetId];
  if (cached && cached.vaultKey && cached.data) {
    await onVaultUnlocked(cached);
    showToast(`Switched to ${cached.data.profile?.displayName || "account"}`);
    return;
  }

  const autoRes = await autoOpenLastProfile(targetId).catch(() => null);
  if (autoRes) {
    await onVaultUnlocked(autoRes);
    showToast(`Switched to ${autoRes.data.profile?.displayName || "account"}`);
    return;
  }

  appState.returnProfileId = appState.activeProfileId || null;
  appState.activeProfileId = null;
  appState.vaultKey = null;
  appState.vault = null;
  appState.selectedProfileId = targetId;
  appState.authMode = "unlock";
  render();
}

async function onVaultUnlocked({ id, vaultKey, data }) {
  let backfilled = false;
  if (!data.deviceId) {
    data.deviceId = `dev_${randomToken(6)}`;
    backfilled = true;
  }
  if (!data.deviceRole) {
    data.deviceRole = "primary";
    backfilled = true;
  }
  if (!data.deviceName) {
    data.deviceName = getFriendlyDeviceLabel();
    backfilled = true;
  }
  if (!data.devicePlatform) {
    data.devicePlatform = getPlatformChannel();
    backfilled = true;
  }
  if (!data.syncSecret) {
    data.syncSecret = randomToken(24);
    backfilled = true;
  }
  if (!Array.isArray(data.linkedDevices)) {
    data.linkedDevices = [];
    backfilled = true;
  }
  if (!data.prefs.sidebarHidden) {
    data.prefs.sidebarHidden = {};
    backfilled = true;
  }
  if (!data.prefs.chatWallpaper) {
    data.prefs.chatWallpaper = DEFAULT_CHAT_WALLPAPER_ID;
    backfilled = true;
  }
  if (data.prefs.lockTimeout && data.prefs.lockTimeout !== "Never") {
    data.prefs.lockTimeout = "Never";
    backfilled = true;
  }
  if (data.prefs.lockOnBackground !== false) {
    data.prefs.lockOnBackground = false;
    backfilled = true;
  }
  if (data.prefs.chatLockBio === undefined) {
    data.prefs.chatLockBio = true;
    backfilled = true;
  }
  if (!data.prefs.autoMediaPhotos) {
    data.prefs.autoMediaPhotos = data.prefs.autoMedia || "Always";
    backfilled = true;
  }
  if (!data.prefs.autoMediaVideos) {
    data.prefs.autoMediaVideos = data.prefs.autoMedia || "Wi-Fi Only";
    backfilled = true;
  }
  if (!data.prefs.autoMediaDocs) {
    data.prefs.autoMediaDocs = data.prefs.autoMedia || "Always";
    backfilled = true;
  }
  if (typeof data.prefs.uiTransparency !== "number") {
    data.prefs.uiTransparency = 55;
    backfilled = true;
  }

  appState.activeProfileId = id;
  appState.vaultKey = vaultKey;
  appState.vault = data;
  appState.returnProfileId = null;
  appState.bgScreenLocked = false;
  appState.lockedChatUnlockedIds = {};
  clearChatLockIdleTimer();
  appState.sessionVaults[id] = { id, vaultKey, data };
  try { localStorage.setItem("veil_last_profile_v1", id); } catch {}
  saveAccountCardMeta(id, data.profile);
  if (backfilled) {
    await persistVault();
  }
  appState.profiles = await listProfiles();
  const firstUnlocked = (data.contacts || []).find((x) => !x.locked) || null;
  appState.selectedContactId = firstUnlocked?.id || null;
  appState.screen = "home";
  appState.railTab = "home";
  requestNativeNotificationPermission().then((st) => {
    appState.nativeNotifPerm = st;
  }).catch(() => {});

  for (const c of data.contacts) {
    net.connectContact(c, data.keys, data.deviceId);
  }
  net.connectDeviceSync(data);
  syncNativeBgWatchers().catch(() => {});
  syncGamesPartnerContext().catch(() => {});

  const tappedContactId = await consumePendingNotificationContact().catch(() => null);
  const tappedContact = tappedContactId ? getContact(tappedContactId) : null;
  if (tappedContact && !tappedContact.locked) {
    appState.selectedContactId = tappedContactId;
    appState.unreadByContact[tappedContactId] = 0;
    appState.screen = "chat";
  }

  if (appState.pendingInviteToken) {
    const tok = appState.pendingInviteToken;
    appState.pendingInviteToken = null;
    history.replaceState(null, "", location.pathname);
    await net.openInviteChannel(tok, data.keys, data.profile);
    showToast("Pairing with invite link...");
  }

  resetIdleTimer();
  render();
  if (appState.selectedContactId) {
    refreshVisibleChatMediaStatus(appState.selectedContactId).catch(() => {});
  }
  if (canManageDesktopMediaFolder()) {
    (async () => {
      for (const c of data.contacts || []) {
        if (c.id !== appState.selectedContactId) {
          await refreshVisibleChatMediaStatus(c.id).catch(() => {});
        }
      }
    })();
  }
  if (tappedContact && tappedContact.locked) {
    openLockOverlayForChat(tappedContact, "open");
  }
}

function getEffectiveThemePref() {
  const vaultTheme = appState.vault?.prefs?.theme;
  if (vaultTheme) return vaultTheme;
  try {
    return localStorage.getItem("veil_ui_theme") || "system";
  } catch {
    return "system";
  }
}

function isSystemLightMode() {
  return Boolean(typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches);
}

function resolveEffectiveLightTheme(prefTheme = getEffectiveThemePref()) {
  if (prefTheme === "light") return true;
  if (prefTheme === "dark") return false;
  return isSystemLightMode();
}

function applyRootTheme() {
  const pref = getEffectiveThemePref();
  if (appState.vault?.prefs?.theme) {
    try {
      localStorage.setItem("veil_ui_theme", appState.vault.prefs.theme);
    } catch {}
  }
  const light = resolveEffectiveLightTheme(pref);
  document.documentElement.classList.toggle("light-mode", Boolean(light));
  const root = document.getElementById("app");
  if (root) root.classList.toggle("light-mode", Boolean(light));
  const ovRoot = document.getElementById("overlay-root");
  if (ovRoot) ovRoot.classList.toggle("light-mode", Boolean(light));
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute("content", light ? "#eceef2" : "#000000");
  const sizes = { Compact: "12.5px", Standard: "14px", Large: "16px" };
  const msgFont = sizes[appState.vault?.prefs?.textSize] || "14px";
  let rawTrans = appState.vault?.prefs?.uiTransparency;
  if (typeof rawTrans !== "number") {
    try {
      const saved = Number(localStorage.getItem("veil_ui_transparency"));
      rawTrans = Number.isFinite(saved) ? saved : 55;
    } catch {
      rawTrans = 55;
    }
  } else {
    try {
      localStorage.setItem("veil_ui_transparency", String(rawTrans));
    } catch {}
  }
  const tFrac = Math.max(0, Math.min(100, Number(rawTrans) || 0)) / 100;
  const barBg = light
    ? `rgba(255, 255, 255, ${(0.94 - tFrac * 0.6).toFixed(3)})`
    : `rgba(24, 24, 28, ${(0.88 - tFrac * 0.66).toFixed(3)})`;
  const liquidBg = light
    ? `rgba(255, 255, 255, ${(0.84 - tFrac * 0.5).toFixed(3)})`
    : `rgba(255, 255, 255, ${(0.16 - tFrac * 0.11).toFixed(3)})`;
  const liquidStrongBg = light
    ? `rgba(255, 255, 255, ${(0.94 - tFrac * 0.44).toFixed(3)})`
    : `rgba(255, 255, 255, ${(0.24 - tFrac * 0.15).toFixed(3)})`;
  const cardGlassBg = light
    ? `rgba(255, 255, 255, ${(0.94 - tFrac * 0.46).toFixed(3)})`
    : `rgba(24, 24, 29, ${(0.92 - tFrac * 0.56).toFixed(3)})`;
  const glassBlur = `${Math.round(28 - tFrac * 14)}px`;

  const applyVars = (el) => {
    if (!el) return;
    el.style.setProperty("--msg-font", msgFont);
    el.style.setProperty("--bar-bg", barBg);
    el.style.setProperty("--liquid", liquidBg);
    el.style.setProperty("--liquid-strong", liquidStrongBg);
    el.style.setProperty("--card-glass-bg", cardGlassBg);
    el.style.setProperty("--glass-blur", glassBlur);
  };
  applyVars(document.documentElement);
  applyVars(root);
  applyVars(ovRoot);
}

function chatLockPlatformLabel() {
  const k = getDevicePlatformKind();
  if (k === "ios") return "Face ID";
  if (k === "macos") return "Touch ID";
  if (k === "android") return "Fingerprint";
  return "";
}

async function hashChatLockPasscode(contactId, pw) {
  const data = new TextEncoder().encode(`hussh-chat-lock:${contactId}:${pw}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyChatLockPasscode(c, pw) {
  if (!c || !pw) return false;
  if (c.lockPassHash) {
    return (await hashChatLockPasscode(c.id, pw)) === c.lockPassHash;
  }
  try {
    await unlockProfile(appState.activeProfileId, pw);
    return true;
  } catch {
    return false;
  }
}

async function completeChatUnlockSuccess(contactId, mode = "open") {
  const c = getContact(contactId);
  if (!c) return;
  appState.passcodeModal = null;
  if (mode === "disable") {
    c.locked = false;
    delete c.lockPassHash;
    delete appState.lockedChatUnlockedIds[c.id];
    clearChatLockIdleTimer();
    try { localStorage.removeItem(`veil_chat_bio_${c.id}`); } catch {}
    disableNativeBiometric(`chat_lock_${c.id}`).catch(() => {});
    await persistVault();
    broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
    render();
    showToast("Chat lock disabled");
    return;
  }
  if (mode === "change-pass") {
    appState.passcodeModal = {
      kind: "change-chat-lock-pass",
      contactId: c.id,
      title: `Change Passcode · ${c.name}`,
      subtitle: chatLockPlatformLabel()
        ? `Set a new password (min 4 chars). ${chatLockPlatformLabel()} will update automatically.`
        : "Set a new custom password (min 4 chars) for this locked chat.",
      placeholder: "New chat password",
      minLength: 4,
      confirmLabel: "Update Passcode"
    };
    renderOverlaysOnly();
    return;
  }
  appState.lockedChatUnlockedIds[c.id] = true;
  resetChatSubState();
  appState.selectedContactId = c.id;
  appState.unreadByContact[c.id] = 0;
  appState.screen = "chat";
  appState.mobileAnimPush = "chat";
  appState.activeMsgId = null;
  appState.replyTo = null;
  appState.editingMsgId = null;
  await sendSeenAcksForContact(c.id);
  resetChatLockIdleTimer();
  render();
  refreshVisibleChatMediaStatus(c.id).catch(() => {});
}

function biometricLabel() {
  const lbl = chatLockPlatformLabel();
  if (lbl) return lbl;
  return isMacDesktop() ? "Touch ID" : "Password";
}

function canUseChatLockBiometric() {
  const lbl = chatLockPlatformLabel();
  return Boolean(
    lbl &&
    appState.biometricAvailable &&
    hasNativeBiometricBridge() &&
    appState.vault?.prefs?.chatLockBio !== false
  );
}

function openLockOverlayForChat(c, mode = "open") {
  if (!c) return;
  if (canUseChatLockBiometric()) {
    runDirectBiometricForChat(c, mode);
    return;
  }
  showChatPasscodeKeypad(c, mode);
}

function showChatPasscodeKeypad(c, mode = "open") {
  const knownLen = Number(c.lockPassLen) >= 4;
  const preferFullKb = c.lockPassIsNum === false;
  const lbl = canUseChatLockBiometric() ? chatLockPlatformLabel() : "";
  appState.lockScreen = {
    target: "chat",
    mode,
    contactId: c.id,
    stage: "keypad",
    bioLabel: lbl,
    digits: "",
    dotCount: knownLen ? Math.min(12, c.lockPassLen) : 6,
    dotCountKnown: knownLen,
    preferFullKb,
    shake: false,
    fullKeyboard: preferFullKb,
    subtitle: c.name || ""
  };
  renderOverlaysOnly();
}

async function runDirectBiometricForChat(c, mode = "open") {
  if (appState.bioPromptInFlight || !c) return;
  appState.bioPromptInFlight = true;
  appState.suppressBgLock = true;
  let ok = false;
  const plat = getDevicePlatformKind();
  try {
    if (hasNativeBiometricBridge()) {
      try {
        const storedPw = await unlockNativeBiometric(`chat_lock_${c.id}`);
        if (storedPw && (await verifyChatLockPasscode(c, storedPw))) {
          c.lockPassLen = storedPw.length;
          c.lockPassIsNum = /^\d+$/.test(storedPw);
          try { localStorage.setItem(`veil_chat_bio_${c.id}`, "1"); } catch {}
          ok = true;
        } else if (plat === "ios" || plat === "macos") {
          // Hardware Face ID / Touch ID already authenticated in unlockNativeBiometric
          ok = true;
        }
      } catch (err) {
        const msg = String(err?.message || "");
        const missingCred = /no stored biometric|not enrolled|missing/i.test(msg);
        // On iOS, Keychain lookup happens strictly AFTER LAContext.evaluatePolicy succeeds
        if (plat === "ios" && missingCred) {
          ok = true;
        } else if (missingCred) {
          try {
            const verified = await verifyNativeBiometric(`Unlock ${c.name || "locked chat"}`);
            if (verified === true) {
              ok = true;
            } else if (verified === null && appState.activeProfileId) {
              await unlockNativeBiometric(appState.activeProfileId);
              ok = true;
            }
          } catch {
            ok = false;
          }
        }
      }
    }
    if (ok) {
      appState.lockScreen = null;
      await completeChatUnlockSuccess(c.id, mode);
    }
  } catch {
    ok = false;
  } finally {
    appState.bioPromptInFlight = false;
    setTimeout(() => {
      appState.suppressBgLock = false;
    }, 500);
  }
  if (!ok && appState.vault) {
    showChatPasscodeKeypad(c, mode);
  }
}

async function verifyLockScreenPasscode(passcode, { silent = false } = {}) {
  const ls = appState.lockScreen;
  if (!ls || !passcode) return false;
  let valid = false;
  if (ls.target === "chat") {
    const c = getContact(ls.contactId);
    if (c && (await verifyChatLockPasscode(c, passcode))) {
      c.lockPassLen = passcode.length;
      c.lockPassIsNum = /^\d+$/.test(passcode);
      appState.lockScreen = null;
      await completeChatUnlockSuccess(c.id, ls.mode || "open");
      valid = true;
    }
  } else if (ls.target === "us") {
    if (await verifyUsPasscode(passcode)) {
      const us = ensureUsSectionVault();
      us.lockPassLen = passcode.length;
      us.lockPassIsNum = /^\d+$/.test(passcode);
      appState.lockScreen = null;
      await completeUsUnlockSuccess(ls.mode || "open");
      valid = true;
    }
  }
  if (valid) return true;
  if (!silent && appState.lockScreen === ls) {
    ls.digits = "";
    ls.shake = true;
    triggerHaptic("error");
    showToast(ls.target === "us" ? "Incorrect Us password" : "Incorrect chat password");
    renderOverlaysOnly();
    setTimeout(() => {
      if (appState.lockScreen) {
        appState.lockScreen.shake = false;
        document.getElementById("m-pin-dots")?.classList.remove("shake");
        document.getElementById("lock-fullkb-input")?.classList.remove("shake");
      }
    }, 420);
  }
  return false;
}

function ensureUsSectionVault() {
  if (!appState.vault) {
    return {
      partnerName: "",
      togetherSince: "",
      notes: [],
      memories: [],
      dates: [],
      bioEnabled: true
    };
  }
  if (!appState.vault.usSection || typeof appState.vault.usSection !== "object") {
    appState.vault.usSection = {
      partnerName: "",
      partnerContactId: "",
      sentPartnerInviteContactId: "",
      pendingPartnerInvite: null,
      acceptedLoveNotice: null,
      hasUnseenActivity: false,
      deletedIds: [],
      togetherSince: "",
      notes: [],
      memories: [],
      dates: [],
      bioEnabled: true
    };
  }
  const us = appState.vault.usSection;
  if (!Array.isArray(us.notes)) us.notes = [];
  if (!Array.isArray(us.memories)) us.memories = [];
  if (!Array.isArray(us.dates)) us.dates = [];
  if (!Array.isArray(us.deletedIds)) us.deletedIds = [];
  if (typeof us.bioEnabled !== "boolean") us.bioEnabled = true;
  if (typeof us.hasUnseenActivity !== "boolean") us.hasUnseenActivity = false;
  return us;
}

function sanitizeUsForSync(us) {
  if (!us || typeof us !== "object") return null;
  return {
    partnerName: String(us.partnerName || ""),
    partnerContactId: String(us.partnerContactId || ""),
    sentPartnerInviteContactId: String(us.sentPartnerInviteContactId || ""),
    pendingPartnerInvite: us.pendingPartnerInvite || null,
    acceptedLoveNotice: us.acceptedLoveNotice || null,
    hasUnseenActivity: Boolean(us.hasUnseenActivity),
    deletedIds: Array.isArray(us.deletedIds) ? us.deletedIds.slice(-250) : [],
    togetherSince: String(us.togetherSince || ""),
    lockPassHash: us.lockPassHash || "",
    lockPassLen: Number(us.lockPassLen || 0),
    lockPassIsNum: typeof us.lockPassIsNum === "boolean" ? us.lockPassIsNum : undefined,
    bioEnabled: us.bioEnabled !== false,
    notes: Array.isArray(us.notes) ? us.notes.slice(0, 200) : [],
    memories: Array.isArray(us.memories) ? us.memories.slice(0, 60) : [],
    dates: Array.isArray(us.dates) ? us.dates.slice(0, 100) : []
  };
}

async function hashUsLockPasscode(passcode) {
  const enc = new TextEncoder().encode(`veil:uslock:v1:${appState.activeProfileId || ""}:${String(passcode)}`);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyUsPasscode(passcode) {
  const us = ensureUsSectionVault();
  if (!us.lockPassHash) return false;
  const h = await hashUsLockPasscode(passcode);
  return h === us.lockPassHash;
}

function canUseUsBiometric() {
  const us = ensureUsSectionVault();
  const lbl = chatLockPlatformLabel();
  return Boolean(
    lbl &&
    appState.biometricAvailable &&
    hasNativeBiometricBridge() &&
    us.bioEnabled !== false
  );
}

async function completeUsUnlockSuccess(mode = "open") {
  appState.passcodeModal = null;
  if (mode === "change-pass") {
    const bioLbl = chatLockPlatformLabel();
    appState.passcodeModal = {
      kind: "change-us-lock-pass",
      title: "Change Us Password",
      subtitle: bioLbl
        ? `Set a new custom password (min 4 chars). ${bioLbl} will update automatically.`
        : "Set a new custom password (min 4 chars) to protect Us.",
      placeholder: "New Us password",
      minLength: 4,
      confirmLabel: "Update Password"
    };
    renderOverlaysOnly();
    return;
  }
  const us = ensureUsSectionVault();
  const hadUnseen = Boolean(us.hasUnseenActivity);
  us.hasUnseenActivity = false;
  appState.usUnlocked = true;
  appState.usSettingsOpen = false;
  appState.usShowForm = "";
  appState.chatsMoreMenuOpen = false;
  appState.callsMoreMenuOpen = false;
  appState.chatListSelectMode = false;
  appState.selectedChatIds = [];
  appState.callInfoContactId = null;
  appState.callInfoName = "";
  appState.selectedContactId = null;
  appState.screen = "us";
  appState.activeMsgId = null;
  if (hadUnseen) {
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
  }
  if (appState.pendingAcceptGameInvite) {
    appState.pendingAcceptGameInvite = false;
    gamesCtrl.acceptPendingInvite();
  }
  resetChatLockIdleTimer();
  render();
  if (us.acceptedLoveNotice) {
    triggerUsFlyingHearts();
  }
}

function showUsPasscodeKeypad(mode = "open") {
  const us = ensureUsSectionVault();
  const knownLen = Number(us.lockPassLen) >= 4;
  const preferFullKb = us.lockPassIsNum === false;
  const lbl = canUseUsBiometric() ? chatLockPlatformLabel() : "";
  appState.lockScreen = {
    target: "us",
    mode,
    stage: "keypad",
    title: "Unlock Us",
    inputPlaceholder: "Enter Us password",
    bioLabel: lbl,
    digits: "",
    dotCount: knownLen ? Math.min(12, us.lockPassLen) : 6,
    dotCountKnown: knownLen,
    preferFullKb,
    shake: false,
    fullKeyboard: preferFullKb,
    subtitle: mode === "change-pass" ? "Verify current password to continue" : "Protected Space"
  };
  renderOverlaysOnly();
}

async function runDirectBiometricForUs(mode = "open") {
  if (appState.bioPromptInFlight) return;
  const us = ensureUsSectionVault();
  appState.bioPromptInFlight = true;
  appState.suppressBgLock = true;
  let ok = false;
  const plat = getDevicePlatformKind();
  const keyId = `us_lock_${appState.activeProfileId || "default"}`;
  try {
    if (hasNativeBiometricBridge()) {
      try {
        const storedPw = await unlockNativeBiometric(keyId);
        if (storedPw && (await verifyUsPasscode(storedPw))) {
          us.lockPassLen = storedPw.length;
          us.lockPassIsNum = /^\d+$/.test(storedPw);
          ok = true;
        } else if (plat === "ios" || plat === "macos") {
          ok = true;
        }
      } catch (err) {
        const msg = String(err?.message || "");
        const missingCred = /no stored biometric|not enrolled|missing/i.test(msg);
        if (plat === "ios" && missingCred) {
          ok = true;
        } else if (missingCred) {
          try {
            const verified = await verifyNativeBiometric("Unlock Us");
            if (verified === true) {
              ok = true;
            } else if (verified === null && appState.activeProfileId) {
              await unlockNativeBiometric(appState.activeProfileId);
              ok = true;
            }
          } catch {
            ok = false;
          }
        }
      }
    }
    if (ok) {
      appState.lockScreen = null;
      await completeUsUnlockSuccess(mode);
    }
  } catch {
    ok = false;
  } finally {
    appState.bioPromptInFlight = false;
    setTimeout(() => {
      appState.suppressBgLock = false;
    }, 500);
  }
  if (!ok && appState.vault) {
    showUsPasscodeKeypad(mode);
  }
}

function openUsSectionWithAuth(mode = "open") {
  if (!appState.vault) return;
  const us = ensureUsSectionVault();
  if (!us.lockPassHash) {
    const bioLbl = chatLockPlatformLabel();
    const canUseBio = Boolean(bioLbl && appState.biometricAvailable && hasNativeBiometricBridge());
    appState.passcodeModal = {
      kind: "set-us-lock",
      title: "Protect Us",
      subtitle: canUseBio
        ? `Set a custom password (min 4 chars). ${bioLbl} will also be enabled to open Us.`
        : "Set a custom password (min 4 chars) to protect the Us section.",
      placeholder: "Create Us password",
      minLength: 4,
      confirmLabel: "Protect & Open"
    };
    renderOverlaysOnly();
    return;
  }
  if (canUseUsBiometric()) {
    runDirectBiometricForUs(mode);
    return;
  }
  showUsPasscodeKeypad(mode);
}

function compressUsMemoryFile(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const rawUrl = String(ev.target?.result || "");
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 1280;
          let w = img.naturalWidth || img.width || 1000;
          let h = img.naturalHeight || img.height || 1000;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL("image/jpeg", 0.82));
            return;
          }
        } catch {}
        resolve(rawUrl);
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

function renderAvatar(person, sizePx = 44) {
  const url = person?.avatarUrl || "";
  const letter = esc((person?.displayName || person?.name || "V")[0].toUpperCase());
  if (url) {
    return `<div class="avatar" style="width:${sizePx}px;height:${sizePx}px;border:1.5px solid rgba(255,255,255,0.2);"><img class="avatar-img" src="${esc(url)}" alt="Avatar" /></div>`;
  }
  return `<div class="avatar liquid-capsule" style="width:${sizePx}px;height:${sizePx}px;font-size:${Math.max(12, Math.round(sizePx * 0.36))}px;">${letter}</div>`;
}

function renderHeroAvatar(sizePx = 96) {
  const p = appState.vault.profile;
  if (p.avatarUrl) {
    return `<div class="avatar" style="width:${sizePx}px;height:${sizePx}px;border:1.5px solid rgba(255,255,255,0.18);"><img class="avatar-img" src="${esc(p.avatarUrl)}" alt="Profile" /></div>`;
  }
  return `
    <div class="avatar" style="width:${sizePx}px;height:${sizePx}px;background:radial-gradient(circle at 50% 30%, #2a2a2e 0%, #09090b 75%);border:1.5px solid rgba(255,255,255,0.16);">
      <svg width="${Math.round(sizePx * 0.66)}" height="${Math.round(sizePx * 0.66)}" viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="24" r="11" fill="#d4d4d8"/>
        <path d="M13 54c1.8-10.5 9.5-16 19-16s17.2 5.5 19 16" fill="#71717a"/>
      </svg>
    </div>
  `;
}

function renderAuthScreen() {
  const hasProfiles = appState.profiles.length > 0;
  if (!hasProfiles && appState.authMode === "unlock") appState.authMode = "welcome";

  const linkSetup = appState.linkSetup;
  const linkUrl = linkSetup ? `veil://link/${linkSetup.linkToken}` : "";

  return `
    <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:24px;overflow-y:auto;">
      <div style="width:100%;max-width:360px;display:flex;flex-direction:column;gap:20px;text-align:center;">
        <div>
          <img src="/icon.png" alt="Hussh" style="width:62px;height:62px;border-radius:16px;object-fit:cover;box-shadow:0 12px 30px rgba(0,0,0,0.45);display:inline-block;" />
          <h1 style="margin:12px 0 4px 0;font-size:22px;font-weight:700;letter-spacing:-0.02em;">Hussh</h1>
          <div class="txt-muted" style="font-size:12px;">Zero-server encrypted vaults on your device</div>
        </div>

        ${appState.authMode === "welcome" ? `
          <div style="display:flex;flex-direction:column;gap:10px;">
            <button data-act="auth-mode" data-mode="create" class="auth-choice-card">
              <span class="liquid-orb" style="width:40px;height:40px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${icons.lock}</span>
              <span style="flex:1;min-width:0;">
                <span style="display:block;font-size:14px;font-weight:700;">Use as Standalone</span>
                <span class="txt-muted" style="display:block;font-size:12px;margin-top:2px;">Create a fresh encrypted account on this device</span>
              </span>
              <span class="txt-muted">${icons.chevron}</span>
            </button>

            <button data-act="auth-mode" data-mode="link" class="auth-choice-card">
              <span class="liquid-orb" style="width:40px;height:40px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:var(--accent);">${icons.devices}</span>
              <span style="flex:1;min-width:0;">
                <span style="display:block;font-size:14px;font-weight:700;">Link a Device</span>
                <span class="txt-muted" style="display:block;font-size:12px;margin-top:2px;">Sync chats with your Hussh app on iOS, Android, Mac, or Win</span>
              </span>
              <span class="txt-muted">${icons.chevron}</span>
            </button>
          </div>

          <div style="display:flex;justify-content:center;gap:16px;font-size:12px;">
            ${hasProfiles ? `<button data-act="auth-mode" data-mode="unlock" class="txt-muted">Back to Unlock</button>` : ""}
            <button data-act="auth-mode" data-mode="import" class="txt-muted">Import .veilvault</button>
          </div>
        ` : appState.authMode === "link" ? `
          ${
            linkSetup
              ? `
            <div class="liquid-bar" style="border-radius:26px;padding:18px;display:flex;flex-direction:column;align-items:center;gap:12px;">
              <div style="position:relative;z-index:2;font-size:13px;font-weight:600;">Scan from your Primary Hussh Device</div>
              <div style="position:relative;z-index:2;padding:10px;border-radius:18px;background:#ffffff;">${renderQrSvg(linkUrl, 176)}</div>
              <div class="txt-muted" style="position:relative;z-index:2;font-size:11px;line-height:1.45;">
                Open Hussh on your phone/computer → <strong>Linked Devices → Link a Device</strong> and scan this QR (or paste the code below).
              </div>
              <div class="txt-muted" style="position:relative;z-index:2;font-size:11px;font-family:monospace;max-width:250px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(linkUrl)}</div>
              <button data-act="copy-link-code" data-code="${esc(linkUrl)}" class="liquid-orb" style="position:relative;z-index:2;padding:8px 16px;border-radius:9999px;font-size:12px;font-weight:600;">Copy Linking Code</button>
            </div>
            <button data-act="cancel-link-setup" class="txt-muted" style="font-size:12px;">Cancel Linking</button>
          `
              : `
            <form id="link-setup-form" style="display:flex;flex-direction:column;gap:10px;text-align:left;">
              <div class="txt-muted" style="font-size:12px;text-align:center;margin-bottom:2px;">Connect to your primary Hussh device to sync all chats automatically:</div>
              <button type="submit" class="liquid-orb" style="padding:12px;border-radius:9999px;font-size:13px;font-weight:600;margin-top:4px;">Show Linking QR Code</button>
            </form>
            <div style="display:flex;justify-content:center;gap:16px;font-size:12px;">
              <button data-act="auth-mode" data-mode="${hasProfiles ? "unlock" : "welcome"}" class="txt-muted">Back</button>
            </div>
          `
          }
        ` : appState.authMode === "unlock" ? `
          <div style="display:flex;flex-direction:column;gap:10px;text-align:left;">
            <div class="txt-muted" style="font-size:12px;padding-left:6px;">Select Account</div>
            ${appState.profiles.map((p) => {
              const sel = (appState.selectedProfileId || appState.profiles[0].id) === p.id;
              return `
                <button data-act="select-profile" data-id="${esc(p.id)}" class="liquid-capsule" style="padding:11px 14px;border-radius:20px;display:flex;align-items:center;justify-content:space-between;${sel ? "outline:1.5px solid rgba(255,255,255,0.45);" : ""}">
                  <span style="display:flex;align-items:center;gap:10px;">
                    <span class="liquid-orb" style="width:32px;height:32px;border-radius:9999px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;">${esc((p.hintName || "V")[0].toUpperCase())}</span>
                    <span style="font-size:13px;font-weight:600;">${esc(p.hintName)}</span>
                  </span>
                  <span class="txt-muted" style="font-size:12px;">${sel ? "Selected" : "Tap"}</span>
                </button>
              `;
            }).join("")}
          </div>

          <form id="unlock-form" class="liquid-bar" style="border-radius:9999px;padding:6px 6px 6px 14px;display:flex;align-items:center;gap:8px;">
            <span class="txt-muted" style="position:relative;z-index:2;display:inline-flex;">${icons.lock}</span>
            <input id="unlock-pass" type="password" placeholder="Enter existing vault passcode once..." required style="position:relative;z-index:2;flex:1;min-width:0;background:transparent;border:none;outline:none;font-size:14px;" />
            <button type="submit" class="liquid-orb" style="position:relative;z-index:2;padding:8px 16px;border-radius:9999px;font-size:12px;font-weight:600;">Open</button>
          </form>

          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:14px;font-size:12px;">
            <button data-act="auth-mode" data-mode="create" class="txt-muted">+ New Profile</button>
            <button data-act="auth-mode" data-mode="link" class="txt-muted">Link Device</button>
            <button data-act="auth-mode" data-mode="import" class="txt-muted">Import .veilvault</button>
          </div>
        ` : appState.authMode === "create" ? `
          <form id="create-form" style="display:flex;flex-direction:column;gap:10px;text-align:left;">
            <input id="create-name" type="text" placeholder="Display Name (e.g. Ayan Pratap)" required class="liquid-bar" style="padding:11px 16px;border-radius:9999px;font-size:13px;outline:none;" />
            <input id="create-user" type="text" placeholder="Username (e.g. @_ayan_pratap_)" class="liquid-bar" style="padding:11px 16px;border-radius:9999px;font-size:13px;outline:none;" />
            <button type="submit" class="liquid-orb" style="padding:12px;border-radius:9999px;font-size:13px;font-weight:600;margin-top:4px;">Continue</button>
          </form>
          <div style="display:flex;justify-content:center;gap:16px;font-size:12px;">
            ${
              appState.returnProfileId
                ? `<button data-act="return-to-session" class="txt-muted">Back to Account</button>`
                : `<button data-act="auth-mode" data-mode="${hasProfiles ? "unlock" : "welcome"}" class="txt-muted">Back</button>`
            }
            <button data-act="auth-mode" data-mode="link" class="txt-muted">Link a Device</button>
            <button data-act="auth-mode" data-mode="import" class="txt-muted">Import .veilvault</button>
          </div>
        ` : `
          <form id="import-form" style="display:flex;flex-direction:column;gap:10px;text-align:left;">
            <label class="liquid-bar" style="padding:11px 16px;border-radius:9999px;font-size:13px;text-align:center;cursor:pointer;">
              <span id="import-file-label">Choose .veilvault Backup File</span>
              <input id="import-file" type="file" accept=".veilvault,.json" required class="hidden" />
            </label>
            <input id="import-backup-pass" type="password" placeholder="Backup Password" required class="liquid-bar" style="padding:11px 16px;border-radius:9999px;font-size:13px;outline:none;" />
            <button type="submit" class="liquid-orb" style="padding:12px;border-radius:9999px;font-size:13px;font-weight:600;margin-top:4px;">Restore Profile</button>
          </form>
          <button data-act="auth-mode" data-mode="${hasProfiles ? "unlock" : "welcome"}" class="txt-muted" style="font-size:12px;">Back</button>
        `}
      </div>
    </div>
  `;
}

function renderBottomBarItemsMeta(activeKey) {
  const totalUnread = Object.values(appState.unreadByContact).reduce((a, b) => a + (b || 0), 0);
  const p = appState.vault.profile;
  const avatarMini = `
    <span style="position:relative;display:inline-flex;align-items:center;justify-content:center;width:21px;height:21px;border-radius:9999px;border:1px solid rgba(255,255,255,0.35);background:rgba(255,255,255,0.16);font-size:11px;font-weight:700;">
      ${p.avatarUrl ? `<img src="${esc(p.avatarUrl)}" alt="You" style="width:100%;height:100%;border-radius:9999px;object-fit:cover;" />` : esc(p.displayName[0].toUpperCase())}
      <span style="width:7px;height:7px;border-radius:9999px;background:#22c55e;position:absolute;top:-2px;right:-2px;"></span>
    </span>
  `;

  return [
    { key: "calls", label: "Calls", icon: activeKey === "calls" ? icons.phoneFill : icons.phone },
    {
      key: "home",
      label: "Chats",
      icon: `
        <span style="position:relative;display:inline-flex;align-items:center;justify-content:center;">
          ${activeKey === "home" ? icons.chatsFill : icons.chatsOutline}
          ${totalUnread > 0 ? `<span class="unread-pill" style="position:absolute;top:-6px;right:-12px;height:16px;min-width:16px;font-size:10px;">${totalUnread}</span>` : ""}
        </span>
      `
    },
    {
      key: "us",
      label: "Us",
      icon: `
        <span style="position:relative;display:inline-flex;align-items:center;justify-content:center;">
          ${icons.heartRed}
          ${hasUsUnseenBadge() ? `<span class="us-nav-dot" aria-hidden="true"></span>` : ""}
        </span>
      `
    },
    { key: "settings", label: "Profile", icon: avatarMini }
  ];
}

function renderBottomBar(activeKey) {
  const items = renderBottomBarItemsMeta(activeKey);
  return `
    <nav id="m-persistent-nav" class="bottom-nav-wrap">
      <div class="bottom-nav liquid-bar">
        <span class="nav-liquid-lens" aria-hidden="true"></span>
        ${items
          .map(
            (it) => `
          <button data-act="nav" data-screen="${it.key}" ${it.key === "settings" ? 'data-profile-nav="1"' : ""} class="nav-item ${activeKey === it.key ? "active" : ""}">
            <span class="nav-ico-slot" data-nav-ico="${it.key}" style="display:flex;align-items:center;justify-content:center;height:21px;position:relative;z-index:2;">${it.icon}</span>
            <span style="position:relative;z-index:2;">${it.label}</span>
          </button>
        `
          )
          .join("")}
      </div>
    </nav>
  `;
}

function syncPersistentBottomBar(activeKey) {
  const wrap = document.getElementById("m-persistent-nav");
  if (!wrap) return false;
  const nav = wrap.querySelector(".bottom-nav");
  if (!nav) return false;
  const items = renderBottomBarItemsMeta(activeKey);
  for (const it of items) {
    const btn = nav.querySelector(`.nav-item[data-screen="${it.key}"]`);
    if (btn) {
      btn.classList.toggle("active", it.key === activeKey);
      const ico = btn.querySelector(".nav-ico-slot");
      if (ico) ico.innerHTML = it.icon;
    }
  }
  if (typeof nav._placeLensOnScreen === "function") {
    nav._placeLensOnScreen(activeKey);
  }
  return true;
}

function countArchivedChats() {
  return (appState.vault?.contacts || []).filter((c) => Boolean(c.archived)).length;
}

function getStarredMessages() {
  const out = [];
  for (const c of appState.vault?.contacts || []) {
    for (const m of getMsgs(c.id)) {
      if (m.starred && !m.deleted) {
        out.push({ contact: c, msg: m });
      }
    }
  }
  return out.sort((a, b) => (b.msg.ts || 0) - (a.msg.ts || 0));
}

function renderStarredListHtml() {
  const q = appState.search.trim().toLowerCase();
  const items = getStarredMessages().filter(({ contact, msg }) => {
    if (contact.locked && !appState.lockedChatUnlockedIds[contact.id]) return false;
    if (!q) return true;
    return contact.name.toLowerCase().includes(q) || msgPreview(msg).toLowerCase().includes(q);
  });
  if (items.length === 0) {
    return `
      <div style="text-align:center;padding:38px 12px;" class="txt-muted">
        <div style="font-size:13px;font-weight:600;margin-bottom:6px;">No starred messages</div>
        <div style="font-size:12px;">Click or hold any message in a chat and tap Star to save it here.</div>
      </div>
    `;
  }
  return items
    .map(({ contact, msg }) => `
      <div class="peer-row-wrap">
        <button data-act="open-chat" data-id="${esc(contact.id)}" class="peer-row">
          ${renderAvatar(contact, 40)}
          <span style="flex:1;min-width:0;">
            <span style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span style="font-size:13.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(contact.name)}</span>
              <span class="txt-muted" style="font-size:11px;flex-shrink:0;">${esc(msg.time || "")}</span>
            </span>
            <span style="display:flex;align-items:center;gap:6px;margin-top:3px;">
              <span style="color:#facc15;display:inline-flex;flex-shrink:0;">${icons.starFill}</span>
              <span class="txt-muted" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(msgPreview(msg))}</span>
            </span>
          </span>
        </button>
      </div>
    `)
    .join("");
}

function formatCallDateLabel(ts) {
  if (!ts) return "Recent";
  const d = new Date(ts);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startD = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startToday - startD) / 86400000);
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return d.toLocaleDateString([], { weekday: "long" });
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function getNormalizedCallLogs() {
  const logs = appState.vault?.callLogs || [];
  return logs.map((l, idx) => {
    if (!l.id) l.id = `call_legacy_${idx}_${l.ts || 0}`;
    if (!l.dateLabel) l.dateLabel = formatCallDateLabel(l.ts || 0);
    return l;
  });
}

function renderPeerListHtml() {
  const q = appState.search.trim().toLowerCase();
  const isDesk = window.innerWidth >= 768;
  const filter = appState.chatFilter;
  const archivedCount = countArchivedChats();
  const selectMode = Boolean(appState.chatListSelectMode);

  const contacts = appState.vault.contacts
    .filter((c) => {
      if (filter === "archived") {
        if (!c.archived) return false;
      } else {
        if (c.archived) return false;
        if (isDesk && filter === "unread" && !(appState.unreadByContact[c.id] > 0)) return false;
      }
      if (!q) return true;
      const msgs = getMsgs(c.id);
      const last = msgs[msgs.length - 1];
      const canSearchText = !c.locked || Boolean(appState.lockedChatUnlockedIds[c.id]);
      return c.name.toLowerCase().includes(q) || (canSearchText && last && msgPreview(last).toLowerCase().includes(q));
    })
    .sort((a, b) => {
      const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
      if (pinDiff !== 0) return pinDiff;
      const aLast = getMsgs(a.id).slice(-1)[0]?.ts || a.addedAt || 0;
      const bLast = getMsgs(b.id).slice(-1)[0]?.ts || b.addedAt || 0;
      return bLast - aLast;
    });

  const archivedBanner =
    filter === "all" && !q && archivedCount > 0 && !selectMode
      ? `
        <button data-act="set-chat-filter" data-filter="archived" class="archived-row">
          <span style="display:inline-flex;align-items:center;gap:12px;">
            <span class="txt-muted" style="width:44px;display:inline-flex;align-items:center;justify-content:center;">${icons.archive}</span>
            <span>Archived</span>
          </span>
          <span class="txt-muted" style="font-size:12px;font-weight:600;">${archivedCount}</span>
        </button>
      `
      : "";

  if (contacts.length === 0) {
    return (
      archivedBanner +
      `
      <div style="text-align:center;padding:38px 12px;" class="txt-muted">
        <div style="font-size:13px;font-weight:600;margin-bottom:6px;">${
          filter === "archived"
            ? "No archived chats"
            : filter === "unread"
              ? "No unread chats"
              : "No chats yet"
        }</div>
        <div style="font-size:12px;">${
          filter === "archived"
            ? "Swipe left on any chat to archive it here."
            : filter === "unread"
              ? "All caught up."
              : "Tap + at the top right to create or join a 1-time encrypted invite."
        }</div>
      </div>
    `
    );
  }

  return (
    archivedBanner +
    contacts
      .map((c) => {
        const msgs = getMsgs(c.id);
        const last = msgs[msgs.length - 1];
        const isChatLocked = Boolean(c.locked && !appState.lockedChatUnlockedIds[c.id]);
        const unread = appState.unreadByContact[c.id] || 0;
        const unreadLabel = unread > 99 ? "99+" : String(unread);
        const lockedPreview = unread === 1 ? "1 New Message" : unread > 1 ? `${unread} New Messages` : "Locked chat";
        const preview = isChatLocked ? lockedPreview : (last ? msgPreview(last) : "Paired · Say hello");
        const time = last ? last.time : "";
        const online = Boolean(appState.onlineByContact[c.id]);
        const isTyping = !isChatLocked && Boolean(appState.typingByContact[c.id]);
        const active = appState.selectedContactId === c.id && appState.screen === "chat";
        const ctxOpen = appState.chatContextMenu?.contactId === c.id;
        const rowSelected = selectMode && appState.selectedChatIds.includes(c.id);
        const tickPrefix =
          !isChatLocked && !isTyping && last && last.me && !last.deleted && !last.callInfo
            ? `<span style="display:inline-flex;align-items:center;margin-right:4px;color:${last.status === "seen" ? "var(--accent)" : "inherit"};opacity:${last.status === "seen" ? "1" : "0.7"};">${last.status === "delivered" || last.status === "seen" ? icons.check2 : icons.check1}</span>`
            : "";

        const rowInner = `
            <div role="button" tabindex="0" data-act="${selectMode ? "toggle-chat-list-select" : "open-chat"}" data-id="${esc(c.id)}" class="peer-row ${active ? "active" : ""} ${ctxOpen ? "ctx-open" : ""} ${rowSelected ? "chat-row-selected" : ""}" style="cursor:pointer;">
              ${
                selectMode
                  ? `<span class="chat-select-check ${rowSelected ? "checked" : ""}" aria-hidden="true">${rowSelected ? icons.check1 : ""}</span>`
                  : ""
              }
              <span style="position:relative;display:inline-flex;">
                ${renderAvatar(c, 44)}
                ${online ? `<span class="online-dot"></span>` : ""}
              </span>
              <span style="flex:1;min-width:0;">
                <span style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <span style="display:inline-flex;align-items:center;gap:5px;min-width:0;">
                    <span style="font-size:14.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.name)}</span>
                    ${c.locked ? `<span class="peer-lock-tag" title="Locked chat">${icons.lock}</span>` : ""}
                  </span>
                  <span style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0;">
                    <span style="font-size:11.5px;color:${unread > 0 ? "var(--accent)" : "var(--muted)"};font-weight:${unread > 0 ? "600" : "400"};">${esc(time)}</span>
                    ${
                      isDesk
                        ? `<button type="button" data-act="open-chat-ctx" data-id="${esc(c.id)}" class="peer-row-chevron" title="Chat options" aria-label="Chat options">
                      <span style="display:inline-flex;transform:rotate(90deg) scale(0.8);">${icons.chevron}</span>
                    </button>`
                        : ""
                    }
                  </span>
                </span>
                <span style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:3px;">
                  ${
                    isTyping
                      ? `<span style="font-size:12.5px;color:var(--accent);font-weight:600;">typing...</span>`
                      : isChatLocked
                        ? `<span style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-flex;align-items:center;gap:5px;min-width:0;color:${unread > 0 ? "var(--accent)" : "var(--muted)"};font-weight:${unread > 0 ? "600" : "500"};"><span style="display:inline-flex;transform:scale(0.82);flex-shrink:0;">${icons.lock}</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(preview)}</span></span>`
                        : `<span class="txt-muted" style="font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:inline-flex;align-items:center;min-width:0;">${tickPrefix}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${c.blocked ? "Blocked · " : ""}${esc(preview)}</span></span>`
                  }
                  <span style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0;">
                    ${c.muted ? `<span class="txt-muted" style="display:inline-flex;opacity:0.65;transform:scale(0.82);">${icons.volOff}</span>` : ""}
                    ${
                      unread > 0
                        ? `<span class="unread-pill">${unreadLabel}</span>`
                        : c.pinned
                          ? `<span class="txt-muted" style="display:inline-flex;opacity:0.75;">${icons.pinChat}</span>`
                          : ""
                    }
                  </span>
                </span>
              </span>
            </div>
        `;

        if (isDesk || selectMode) {
          return `<div class="peer-row-wrap">${rowInner}</div>`;
        }

        return `
          <div class="peer-row-wrap m-swipe-row-shell" data-swipe-chat-id="${esc(c.id)}">
            <div class="m-chat-swipe-left">
              <button type="button" data-act="swipe-toggle-unread" data-id="${esc(c.id)}" class="m-swipe-act m-swipe-act-green m-swipe-primary-left">
                ${icons.markUnread}
                <span>${unread > 0 ? "Read" : "Unread"}</span>
              </button>
              <button type="button" data-act="swipe-toggle-pin" data-id="${esc(c.id)}" class="m-swipe-act m-swipe-act-gray">
                ${icons.pinChat}
                <span>${c.pinned ? "Unpin" : "Pin"}</span>
              </button>
            </div>
            <div class="m-chat-swipe-right">
              <button type="button" data-act="swipe-open-more" data-id="${esc(c.id)}" class="m-swipe-act m-swipe-act-gray">
                ${icons.dots}
                <span>More</span>
              </button>
              <button type="button" data-act="swipe-toggle-archive" data-id="${esc(c.id)}" class="m-swipe-act m-swipe-act-green m-swipe-primary-right">
                ${icons.archive}
                <span>${c.archived ? "Unarchive" : "Archive"}</span>
              </button>
            </div>
            ${rowInner}
          </div>
        `;
      })
      .join("")
  );
}

function renderCallLogsListHtml() {
  const allLogs = getNormalizedCallLogs();
  const favOnly = appState.callsFilter === "favorites";
  const logs = favOnly
    ? allLogs.filter((l) => Boolean(getContact(l.contactId)?.favorite))
    : allLogs;
  if (logs.length === 0) {
    return `<div class="txt-muted" style="text-align:center;padding:38px 12px;font-size:13px;">${favOnly ? "No favorite call contacts yet." : "No voice or video calls yet."}</div>`;
  }
  const isDesk = window.innerWidth >= 768;
  return logs
    .map((c) => {
      const missed = c.status === "missed";
      const contact = getContact(c.contactId);
      const dateOrTime = c.dateLabel && c.dateLabel !== "Today" ? c.dateLabel : c.time;
      if (isDesk) {
        return `
          <div class="peer-row-wrap">
            <div role="button" tabindex="0" data-act="open-call-info" data-contact-id="${esc(c.contactId)}" data-name="${esc(contact?.name || c.name)}" class="d-call-row ${appState.callInfoContactId === c.contactId ? "active" : ""}">
              <div style="display:flex;align-items:center;gap:11px;min-width:0;flex:1;">
                ${renderAvatar(contact || { name: c.name }, 40)}
                <div style="min-width:0;flex:1;">
                  <div style="font-size:13.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${missed ? "color:#ef4444;" : ""}">${esc(contact?.name || c.name)}</div>
                  <div class="txt-muted" style="font-size:11.5px;display:flex;align-items:center;gap:5px;margin-top:2px;">
                    <span style="color:${missed ? "#ef4444" : "var(--muted)"};display:inline-flex;transform:scale(0.82);">${c.kind === "video" ? icons.video : icons.phone}</span>
                    <span>${missed ? "Missed" : c.dir === "incoming" ? "Incoming" : "Outgoing"} · ${esc(dateOrTime)}</span>
                  </div>
                </div>
              </div>
              <div class="d-call-row-actions">
                <button type="button" data-act="start-call" data-id="${esc(c.contactId)}" data-kind="voice" class="desktop-icon-btn" title="Voice Call">${icons.phone}</button>
                <button type="button" data-act="start-call" data-id="${esc(c.contactId)}" data-kind="video" class="desktop-icon-btn" title="Video Call">${icons.video}</button>
                <button type="button" data-act="delete-call-entry" data-id="${esc(c.id)}" class="desktop-icon-btn" style="color:#f87171;" title="Delete Call">${icons.trash}</button>
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="peer-row-wrap m-call-swipe-shell" data-swipe-call-id="${esc(c.id)}">
          <div class="m-call-swipe-right">
            <button type="button" data-act="open-call-row-more-sheet" data-id="${esc(c.id)}" class="m-call-pill-act m-call-pill-gray" aria-label="More call options">${icons.dots}</button>
            <button type="button" data-act="delete-call-entry" data-id="${esc(c.id)}" class="m-call-pill-act m-call-pill-red" aria-label="Delete call">${icons.trash}</button>
          </div>
          <div class="m-call-row" data-act="call-row-tap" data-log-id="${esc(c.id)}" data-contact-id="${esc(c.contactId)}" data-kind="${esc(c.kind || "voice")}">
            <div style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;">
              ${renderAvatar(contact || { name: c.name }, 44)}
              <div style="min-width:0;flex:1;">
                <div style="font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${missed ? "color:#ef4444;" : ""}">${esc(contact?.name || c.name)}</div>
                <div class="txt-muted" style="font-size:12.5px;display:flex;align-items:center;gap:5px;margin-top:2px;">
                  <span style="display:inline-flex;opacity:0.85;transform:scale(0.86);">${c.kind === "video" ? icons.video : icons.phone}</span>
                  <span>${missed ? "Missed" : c.dir === "incoming" ? "Incoming" : "Outgoing"}</span>
                </div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">
              <span class="txt-muted" style="font-size:12.5px;">${esc(dateOrTime)}</span>
              <button type="button" data-act="open-call-info" data-contact-id="${esc(c.contactId)}" data-name="${esc(contact?.name || c.name)}" class="m-call-info-icon-btn" aria-label="Call info">${icons.info}</button>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderDesktopSidebar() {
  const totalUnread = Object.values(appState.unreadByContact).reduce((a, b) => a + (b || 0), 0);
  const archivedCount = countArchivedChats();
  const starredCount = getStarredMessages().length;
  const linkedCount = (appState.vault.linkedDevices || []).length;
  const p = appState.vault.profile;
  const collapsed = Boolean(appState.vault.prefs?.sidebarCollapsed);
  const hidden = appState.vault.prefs?.sidebarHidden || {};

  const isChatsActive = appState.railTab === "home" && (appState.chatFilter === "all" || appState.chatFilter === "unread");
  const isCallsActive = appState.railTab === "calls";
  const isArchivedActive = appState.railTab === "home" && appState.chatFilter === "archived";
  const isStarredActive = appState.railTab === "starred";
  const isInviteActive = appState.screen === "invite";
  const isLinkedActive = appState.settingsPopupOpen && appState.settingsCat === "linked";
  const isSettingsActive = appState.settingsPopupOpen && !isLinkedActive;

  return `
    <nav class="desktop-sidebar ${collapsed ? "collapsed" : ""}" aria-label="Desktop Navigation">
      <div class="desktop-drag-bar"></div>
      <div class="desktop-nav-group">
        <button data-act="set-chat-filter" data-filter="all" class="desktop-nav-item ${isChatsActive && !isInviteActive && !isSettingsActive ? "active" : ""}" title="Chats">
          <span class="desktop-nav-left">${isChatsActive ? icons.chatsFill : icons.chatsOutline}<span class="desktop-nav-label">Chats</span></span>
          ${totalUnread > 0 ? `<span class="desktop-nav-count">${totalUnread}</span>` : ""}
        </button>
        ${
          !hidden.calls
            ? `<button data-act="nav" data-screen="calls" class="desktop-nav-item ${isCallsActive ? "active" : ""}" title="Calls">
                <span class="desktop-nav-left">${isCallsActive ? icons.phoneFill : icons.phone}<span class="desktop-nav-label">Calls</span></span>
              </button>`
            : ""
        }
        <button data-act="nav" data-screen="us" class="desktop-nav-item ${appState.screen === "us" && appState.usUnlocked ? "active" : ""}" title="Us (Protected)">
          <span class="desktop-nav-left">${icons.heartRed}<span class="desktop-nav-label">Us</span></span>
          <span style="display:inline-flex;align-items:center;gap:6px;">
            ${hasUsUnseenBadge() ? `<span class="us-nav-dot desktop" aria-hidden="true"></span>` : ""}
            ${!appState.usUnlocked ? `<span class="txt-muted" style="display:inline-flex;opacity:0.7;transform:scale(0.82);">${icons.lock}</span>` : ""}
          </span>
        </button>
        ${
          !hidden.invite
            ? `<button data-act="open-invite" class="desktop-nav-item ${isInviteActive ? "active" : ""}" title="1-Time Invite">
                <span class="desktop-nav-left">${icons.qrScan}<span class="desktop-nav-label">1-Time Invite</span></span>
              </button>`
            : ""
        }
        ${
          !hidden.linked
            ? `<button data-act="open-linked-devices" class="desktop-nav-item ${isLinkedActive ? "active" : ""}" title="Linked Devices">
                <span class="desktop-nav-left">${icons.devices}<span class="desktop-nav-label">Linked Devices</span></span>
                ${linkedCount > 0 ? `<span class="desktop-nav-count">${linkedCount}</span>` : ""}
              </button>`
            : ""
        }
      </div>

      ${
        !hidden.archived || !hidden.starred
          ? `
        <button data-act="toggle-more" class="desktop-more-toggle" title="More">
          <span class="desktop-more-label">More</span>
          <span style="display:inline-flex;transform:rotate(${appState.sidebarMoreOpen ? "90deg" : "0deg"});transition:transform 0.16s ease;">${icons.chevron}</span>
        </button>
        ${
          appState.sidebarMoreOpen
            ? `
          <div class="desktop-nav-group">
            ${
              !hidden.archived
                ? `<button data-act="set-chat-filter" data-filter="archived" class="desktop-nav-item ${isArchivedActive ? "active" : ""}" title="Archived">
                    <span class="desktop-nav-left">${icons.archive}<span class="desktop-nav-label">Archived</span></span>
                    ${archivedCount > 0 ? `<span class="desktop-nav-count">${archivedCount}</span>` : ""}
                  </button>`
                : ""
            }
            ${
              !hidden.starred
                ? `<button data-act="set-chat-filter" data-filter="starred" class="desktop-nav-item ${isStarredActive ? "active" : ""}" title="Starred">
                    <span class="desktop-nav-left">${icons.star}<span class="desktop-nav-label">Starred</span></span>
                    ${starredCount > 0 ? `<span class="desktop-nav-count">${starredCount}</span>` : ""}
                  </button>`
                : ""
            }
          </div>
        `
            : ""
        }
      `
          : ""
      }

      <div class="desktop-sidebar-footer">
        <div class="desktop-sidebar-footer-row">
          <button data-act="open-settings-popup" class="desktop-you-btn ${isSettingsActive ? "active" : ""}" title="${esc(p.displayName || "You")} · Settings" style="flex:1;min-width:0;">
            <span style="display:flex;align-items:center;gap:9px;min-width:0;">
              ${renderAvatar(p, 28)}
              <span class="desktop-you-name" style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.displayName || "You")}</span>
            </span>
          </button>
          <button data-act="toggle-sidebar-footer-menu" class="desktop-dots-btn" title="Sidebar options" aria-label="Sidebar options">
            ${icons.dots}
          </button>

          ${
            appState.sidebarFooterMenuOpen
              ? `
            <div class="sidebar-footer-popover">
              <button data-act="open-edit-sidebar" class="desktop-popover-item">${icons.edit}<span>Edit sidebar</span></button>
              <button data-act="toggle-minimize-sidebar" class="desktop-popover-item">${icons.minimize}<span>${collapsed ? "Expand sidebar" : "Minimize sidebar"}</span></button>
            </div>
          `
              : ""
          }
        </div>
      </div>
    </nav>
  `;
}

function renderLeftRail(isDesktop, opts = {}) {
  const showingCalls = isDesktop && appState.railTab === "calls";
  const showingStarred = isDesktop && appState.railTab === "starred";
  const showingArchived = isDesktop && appState.railTab === "home" && appState.chatFilter === "archived";
  const showingUnread = isDesktop && appState.railTab === "home" && appState.chatFilter === "unread";

  const railTitle = showingCalls
    ? "Calls"
    : showingStarred
      ? "Starred"
      : showingArchived
        ? "Archived"
        : showingUnread
          ? "Unread"
          : "Chats";

  if (isDesktop) {
    const selMode = Boolean(appState.chatListSelectMode);
    const selCount = appState.selectedChatIds.length;
    const favActive = appState.callsFilter === "favorites";
    return `
      <aside class="left-rail">
        <div class="scroll-area rail-scroll">
          ${
            selMode
              ? `
            <div class="desktop-rail-header">
              <button data-act="exit-chat-select" class="d-glass-circle" style="width:auto;padding:0 12px;font-size:12.5px;font-weight:600;">Cancel</button>
              <span style="font-size:13.5px;font-weight:700;">${selCount} Selected</span>
              <button data-act="chat-select-toggle-all" class="d-glass-circle" style="width:auto;padding:0 12px;font-size:12.5px;font-weight:600;color:var(--accent);">All</button>
            </div>
            <h2 class="d-large-rail-title">Select chats</h2>
          `
              : `
            <div class="desktop-rail-header">
              <button data-act="toggle-desktop-menu" class="d-glass-circle" title="More Actions" aria-label="More Actions">${icons.dots}</button>
              <div style="display:flex;align-items:center;gap:8px;">
                ${
                  showingCalls
                    ? `<button data-act="open-call-contact-picker" data-kind="voice" class="d-green-circle" title="New Call" aria-label="New Call">${icons.plus}</button>`
                    : `
                  <button data-act="open-qr-scanner" class="d-glass-circle" title="Scan QR Code" aria-label="Scan QR">${icons.qrScan}</button>
                  <button data-act="open-invite" class="d-green-circle" title="New 1-Time Invite" aria-label="New Chat">${icons.plus}</button>
                `
                }
              </div>
              ${
                appState.desktopMenuOpen
                  ? showingCalls
                    ? `
                  <div class="desktop-popover" style="left:0;">
                    <button data-act="toggle-calls-fav-filter" class="desktop-popover-item">${icons.heart}<span>${favActive ? "Show All Calls" : "Favorites Only"}</span></button>
                    <button data-act="clear-all-call-logs" class="desktop-popover-item" style="color:#f87171;">${icons.trash}<span>Clear Call Log</span></button>
                  </div>
                `
                    : `
                  <div class="desktop-popover" style="left:0;">
                    <button data-act="enter-chat-select" class="desktop-popover-item">${icons.checkCircle}<span>Select chats</span></button>
                    <button data-act="mark-all-chats-read" class="desktop-popover-item">${icons.check2}<span>Mark all as read</span></button>
                    <button data-act="set-chat-filter" data-filter="${showingUnread ? "all" : "unread"}" class="desktop-popover-item">${icons.chatsOutline}<span>${showingUnread ? "Show All Chats" : "Unread Chats"}</span></button>
                    <button data-act="open-qr-scanner" class="desktop-popover-item">${icons.qrScan}<span>Scan QR Code</span></button>
                    <button data-act="open-settings-popup" class="desktop-popover-item">${icons.user}<span>Profile &amp; Settings</span></button>
                  </div>
                `
                  : ""
              }
            </div>
            <h2 class="d-large-rail-title">${railTitle}</h2>
          `
          }

          ${
            showingCalls
              ? `
            <div class="d-calls-quick-grid">
              <button data-act="open-call-contact-picker" data-kind="voice" class="d-calls-quick-btn">
                <span class="d-calls-quick-circle">${icons.phone}</span>
                <span>Call</span>
              </button>
              <button data-act="open-call-contact-picker" data-kind="video" class="d-calls-quick-btn">
                <span class="d-calls-quick-circle">${icons.video}</span>
                <span>Video</span>
              </button>
              <button data-act="open-qr-scanner" class="d-calls-quick-btn">
                <span class="d-calls-quick-circle">${icons.qrScan}</span>
                <span>Scan QR</span>
              </button>
              <button data-act="toggle-calls-fav-filter" class="d-calls-quick-btn ${favActive ? "active" : ""}">
                <span class="d-calls-quick-circle">${icons.heart}</span>
                <span>Favorites</span>
              </button>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin:8px 2px 6px;">
              <span style="font-size:13.5px;font-weight:700;">${favActive ? "Favorites" : "Recent"}</span>
              ${favActive ? `<button data-act="toggle-calls-fav-filter" style="font-size:12px;font-weight:600;color:var(--accent);">Show all</button>` : ""}
            </div>
            <div class="divide-list">${renderCallLogsListHtml()}</div>
          `
              : `
            <div class="desktop-search-box">
              <span class="txt-muted" style="display:inline-flex;">${icons.search}</span>
              <input id="peer-search" type="text" value="${esc(appState.search)}" placeholder="Search" style="flex:1;min-width:0;background:transparent;border:none;outline:none;font-size:13px;" />
            </div>
            <div id="peer-list" class="divide-list">${showingStarred ? renderStarredListHtml() : renderPeerListHtml()}</div>
          `
          }
        </div>
        ${
          selMode
            ? `
          <div class="d-rail-bulk-bar">
            <button data-act="chat-select-mark-read" class="desktop-popover-item" style="width:auto;padding:7px 12px;font-weight:600;" ${selCount ? "" : "disabled"}>Read All</button>
            <span style="font-size:12.5px;font-weight:700;">${selCount} Selected</span>
            <button data-act="chat-select-delete" class="desktop-popover-item" style="width:auto;padding:7px 12px;font-weight:700;color:#f87171;" ${selCount ? "" : "disabled"}>Delete</button>
          </div>
        `
            : ""
        }
      </aside>
    `;
  }

  const selMode = Boolean(appState.chatListSelectMode);
  const selCount = appState.selectedChatIds.length;
  const showingMobileArchived = appState.chatFilter === "archived";

  return `
    <aside class="left-rail">
      <div class="scroll-area rail-scroll">
        ${
          selMode
            ? `
          <div class="m-home-top-actions">
            <button data-act="exit-chat-select" class="m-glass-pill" style="height:46px;padding:0 16px;font-size:14.5px;font-weight:600;">Cancel</button>
            <span id="chat-select-top-lbl" style="font-size:16px;font-weight:700;">${selCount} Selected</span>
            <button data-act="chat-select-toggle-all" class="m-glass-pill" style="height:46px;padding:0 16px;font-size:14px;font-weight:600;color:var(--accent);">All</button>
          </div>
          <h2 class="m-large-page-title">Select chats</h2>
        `
            : showingMobileArchived
              ? `
          <div class="m-home-top-actions">
            <button data-act="set-chat-filter" data-filter="all" class="m-glass-circle m-top-bar-circle" aria-label="Back to Chats">${icons.back}</button>
            <span></span>
          </div>
          <h2 class="m-large-page-title">Archived</h2>
        `
              : `
          <div class="m-home-top-actions" style="position:relative;">
            <button data-act="toggle-chats-menu" class="m-glass-circle m-top-bar-circle" title="More options" aria-label="More options">${icons.dots}</button>
            <div style="display:flex;align-items:center;gap:10px;">
              <button data-act="open-qr-scanner" class="m-glass-circle m-top-bar-circle" title="Scan QR to Add User" aria-label="Scan QR">${icons.qrScan}</button>
              <button data-act="open-invite" class="m-green-circle" title="New 1-Time Invite" aria-label="New chat">${icons.plus}</button>
            </div>
            ${
              appState.chatsMoreMenuOpen
                ? `
              <div class="m-top-dots-menu" role="menu">
                <button data-act="enter-chat-select" class="m-top-dots-item" role="menuitem">
                  <span>${icons.checkCircle}</span>
                  <span>Select chats</span>
                </button>
                <div class="m-top-dots-sep"></div>
                <button data-act="mark-all-chats-read" class="m-top-dots-item" role="menuitem">
                  <span>${icons.check2}</span>
                  <span>Mark all as read</span>
                </button>
              </div>
            `
                : ""
            }
          </div>
          <h2 class="m-large-page-title">Chats</h2>
        `
        }
        <div class="liquid-bar m-home-search-pill">
          <span class="txt-muted" style="position:relative;z-index:2;display:inline-flex;">${icons.search}</span>
          <input id="peer-search" type="text" value="${esc(appState.search)}" placeholder="Search past chats..." style="position:relative;z-index:2;flex:1;min-width:0;background:transparent;border:none;outline:none;font-size:14px;" />
        </div>
        <div id="peer-list" class="divide-list">${renderPeerListHtml()}</div>
      </div>
      ${
        selMode
          ? `
        <div class="m-chat-bulk-bar">
          <button data-act="chat-select-mark-read" class="m-glass-pill" style="height:44px;padding:0 16px;font-size:13.5px;font-weight:600;" ${selCount ? "" : "disabled"}>Read All</button>
          <span id="chat-select-count-lbl" style="font-size:14.5px;font-weight:700;">${selCount} Selected</span>
          <button data-act="chat-select-delete" class="m-glass-pill" style="height:44px;padding:0 18px;font-size:13.5px;font-weight:700;color:#ef4444;" ${selCount ? "" : "disabled"}>Delete</button>
        </div>
      `
          : opts?.omitNav
            ? ""
            : renderBottomBar("home")
      }
    </aside>
  `;
}

function renderCallsPage(isMobile, opts = {}) {
  if (isMobile && appState.callInfoContactId) {
    const allLogs = getNormalizedCallLogs();
    const targetCid = appState.callInfoContactId;
    const contact = getContact(targetCid);
    const filtered = allLogs.filter((l) => l.contactId === targetCid || (!l.contactId && l.name === appState.callInfoName));
    return `
      ${renderCallInfoScreenHtml({
        contactId: targetCid,
        name: appState.callInfoName,
        logs: filtered,
        contact,
        icons,
        esc,
        renderAvatar,
        animClass: appState.mobileAnimPush === "call-info" ? "m-anim-push" : ""
      })}
      ${renderBottomBar("calls")}
    `;
  }

  if (!isMobile) {
    if (appState.callInfoContactId) {
      const allLogs = getNormalizedCallLogs();
      const targetCid = appState.callInfoContactId;
      const contact = getContact(targetCid);
      const filtered = allLogs.filter((l) => l.contactId === targetCid || (!l.contactId && l.name === appState.callInfoName));
      return renderCallInfoScreenHtml({
        contactId: targetCid,
        name: appState.callInfoName,
        logs: filtered,
        contact,
        icons,
        esc,
        renderAvatar,
        animClass: ""
      });
    }
    const isLight = resolveEffectiveLightTheme();
    return `
      <main class="main-pane home-empty-pane chat-pane-themed">
        ${renderWallpaperLayersHtml(appState.vault?.prefs, isLight)}
        <div class="desktop-drag-bar"></div>
        <div class="d-calls-empty-card">
          <div style="font-size:20px;font-weight:700;letter-spacing:-0.015em;">Encrypted Voice &amp; Video Calls</div>
          <div class="txt-muted" style="font-size:13px;margin-top:4px;margin-bottom:18px;">Start an E2EE call or select a recent call on the left to view Call info.</div>
          <div class="m-quick-actions-grid" style="max-width:340px;margin-top:0;">
            <button data-act="open-call-contact-picker" data-kind="voice" class="m-quick-action-btn">
              <span class="m-quick-action-circle">${icons.phone}</span>
              <span>Voice Call</span>
            </button>
            <button data-act="open-call-contact-picker" data-kind="video" class="m-quick-action-btn">
              <span class="m-quick-action-circle">${icons.video}</span>
              <span>Video Call</span>
            </button>
            <button data-act="open-qr-scanner" class="m-quick-action-btn">
              <span class="m-quick-action-circle">${icons.qrScan}</span>
              <span>Scan QR</span>
            </button>
            <button data-act="toggle-calls-fav-filter" class="m-quick-action-btn">
              <span class="m-quick-action-circle">${icons.heart}</span>
              <span>Favorites</span>
            </button>
          </div>
        </div>
      </main>
    `;
  }

  const favActive = appState.callsFilter === "favorites";
  return `
    <main class="main-pane">
      <div class="scroll-area page-scroll">
        <div style="max-width:680px;margin:0 auto;">
          <div class="m-home-top-actions" style="position:relative;">
            <button data-act="toggle-calls-menu" class="m-glass-circle m-top-bar-circle" title="Call options" aria-label="Call options">${icons.dots}</button>
            <button data-act="open-call-contact-picker" data-kind="voice" class="m-green-circle" title="New Call" aria-label="New Call">${icons.plus}</button>
            ${
              appState.callsMoreMenuOpen
                ? `
              <div class="m-top-dots-menu" role="menu">
                <button data-act="toggle-calls-fav-filter" class="m-top-dots-item" role="menuitem">
                  <span>${icons.heart}</span>
                  <span>${favActive ? "Show all calls" : "Favorites only"}</span>
                </button>
                <div class="m-top-dots-sep"></div>
                <button data-act="clear-all-call-logs" class="m-top-dots-item danger" role="menuitem">
                  <span>${icons.trash}</span>
                  <span>Clear call log</span>
                </button>
              </div>
            `
                : ""
            }
          </div>

          <h2 class="m-large-page-title">Calls</h2>

          <div class="m-calls-quick-grid">
            <button data-act="open-call-contact-picker" data-kind="voice" class="m-calls-quick-btn">
              <span class="m-calls-quick-circle">${icons.phone}</span>
              <span>Call</span>
            </button>
            <button data-act="open-call-contact-picker" data-kind="video" class="m-calls-quick-btn">
              <span class="m-calls-quick-circle">${icons.video}</span>
              <span>Video</span>
            </button>
            <button data-act="open-qr-scanner" class="m-calls-quick-btn">
              <span class="m-calls-quick-circle">${icons.qrScan}</span>
              <span>Scan QR</span>
            </button>
            <button data-act="toggle-calls-fav-filter" class="m-calls-quick-btn ${favActive ? "active" : ""}">
              <span class="m-calls-quick-circle">${icons.heart}</span>
              <span>Favorites</span>
            </button>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;margin:14px 2px 6px;">
            <span style="font-size:19px;font-weight:700;letter-spacing:-0.015em;">${favActive ? "Favorites" : "Recent"}</span>
            ${favActive ? `<button data-act="toggle-calls-fav-filter" style="font-size:13px;font-weight:600;color:var(--accent);">Show all</button>` : ""}
          </div>

          <div class="divide-list">${renderCallLogsListHtml()}</div>
        </div>
      </div>
      ${opts?.omitNav ? "" : renderBottomBar("calls")}
    </main>
  `;
}

async function generateInviteLinkAndOpen() {
  const tok = randomToken(20);
  const code = generateShortInviteCode();
  appState.activeInviteToken = tok;
  appState.activeInviteShortCode = code;
  appState.activeInviteLink = `${getPublicWebOrigin()}/#inv=${tok}`;
  await net.openInviteChannel(tok, appState.vault.keys, appState.vault.profile, code);
}

function renderInvitePage(isMobile) {
  const link = appState.activeInviteLink || `${getPublicWebOrigin()}/#inv=generating`;
  const shortCode = appState.activeInviteShortCode || "";
  const qr = appState.activeInviteToken ? renderQrSvg(link, 180) : "";

  return `
    <main class="main-pane">
      <div class="scroll-area page-scroll" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
        ${isMobile ? `<button data-act="nav" data-screen="home" class="liquid-capsule circle-btn" style="position:absolute;top:calc(14px + env(safe-area-inset-top));left:14px;z-index:10;">${icons.back}</button>` : ""}
        <div style="max-width:340px;width:100%;display:flex;flex-direction:column;gap:16px;align-items:center;">
          <div>
            <h2 style="margin:0 0 4px 0;font-size:20px;font-weight:700;">1-Time Private Invite</h2>
            <div class="txt-muted" style="font-size:12px;">Expires right after your friend joins &amp; saves locally</div>
          </div>

          ${
            qr
              ? `
            <div class="liquid-bar" style="border-radius:30px;padding:18px;display:inline-flex;flex-direction:column;align-items:center;gap:12px;">
              <div style="position:relative;z-index:2;padding:10px;border-radius:20px;background:#ffffff;">${qr}</div>
              <div class="txt-muted" style="position:relative;z-index:2;font-size:11px;font-family:monospace;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(link)}</div>
            </div>
            ${
              shortCode
                ? `
              <div class="invite-short-code-box">
                <span class="invite-short-code-txt">${esc(shortCode)}</span>
                <button data-act="copy-invite-code" class="m-glass-circle" style="width:32px;height:32px;" title="Copy 5-char invite code" aria-label="Copy invite code">${icons.copy}</button>
              </div>
            `
                : ""
            }
            <div style="display:flex;gap:10px;width:100%;">
              <button data-act="copy-invite" class="liquid-orb" style="flex:1;padding:11px;border-radius:9999px;font-size:13px;font-weight:600;">Copy Link</button>
              <button data-act="open-qr-scanner" class="liquid-bar liquid-bar-btn" style="padding:11px 16px;border-radius:9999px;font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:6px;"><span style="position:relative;z-index:2;display:inline-flex;">${icons.qrScan}</span><span style="position:relative;z-index:2;">Scan QR</span></button>
              <button data-act="regen-invite" class="liquid-bar liquid-bar-btn" style="padding:11px 14px;border-radius:9999px;font-size:13px;font-weight:600;"><span style="position:relative;z-index:2;">New</span></button>
            </div>
          `
              : `<div style="display:flex;gap:10px;width:100%;">
                  <button data-act="regen-invite" class="liquid-orb" style="flex:1;padding:12px;border-radius:9999px;font-size:13px;font-weight:600;">Generate 1-Time QR</button>
                  <button data-act="open-qr-scanner" class="liquid-bar liquid-bar-btn" style="padding:12px 16px;border-radius:9999px;font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:6px;"><span style="position:relative;z-index:2;display:inline-flex;">${icons.qrScan}</span><span style="position:relative;z-index:2;">Scan QR</span></button>
                </div>`
          }

          <form id="join-invite-form" style="width:100%;display:flex;gap:8px;margin-top:6px;">
            <input id="join-invite-input" type="text" placeholder="Paste invite link or 5-char code..." class="liquid-bar" style="flex:1;min-width:0;padding:10px 14px;border-radius:9999px;font-size:12px;outline:none;" />
            <button type="submit" class="liquid-capsule" style="padding:10px 16px;border-radius:9999px;font-size:12px;font-weight:600;">Pair</button>
          </form>
        </div>
      </div>
    </main>
  `;
}

function renderUsPage(isMobile, opts = {}) {
  if (!appState.vault || !appState.usUnlocked) return renderHomeEmpty();
  const bottomBarHtml = isMobile && !opts?.omitNav ? renderBottomBar("us") : "";
  if (gamesCtrl.uiState.open) {
    const view = gamesCtrl.uiState.view;
    if (view === "play" && gamesCtrl.serverState.activeSession) {
      return renderGamePlayHtml({ ctrl: gamesCtrl, isDesktop: !isMobile, bottomBarHtml, esc, renderAvatar, icons });
    }
    if (view === "lobby" && gamesCtrl.uiState.selectedGameId) {
      return renderGameLobbyHtml({ ctrl: gamesCtrl, isDesktop: !isMobile, bottomBarHtml, esc, renderAvatar, icons });
    }
    if (view === "history") {
      return renderGamesHistoryHtml({ ctrl: gamesCtrl, isDesktop: !isMobile, bottomBarHtml, esc, icons });
    }
    return renderGamesLandingHtml({
      ctrl: gamesCtrl,
      contacts: (appState.vault.contacts || []).filter((c) => !c.blocked && c.ecdsaPubJwk),
      isDesktop: !isMobile,
      bottomBarHtml,
      esc,
      icons
    });
  }
  const us = ensureUsSectionVault();
  const actSess = gamesCtrl.serverState.activeSession;
  const badge =
    actSess?.status === "active"
      ? "Active Game"
      : gamesCtrl.pendingInvite
        ? "Invited!"
        : "";
  return renderUsSectionPageHtml({
    isMobile,
    profile: appState.vault.profile || {},
    us,
    activeTab: appState.usActiveTab || "notes",
    showForm: appState.usShowForm || "",
    bioLabel: chatLockPlatformLabel() || "",
    gamesStatusBadge: badge,
    bottomBarHtml,
    icons,
    esc
  });
}

function renderHomeEmpty() {
  const isLight = resolveEffectiveLightTheme();
  return `
    <main class="main-pane home-empty-pane chat-pane-themed">
      ${renderWallpaperLayersHtml(appState.vault?.prefs, isLight)}
      <div class="desktop-drag-bar"></div>
      <div class="home-empty-badge">
        <div>${icons.veilMark}</div>
        <div style="font-size:24px;font-weight:700;letter-spacing:-0.02em;">Hussh</div>
        <div style="font-size:12px;">Version ${esc(APP_VERSION)}</div>
      </div>
      <div class="home-empty-footer chat-e2ee-pill">
        ${icons.lock}
        <span>Your personal messages are <strong style="color:var(--accent);font-weight:600;">end-to-end encrypted</strong></span>
      </div>
    </main>
  `;
}

function renderBubbleHtml(m, searchQuery = "", inlineMetaHtml = "") {
  if (m.deleted) {
    return `<div style="font-style:italic;opacity:0.65;">🚫 ${esc(m.text)}</div>`;
  }
  const q = String(searchQuery || "").trim();
  let out = "";
  if (m.forwarded) {
    out += `<div style="font-size:11px;opacity:0.7;display:flex;align-items:center;gap:4px;margin-bottom:4px;">${icons.forward}<span>Forwarded</span></div>`;
  }
  if (m.replyTo) {
    out += `
      <div ${m.replyTo.id ? `data-act="jump-reply-msg" data-target-id="${esc(m.replyTo.id)}"` : ""} class="reply-quote-box">
        <div style="font-weight:600;color:var(--accent);">${esc(m.replyTo.sender)}</div>
        <div style="opacity:0.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${highlightSearchTextHtml(m.replyTo.preview, q)}</div>
      </div>
    `;
  }
  if (m.deferredMedia) {
    const dm = m.deferredMedia;
    const sizeText = dm.size ? ` · ${dm.size}` : "";
    if (dm.type === "doc") {
      out += `
        <button type="button" data-act="download-deferred-media" data-id="${esc(m.id)}" class="deferred-doc-btn" style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:rgba(0,0,0,0.22);width:100%;text-align:left;">
          <div class="liquid-capsule" style="width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0;">${esc((dm.ext || "DOC").slice(0, 4))}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(dm.name || "Document")}</div>
            <div style="font-size:11px;opacity:0.8;color:var(--accent);">${icons.download} Tap to download${esc(sizeText)}</div>
          </div>
        </button>
      `;
    } else {
      const prevSrc = m.mediaPreview || "";
      out += `
        <div class="chat-media-frame deferred-media-frame" data-act="download-deferred-media" data-id="${esc(m.id)}">
          ${prevSrc ? `<img class="chat-photo deferred-media-blur" src="${esc(prevSrc)}" alt="${dm.type === "video" ? "Video" : "Photo"}" />` : `<div class="deferred-media-placeholder"></div>`}
          <button type="button" data-act="download-deferred-media" data-id="${esc(m.id)}" class="deferred-download-pill">
            ${icons.download}
            <span>${dm.type === "video" ? "Video" : "Photo"}${esc(sizeText)}</span>
          </button>
          ${inlineMetaHtml || ""}
        </div>
      `;
    }
  } else if (m.viewOnce) {
    if (m.me) {
      out += `<div class="view-once-btn">${icons.viewOnce}<span>View once · ${m.video ? "Video" : "Photo"}</span></div>`;
    } else if (m.viewOnceOpened) {
      out += `<div class="view-once-btn" style="opacity:0.55;">${icons.viewOnce}<span>Opened</span></div>`;
    } else {
      out += `<button data-act="open-view-once" data-id="${esc(m.id)}" class="view-once-btn">${icons.viewOnce}<span>${m.video ? "Video" : "Photo"} · Tap to view</span></button>`;
    }
  } else if (m.video) {
    if (typeof m.video.src === "string" && m.video.src.startsWith("data:image/")) {
      const isMissing = Boolean(appState.missingMediaByMsgId?.[m.id]);
      const imgSrc = resolvedMediaCache.get(m.id) || m.video.src || m.mediaPreview || "";
      out += `
        <div class="chat-media-frame ${isMissing ? "media-missing-blur" : ""}" data-act="view-photo" data-id="${esc(m.id)}" data-src="${esc(imgSrc)}">
          <img class="chat-photo" src="${esc(imgSrc)}" alt="Photo" />
          ${isMissing ? `<span class="media-missing-badge">Removed from gallery</span>` : ""}
          ${inlineMetaHtml || ""}
        </div>
      `;
    } else {
      const isMissing = Boolean(appState.missingMediaByMsgId?.[m.id]);
      const fCss = camFilterCss(m.video.filter || "none");
      const rawVid = resolvedMediaCache.get(m.id) || m.video.src || "";
      const vidSrc = !isMissing && rawVid ? ensurePlayableMediaUrl(rawVid) : "";
      const thumbPoster = m.video.poster || m.mediaPreview || TRANSPARENT_VIDEO_POSTER;
      if (m.video.isVideoNote) {
        out += `<video class="chat-video-note ${isMissing ? "media-missing-blur" : ""}" controls playsinline webkit-playsinline preload="metadata" ${m.video.muted ? "muted" : ""} src="${esc(vidSrc)}" poster="${esc(thumbPoster)}" style="filter:${fCss};"></video>`;
      } else if (m.video.asGif) {
        out += `
          <div class="chat-media-frame ${isMissing ? "media-missing-blur" : ""}" data-act="open-media-video" data-id="${esc(m.id)}">
            ${vidSrc
              ? `<video class="chat-video-thumb" autoplay loop muted playsinline webkit-playsinline preload="auto" poster="${esc(thumbPoster)}" src="${esc(vidSrc)}" style="filter:${fCss};"></video>`
              : `<img class="chat-photo" src="${esc(thumbPoster)}" alt="GIF" />`}
            <span style="position:absolute;top:8px;left:8px;padding:2px 8px;border-radius:9999px;background:rgba(0,0,0,0.58);color:#fff;font-size:10px;font-weight:700;backdrop-filter:blur(6px);">GIF</span>
            ${inlineMetaHtml || ""}
          </div>
        `;
      } else {
        out += `
          <div class="chat-video-card ${isMissing ? "media-missing-blur" : ""}" data-act="open-media-video" data-id="${esc(m.id)}" role="button" aria-label="Play video">
            ${vidSrc
              ? `<video class="chat-video-thumb" muted playsinline webkit-playsinline preload="auto" poster="${esc(thumbPoster)}" src="${esc(vidSrc)}#t=0.05" style="filter:${fCss};"></video>`
              : `<img class="chat-photo chat-video-thumb" src="${esc(thumbPoster)}" alt="Video" style="filter:${fCss};" />`}
            <span class="chat-video-play-btn" aria-hidden="true">${icons.play}</span>
            ${inlineMetaHtml || ""}
          </div>
        `;
      }
    }
  } else if (m.photo || m.localMediaRef?.type === "photo") {
    const isMissing = Boolean(appState.missingMediaByMsgId?.[m.id]);
    const imgSrc = resolvedMediaCache.get(m.id) || m.photo || m.mediaPreview || "";
    out += `
      <div class="chat-media-frame ${isMissing ? "media-missing-blur" : ""}" data-act="view-photo" data-id="${esc(m.id)}" data-src="${esc(imgSrc)}">
        <img class="chat-photo" src="${esc(imgSrc)}" alt="Photo" />
        ${inlineMetaHtml || ""}
      </div>
    `;
  }
  if (m.voice) {
    if (!Array.isArray(m.voicePeaks) && m.audioUrl) {
      hydrateVoicePeaksIfNeeded(m);
    }
    const heights = Array.isArray(m.voicePeaks) && m.voicePeaks.length === 32
      ? m.voicePeaks
      : [34, 58, 82, 48, 92, 42, 70, 96, 56, 38, 76, 88, 46, 66, 40, 74, 52, 36, 64, 84, 50, 72, 90, 44, 60, 78, 46, 68, 86, 54, 40, 32];
    const st = voicePlaybackById[m.id] || null;
    const isPlaying = appState.playingVoiceId === m.id;
    const hasProgress = Boolean(st && st.duration > 0 && st.currentTime > 0.04);
    const ratio = hasProgress ? Math.max(0, Math.min(1, st.currentTime / st.duration)) : 0;
    const litIdx = isPlaying || hasProgress ? Math.floor(ratio * heights.length) : -1;
    const activeClock = isPlaying || hasProgress ? formatSecClock(Math.floor(st?.currentTime || 0), true) : esc(m.voice);
    const speedLabel = `${st?.rate || 1}x`;
    const isTranscribing = transcribingVoiceIds.has(m.id);
    const transcriptText = typeof m.voiceTranscript === "string" ? m.voiceTranscript.trim() : "";
    const transcriptLang = m.voiceTranscriptLang && !/^en/i.test(m.voiceTranscriptLang) ? `${m.voiceTranscriptLang.toUpperCase()} → EN` : "English Transcript";

    out += `
      <div class="voice-player-pill" data-voice-msg-id="${esc(m.id)}">
        <button data-act="play-voice-note" data-id="${esc(m.id)}" class="voice-play-btn" title="${isPlaying ? "Pause" : "Play"}">
          <span style="display:inline-flex;transform:scale(0.62);">${isPlaying ? icons.pause : icons.play}</span>
        </button>
        <div class="voice-wave-wrap" data-act="scrub-voice-note" data-id="${esc(m.id)}">
          <div class="voice-wave-bars">
            ${heights
              .map(
                (h, idx) =>
                  `<span class="voice-wave-bar ${idx <= litIdx ? "played" : ""}" style="height:${Math.max(4, Math.round((h / 100) * 22))}px;"></span>`
              )
              .join("")}
          </div>
          ${isPlaying || hasProgress ? `<div class="voice-playhead" style="left:calc(${(ratio * 100).toFixed(2)}% - 1px);"></div>` : ""}
        </div>
        <div class="voice-time-col">
          ${isPlaying || hasProgress ? `<button data-act="cycle-voice-speed" data-id="${esc(m.id)}" class="voice-speed-pill" title="Playback Speed">${speedLabel}</button>` : ""}
          <span class="voice-time-txt" style="font-size:11.5px;font-weight:600;opacity:0.88;white-space:nowrap;font-variant-numeric:tabular-nums;">${activeClock}</span>
        </div>
      </div>
      ${
        m.audioUrl || transcriptText || isTranscribing
          ? `
        <div class="voice-transcribe-wrap">
          ${
            isTranscribing
              ? `<span class="voice-transcribe-btn" style="opacity:0.75;">Transcribing to English...</span>`
              : transcriptText
                ? `
              <div class="voice-transcript-box">
                <div class="voice-transcript-meta">${esc(transcriptLang)}</div>
                <div class="voice-transcript-text">${esc(transcriptText)}</div>
              </div>
            `
                : `<button type="button" data-act="transcribe-voice-note" data-id="${esc(m.id)}" class="voice-transcribe-btn">Transcribe</button>`
          }
        </div>
      `
          : ""
      }
    `;
  }
  if (m.doc) {
    out += `
      <a href="${esc(m.doc.url)}" download="${esc(m.doc.name)}" style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:rgba(0,0,0,0.22);text-decoration:none;">
        <div class="liquid-capsule" style="width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0;">${esc(m.doc.ext.slice(0, 4))}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${highlightSearchTextHtml(m.doc.name, q)}</div>
          <div style="font-size:11px;opacity:0.72;">${esc(m.doc.size)} · ${m.doc.isImageDoc ? "Image as Document" : "Document"} · Save</div>
        </div>
      </a>
    `;
  }
  if (m.location) {
    out += `
      <a href="https://maps.google.com/?q=${encodeURIComponent(m.location.lat + "," + m.location.lng)}" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:rgba(0,0,0,0.22);text-decoration:none;">
        <div class="liquid-orb" style="width:34px;height:34px;border-radius:9999px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${icons.pin}</div>
        <div style="min-width:0;">
          <div style="font-size:12px;font-weight:600;">${highlightSearchTextHtml(m.location.label, q)}</div>
          <div style="font-size:11px;font-family:monospace;opacity:0.75;">${esc(m.location.coords)}</div>
        </div>
      </a>
    `;
  }
  if (m.contactCard) {
    out += `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:14px;background:rgba(0,0,0,0.22);">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          ${renderAvatar({ name: m.contactCard.name }, 32)}
          <div style="min-width:0;">
            <div style="font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${highlightSearchTextHtml(m.contactCard.name, q)}</div>
            <div style="font-size:11px;opacity:0.72;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.contactCard.handle)}</div>
          </div>
        </div>
      </div>
    `;
  }
  if (m.callInfo) {
    const ci = m.callInfo;
    const c = getContact();
    const isVid = ci.kind === "video";
    const isMissed = ci.status === "missed";
    const title = isMissed
      ? `${isVid ? "Missed video call" : "Missed voice call"}`
      : `${isVid ? "Video call" : "Voice call"}`;
    const sub = isMissed ? (ci.dir === "incoming" ? "Tap to call back" : "No answer") : (ci.durationText || "0:00");
    out += `
      <div class="call-log-bubble-card" data-act="start-call" data-id="${esc(c?.id || "")}" data-kind="${esc(ci.kind || "voice")}">
        <span class="call-log-icon-badge" style="color:${isMissed ? "#f87171" : "var(--accent)"};">
          ${isVid ? icons.video : icons.phone}
        </span>
        <span style="min-width:0;flex:1;">
          <span style="display:block;font-size:13.5px;font-weight:600;">${esc(title)}</span>
          <span style="display:block;font-size:11.5px;opacity:0.78;">${esc(sub)}</span>
        </span>
      </div>
    `;
  }
  if (m.text) {
    out += `<div class="bubble-text-body" style="white-space:pre-wrap;">${highlightSearchTextHtml(m.text, q)}</div>`;
  }
  return out;
}

function renderTickHtml(m) {
  if (!m.me || m.deleted || m.callInfo) return "";
  return `<span class="msg-tick" title="${m.status === "seen" ? "Seen" : m.status === "delivered" ? "Delivered" : "Sent"}" style="display:inline-flex;align-items:center;color:${m.status === "seen" ? "#22c55e" : "currentColor"};opacity:${m.status === "seen" ? "1" : "0.72"};">${m.status === "delivered" || m.status === "seen" ? icons.check2 : icons.check1}</span>`;
}

function renderBubbleCardOnlyHtml(m, searchQuery = "") {
  const sel = appState.activeMsgId === m.id;
  const c = getContact();
  const isLight = resolveEffectiveLightTheme();
  const appearance = resolveChatAppearancePrefs(c, appState.vault?.prefs);
  const isMedia = !m.deleted && !m.viewOnce && Boolean((m.photo || m.localMediaRef?.type === "photo" || (m.video && !m.video.isVideoNote)) && !m.voice && !m.doc && !m.location && !m.contactCard && !m.callInfo);
  const isMediaOnly = isMedia && !m.text && !m.replyTo && !m.forwarded;
  const isMediaCaption = isMedia && !isMediaOnly;
  const customBg = m.me ? resolveBubbleBg(appearance.bubbleId, isLight) : "";
  const bubbleTextColor = customBg ? (isLight && appearance.bubbleId === "forest" ? "#111b21" : "#ffffff") : "";
  const bubbleStyle = !isMediaOnly && customBg ? `style="background:${customBg};color:${bubbleTextColor};"` : "";

  const metaInner = `
    ${m.starred && !m.deleted ? `<span style="color:#facc15;display:inline-flex;">${icons.starFill}</span>` : ""}
    ${m.pinnedMsg && !m.deleted ? `<span style="color:var(--accent);display:inline-flex;">${icons.pinChat}</span>` : ""}
    ${m.edited && !m.deleted ? "<span>Edited</span>" : ""}
    <span>${esc(m.time)}</span>
    ${renderTickHtml(m)}
  `;
  const inlineMediaMeta = isMediaOnly ? `<div class="bubble-meta media-float-meta">${metaInner}</div>` : "";
  const bottomMeta = isMediaOnly ? "" : `<div class="bubble-meta ${isMediaCaption ? "media-cap-meta" : ""}">${metaInner}</div>`;
  const q = searchQuery || (appState.chatSearchOpen ? appState.chatSearchQuery : "");
  const isSelectingText = appState.selectingMsgTextId === m.id;

  return `
    <div data-msg-id="${esc(m.id)}" class="bubble ${m.me ? "me" : "peer"} ${isMediaOnly ? "media-only-bubble" : ""} ${isMediaCaption ? "media-caption-bubble" : ""} ${sel ? "selected" : ""} ${isSelectingText ? "is-text-selecting" : ""}" ${bubbleStyle}>
      ${renderBubbleHtml(m, q, inlineMediaMeta)}
      ${bottomMeta}
    </div>
  `;
}

function renderSingleBubbleRowHtml(m, matchIds = null, currentMatchId = null) {
  const dayKey = getChatDayKey(m.ts);
  if (m.system) {
    return `
      <div class="bubble-row system" data-row-id="${esc(m.id)}" data-day-key="${esc(dayKey)}">
        <div class="chat-sys-pill">${esc(m.text)}</div>
      </div>
    `;
  }
  const matches = matchIds || (appState.chatSearchOpen ? getChatSearchMatches(getMsgs(), appState.chatSearchQuery) : []);
  const curId = currentMatchId || (matches.length ? matches[Math.min(appState.chatSearchIdx, matches.length - 1)] : null);
  const isHit = appState.chatSearchOpen && matches.includes(m.id);
  const isCur = isHit && curId === m.id;
  const searchQ = appState.chatSearchOpen ? appState.chatSearchQuery : "";

  const isSelectedMulti = appState.msgSelectMode && appState.selectedMsgIds.includes(m.id);
  const reactions = !m.deleted && Array.isArray(m.reactions) ? m.reactions : [];

  return `
    <div class="bubble-row ${m.me ? "me" : "peer"} ${isHit ? "search-hit" : ""} ${isCur ? "search-current" : ""}" data-row-id="${esc(m.id)}" data-day-key="${esc(dayKey)}">
      ${!appState.msgSelectMode && !m.deleted ? `<span class="m-swipe-reply-badge" aria-hidden="true">${icons.reply}</span>` : ""}
      ${
        appState.msgSelectMode
          ? `<span class="msg-check-circle ${isSelectedMulti ? "checked" : ""}">${isSelectedMulti ? "✓" : ""}</span>`
          : ""
      }
      <div class="bubble-col" style="align-items:${m.me ? "flex-end" : "flex-start"};">
        ${renderBubbleCardOnlyHtml(m, searchQ)}
        ${renderMsgReactionsHtml(reactions)}
      </div>
    </div>
  `;
}

function updateChatScrollFabs() {
  const cs = document.getElementById("chat-stream");
  const topBtn = document.getElementById("chat-scroll-top-btn");
  const botBtn = document.getElementById("chat-scroll-bot-btn");
  if (!cs || !topBtn || !botBtn) return;
  const canScroll = cs.scrollHeight > cs.clientHeight + 24;
  const distFromTop = cs.scrollTop;
  const distFromBottom = cs.scrollHeight - cs.scrollTop - cs.clientHeight;
  topBtn.classList.toggle("hidden", !canScroll || distFromBottom <= 48 || distFromTop <= 24);
  botBtn.classList.toggle("hidden", !canScroll || distFromBottom <= 48);
}

function appendMessageToChatDom(msg) {
  const cs = document.getElementById("chat-stream");
  if (!cs) return false;
  if (cs.querySelector(`[data-row-id="${CSS.escape(msg.id)}"]`)) return true;
  refreshChatDateDividersDom();
  const nextDayKey = getChatDayKey(msg.ts || Date.now());
  const rows = cs.querySelectorAll(".bubble-row[data-day-key]");
  const lastDayKey = rows.length ? rows[rows.length - 1].dataset.dayKey || "" : "";
  if (nextDayKey && nextDayKey !== lastDayKey) {
    cs.insertAdjacentHTML("beforeend", renderDateDividerHtml(msg.ts || Date.now()));
  }
  cs.insertAdjacentHTML("beforeend", renderSingleBubbleRowHtml(msg));
  cs.scrollTop = cs.scrollHeight;
  updateChatScrollFabs();
  return true;
}

function updateMessageRowDom(msg) {
  const row = document.querySelector(`[data-row-id="${CSS.escape(msg.id)}"]`);
  if (!row) return;
  row.outerHTML = renderSingleBubbleRowHtml(msg);
}

function updateMessageTickDom(msg) {
  const bubble = document.querySelector(`[data-msg-id="${CSS.escape(msg.id)}"]`);
  if (!bubble) return;
  const tick = bubble.querySelector(".msg-tick");
  if (tick) tick.outerHTML = renderTickHtml(msg);
}

function updatePeerListItemDom() {
  const pl = document.getElementById("peer-list");
  if (pl && appState.vault) {
    pl.innerHTML =
      window.innerWidth >= 768 && appState.railTab === "starred"
        ? renderStarredListHtml()
        : renderPeerListHtml();
  }
}

const remoteTypingTimers = {};
let localTypingLastSentAt = 0;
let localTypingStopTimer = null;

function setRemoteTypingState(contactId, isTyping) {
  if (!contactId) return;
  if (remoteTypingTimers[contactId]) {
    clearTimeout(remoteTypingTimers[contactId]);
    delete remoteTypingTimers[contactId];
  }
  const changed = Boolean(appState.typingByContact[contactId]) !== Boolean(isTyping);
  appState.typingByContact[contactId] = Boolean(isTyping);
  if (isTyping) {
    remoteTypingTimers[contactId] = setTimeout(() => {
      appState.typingByContact[contactId] = false;
      delete remoteTypingTimers[contactId];
      updateTypingUiDom(contactId);
    }, 4600);
  }
  if (changed) updateTypingUiDom(contactId);
}

function updateTypingUiDom(contactId) {
  updatePeerListItemDom();
  if (appState.screen === "chat" && appState.selectedContactId === contactId) {
    const isTyping = Boolean(appState.typingByContact[contactId]);
    const online = Boolean(appState.onlineByContact[contactId]);
    const c = getContact(contactId);
    const st = document.getElementById("chat-peer-status");
    if (st) {
      st.textContent = isTyping ? "typing..." : (online ? "Online · Direct E2EE" : c?.muted ? "Muted" : "End-to-end encrypted");
      st.style.color = isTyping ? "var(--accent)" : "";
      st.style.fontWeight = isTyping ? "600" : "";
    }
    const mHdrSub = document.getElementById("m-chat-peer-status");
    if (mHdrSub) {
      mHdrSub.textContent = isTyping ? "typing..." : (online ? "Online · E2EE" : c?.muted ? "Muted" : "End-to-end encrypted");
      mHdrSub.style.color = isTyping ? "var(--accent)" : "";
      mHdrSub.style.fontWeight = isTyping ? "600" : "";
    }
    const slot = document.getElementById("m-typing-slot");
    const cs = document.getElementById("chat-stream");
    if (slot) {
      const wasNearBottom = cs ? cs.scrollHeight - cs.scrollTop - cs.clientHeight < 110 : false;
      slot.classList.toggle("visible", isTyping);
      if (cs && isTyping && wasNearBottom) {
        const startAt = performance.now();
        const followScroll = () => {
          cs.scrollTop = cs.scrollHeight;
          if (performance.now() - startAt < 300) requestAnimationFrame(followScroll);
        };
        requestAnimationFrame(followScroll);
      }
    }
  }
}

function sendTypingSignal(isTyping) {
  const c = getContact();
  if (!c || !appState.vault) return;
  net.sendEncrypted(c, {
    kind: "chat-typing",
    typing: Boolean(isTyping),
    senderDeviceId: appState.vault.deviceId,
    senderFingerprint: appState.vault.keys.fingerprint
  }).catch(() => {});
}

function notifyLocalTypingActivity() {
  const c = getContact();
  if (!c || !appState.vault) return;
  const now = Date.now();
  if (now - localTypingLastSentAt > 1800) {
    localTypingLastSentAt = now;
    sendTypingSignal(true);
  }
  if (localTypingStopTimer) clearTimeout(localTypingStopTimer);
  localTypingStopTimer = setTimeout(() => {
    localTypingStopTimer = null;
    localTypingLastSentAt = 0;
    sendTypingSignal(false);
  }, 2600);
}

function stopLocalTypingSignal() {
  if (localTypingStopTimer) {
    clearTimeout(localTypingStopTimer);
    localTypingStopTimer = null;
  }
  if (localTypingLastSentAt > 0) {
    localTypingLastSentAt = 0;
    sendTypingSignal(false);
  }
}

function updateMsgSelectDom() {
  const sel = appState.selectedMsgIds || [];
  document.querySelectorAll("#chat-stream .bubble-row[data-row-id]").forEach((row) => {
    const mid = row.dataset.rowId;
    const checked = sel.includes(mid);
    const circ = row.querySelector(".msg-check-circle");
    if (circ) {
      circ.classList.toggle("checked", checked);
      circ.textContent = checked ? "✓" : "";
    }
  });
  const lbl = document.getElementById("m-select-count-label");
  if (lbl) lbl.textContent = `${sel.length} Selected`;
  const binBtn = document.querySelector('.m-select-bar [data-act="open-delete-msg-sheet"]');
  if (binBtn) binBtn.disabled = sel.length === 0;
  const fwdBtn = document.querySelector('.m-select-bar [data-act="forward-selected"]');
  if (fwdBtn) fwdBtn.disabled = sel.length === 0;
}

function updatePresenceDom(contactId, online) {
  updatePeerListItemDom();
  if (appState.screen === "chat" && appState.selectedContactId === contactId) {
    const isTyping = Boolean(appState.typingByContact[contactId]);
    const st = document.getElementById("chat-peer-status");
    if (st && !isTyping) st.textContent = online ? "Online · Direct E2EE" : "Offline · Saved Locally";
    const mHdrSub = document.getElementById("m-chat-peer-status");
    if (mHdrSub && !isTyping) mHdrSub.textContent = online ? "Online · E2EE" : getContact(contactId)?.muted ? "Muted" : "End-to-end encrypted";
  }
}

function removeMessageRowDom(id) {
  const row = document.querySelector(`[data-row-id="${CSS.escape(id)}"]`);
  if (row) row.remove();
}

function setActiveMsgSelectionDom(id) {
  document.querySelectorAll(".bubble.selected").forEach((el) => el.classList.remove("selected"));
  if (id) {
    const target = document.querySelector(`.bubble[data-msg-id="${CSS.escape(id)}"]`);
    if (target) target.classList.add("selected");
  }
}

function renderChatExtrasHtml(activeMsg) {
  let out = "";
  if (activeMsg) {
    out += `
      <div style="padding:0 14px 6px 14px;">
        <div class="liquid-bar" style="border-radius:9999px;padding:6px 10px;display:flex;align-items:center;justify-content:space-around;gap:4px;">
          ${!activeMsg.deleted ? `<button data-act="reply-msg" data-id="${esc(activeMsg.id)}" style="position:relative;z-index:2;padding:5px 8px;font-size:12px;display:inline-flex;align-items:center;gap:4px;">${icons.reply}<span>Reply</span></button>` : ""}
          ${!activeMsg.deleted ? `<button data-act="star-msg" data-id="${esc(activeMsg.id)}" style="position:relative;z-index:2;padding:5px 8px;font-size:12px;display:inline-flex;align-items:center;gap:4px;color:${activeMsg.starred ? "#facc15" : "inherit"};">${icons.star}<span>${activeMsg.starred ? "Unstar" : "Star"}</span></button>` : ""}
          ${!activeMsg.deleted ? `<button data-act="fwd-msg" data-id="${esc(activeMsg.id)}" style="position:relative;z-index:2;padding:5px 8px;font-size:12px;display:inline-flex;align-items:center;gap:4px;">${icons.forward}<span>Forward</span></button>` : ""}
          ${activeMsg.me && !activeMsg.deleted && activeMsg.text ? `<button data-act="edit-msg" data-id="${esc(activeMsg.id)}" style="position:relative;z-index:2;padding:5px 8px;font-size:12px;display:inline-flex;align-items:center;gap:4px;">${icons.edit}<span>Edit</span></button>` : ""}
          <button data-act="del-me" data-id="${esc(activeMsg.id)}" style="position:relative;z-index:2;padding:5px 8px;font-size:12px;display:inline-flex;align-items:center;gap:4px;color:var(--danger);">${icons.trash}<span>For Me</span></button>
          ${activeMsg.me && !activeMsg.deleted ? `<button data-act="del-all" data-id="${esc(activeMsg.id)}" style="position:relative;z-index:2;padding:5px 8px;font-size:12px;display:inline-flex;align-items:center;gap:4px;color:var(--danger);">${icons.trash}<span>Everyone</span></button>` : ""}
        </div>
      </div>
    `;
  }
  if (appState.replyTo || appState.editingMsgId) {
    out += `
      <div style="padding:0 14px 6px 14px;">
        <div class="liquid-capsule" style="border-radius:16px;padding:8px 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;">
          <div style="min-width:0;">
            <div style="font-weight:600;color:var(--accent);">${appState.editingMsgId ? "Editing message" : `Replying to ${esc(appState.replyTo.sender)}`}</div>
            <div class="txt-muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${appState.editingMsgId ? "Update text below and tap Send" : esc(appState.replyTo.preview)}</div>
          </div>
          <button data-act="cancel-compose-mode" class="liquid-capsule circle-btn" style="width:24px;height:24px;">${icons.close}</button>
        </div>
      </div>
    `;
  }
  return out;
}

function updateChatExtrasDom() {
  const el = document.getElementById("chat-extras");
  const c = getContact();
  if (!el || !c) return false;
  const activeMsg = getMsgs(c.id).find((x) => x.id === appState.activeMsgId);
  setActiveMsgSelectionDom(appState.activeMsgId);
  el.innerHTML = renderChatExtrasHtml(activeMsg);
  if (typeof bindAttachInputEvents === "function") bindAttachInputEvents();
  return true;
}

function renderChatPage(isMobile) {
  const c = getContact();
  if (!c) return renderHomeEmpty();
  const isLight = resolveEffectiveLightTheme();
  const appearance = resolveChatAppearancePrefs(c, appState.vault?.prefs);

  if (c.locked && !appState.lockedChatUnlockedIds[c.id]) {
    const bioLbl = canUseChatLockBiometric() ? chatLockPlatformLabel() : "";
    const unreadCnt = appState.unreadByContact[c.id] || 0;
    const unreadHint = unreadCnt === 1 ? "1 New Message" : unreadCnt > 1 ? `${unreadCnt} New Messages` : "Chat is locked";
    return `
      <main class="main-pane chat-pane-themed">
        ${renderWallpaperLayersHtml(appearance, isLight)}
        ${
          isMobile
            ? `
          <div class="m-chat-float-bar">
            <button data-act="nav" data-screen="home" class="m-glass-circle" aria-label="Back">${icons.back}</button>
            <div class="m-glass-pill m-chat-contact-pill">
              ${renderAvatar(c, 32)}
              <span style="min-width:0;flex:1;text-align:left;">
                <span style="display:block;font-size:14.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.name)}</span>
                <span class="txt-muted" style="display:block;font-size:10.5px;">Locked Chat</span>
              </span>
            </div>
            <span style="width:40px;"></span>
          </div>
        `
            : `
          <header class="chat-header">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              ${renderAvatar(c, 38)}
              <div style="min-width:0;">
                <div style="font-size:15px;font-weight:600;">${esc(c.name)}</div>
                <div class="txt-muted" style="font-size:11px;">Locked Chat</div>
              </div>
            </div>
          </header>
        `
        }
        <div class="chat-stream-stage" style="align-items:center;justify-content:center;padding:24px;">
          <div class="locked-chat-gate-card">
            <div class="locked-chat-gate-ico">${icons.lock}</div>
            <div style="font-size:18px;font-weight:700;">${esc(c.name)}</div>
            <div style="font-size:13px;color:${unreadCnt > 0 ? "var(--accent)" : "var(--muted)"};font-weight:${unreadCnt > 0 ? "600" : "400"};margin-top:4px;">${esc(unreadHint)}</div>
            <div class="txt-muted" style="font-size:12px;margin-top:8px;max-width:260px;line-height:1.4;">Messages stay hidden while locked. Auto-locks on minimize and after 5 minutes of inactivity.</div>
            <button data-act="unlock-locked-chat-btn" data-id="${esc(c.id)}" class="liquid-orb" style="margin-top:16px;padding:11px 22px;border-radius:9999px;font-size:13px;font-weight:700;display:inline-flex;align-items:center;gap:8px;">
              ${icons.lock}<span>${bioLbl ? `Unlock with ${esc(bioLbl)}` : "Unlock Chat"}</span>
            </button>
          </div>
        </div>
      </main>
    `;
  }

  const msgs = getMsgs(c.id);
  const activeMsg = msgs.find((x) => x.id === appState.activeMsgId);
  const hasText = appState.draftText.length > 0;
  const online = Boolean(appState.onlineByContact[c.id]);

  const subAnim = appState.mobileAnimPush === "sub" ? "m-anim-push" : "";
  if (isMobile && appState.mobileSubView === "contact-info") {
    return renderContactInfoScreenHtml({ c, msgs, prefs: appState.vault?.prefs, online, icons, esc, renderAvatar, animClass: subAnim });
  }
  if (isMobile && appState.mobileSubView === "media-vault") {
    return renderMediaVaultScreenHtml({ c, msgs, tab: appState.mediaVaultTab, mediaUrlMap: resolvedMediaCache, icons, esc, animClass: subAnim });
  }
  if (isMobile && appState.mobileSubView === "chat-theme") {
    return renderChatThemeScreenHtml({
      c,
      prefs: appState.vault?.prefs,
      isLight,
      resetMenuOpen: appState.themeResetMenuOpen,
      bubblePickerOpen: appState.bubblePickerOpen,
      icons,
      esc,
      animClass: subAnim
    });
  }
  if (isMobile && appState.mobileSubView === "disappearing") {
    return renderDisappearingScreenHtml({ c, prefs: appState.vault?.prefs, icons, esc, animClass: subAnim });
  }

  const visibleMsgs = appState.starredFilterContactId === c.id ? msgs.filter((m) => m.starred && !m.deleted) : msgs;
  const searchMatches = appState.chatSearchOpen ? getChatSearchMatches(visibleMsgs, appState.chatSearchQuery) : [];
  const safeIdx = searchMatches.length ? Math.max(0, Math.min(appState.chatSearchIdx, searchMatches.length - 1)) : 0;
  const curMatchId = searchMatches[safeIdx] || null;

  let bottomHtml = "";
  if (isMobile && appState.chatSearchOpen) {
    bottomHtml = `
      <div class="m-search-nav-bar">
        <div class="m-glass-pill" style="display:inline-flex;align-items:center;gap:4px;padding:4px 8px;">
          <button data-act="search-prev" class="m-pill-icon-btn" title="Older match" style="transform:rotate(90deg);">${icons.back}</button>
          <button data-act="search-next" class="m-pill-icon-btn" title="Newer match" style="transform:rotate(-90deg);">${icons.back}</button>
        </div>
        <span class="txt-muted" style="font-size:13px;font-weight:600;">${
          appState.chatSearchQuery.trim()
            ? searchMatches.length
              ? `${safeIdx + 1} of ${searchMatches.length}`
              : "No results"
            : "Type to search"
        }</span>
        <button data-act="close-chat-search" class="m-glass-circle" style="width:38px;height:38px;">${icons.close}</button>
      </div>
    `;
  } else if (appState.msgSelectMode) {
    const selCount = appState.selectedMsgIds.length;
    bottomHtml = `
      <div class="m-select-bar">
        <button data-act="open-delete-msg-sheet" data-from-select="1" class="m-glass-circle" style="color:#f87171;" ${selCount ? "" : "disabled"} aria-label="Delete selected">${icons.trash}</button>
        <span id="m-select-count-label" style="font-size:15px;font-weight:700;">${selCount} Selected</span>
        <button data-act="forward-selected" class="m-glass-circle" ${selCount ? "" : "disabled"} aria-label="Forward selected">${icons.forward}</button>
      </div>
    `;
  } else {
    bottomHtml = `
      <div class="composer-area ${isMobile ? "m-composer-mobile" : ""}">
        ${renderInlineAudioComposerHtml({
          hasText,
          audioMode: appState.audioMode || "idle",
          draftText: appState.draftText,
          elapsedSec: appState.voiceElapsedSec,
          previewDurSec: appState.audioPreviewData?.durSec || 0,
          previewPlaying: Boolean(appState.audioPreviewData?.playing),
          levels: appState.audioLiveLevels,
          previewPeaks: appState.audioPreviewData?.peaks || [],
          icons,
          esc
        })}
      </div>
    `;
  }

  const chatPushAnim = appState.mobileAnimPush === "chat" ? "m-anim-push" : "";
  return `
    <main class="main-pane chat-pane-themed ${chatPushAnim}">
      ${renderWallpaperLayersHtml(appearance, isLight)}
      ${
        isMobile
          ? renderMobileChatHeaderHtml({ c, online, icons, esc, renderAvatar, appState })
          : appState.msgSelectMode
            ? `
      <header class="chat-header m-select-header-anim">
        <div class="liquid-capsule" style="display:inline-flex;align-items:center;gap:10px;padding:4px 14px 4px 5px;border-radius:9999px;width:fit-content;max-width:calc(100% - 54px);min-width:0;">
          ${renderAvatar(c, 32)}
          <span style="font-size:14.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.name)}</span>
        </div>
        <button data-act="exit-msg-select" class="liquid-capsule circle-btn" style="width:34px;height:34px;" title="Cancel selection" aria-label="Cancel selection">${icons.close}</button>
      </header>
      `
            : appState.chatSearchOpen
              ? `
      <header class="chat-header d-chat-float-header" style="gap:10px;">
        <div class="d-glass-pill" style="flex:1;min-width:0;height:44px;display:flex;align-items:center;gap:8px;padding:0 15px;">
          <span class="txt-muted" style="display:inline-flex;flex-shrink:0;">${icons.search}</span>
          <input id="in-chat-search-in" type="search" value="${esc(appState.chatSearchQuery || "")}" placeholder="Search messages in chat..." autofocus style="flex:1;min-width:0;background:transparent;border:none;outline:none;font-size:13.5px;" />
        </div>
        <div class="d-glass-pill" style="height:44px;display:inline-flex;align-items:center;gap:4px;padding:0 6px;">
          <span class="txt-muted" style="font-size:12px;font-weight:600;white-space:nowrap;padding:0 8px;">${
            appState.chatSearchQuery.trim()
              ? searchMatches.length
                ? `${safeIdx + 1} of ${searchMatches.length}`
                : "No results"
              : ""
          }</span>
          <button data-act="search-prev" class="d-pill-icon-btn" style="transform:rotate(90deg);" title="Older match">${icons.back}</button>
          <button data-act="search-next" class="d-pill-icon-btn" style="transform:rotate(-90deg);" title="Newer match">${icons.back}</button>
          <button data-act="close-chat-search" class="d-pill-icon-btn" title="Close search">${icons.close}</button>
        </div>
      </header>
      `
              : `
      <header class="chat-header d-chat-float-header">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          <button type="button" data-act="open-desktop-contact-info" data-id="${esc(c.id)}" class="d-glass-pill d-chat-contact-pill" title="View Contact Info">
            ${renderAvatar(c, 32)}
            <span class="d-chat-contact-name">${esc(c.name)}</span>
          </button>
          <button data-act="open-safety" class="d-glass-pill" style="height:36px;padding:0 11px;display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:600;color:${c.verified ? "var(--accent)" : "#f59e0b"};flex-shrink:0;" title="Safety Number">
            ${icons.shield}<span>${c.verified ? "Verified" : "Verify"}</span>
          </button>
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
          <div class="d-glass-pill" style="height:44px;padding:3px 5px;display:inline-flex;align-items:center;gap:2px;">
            <button data-act="open-chat-search" class="d-pill-icon-btn" title="Search Chat">${icons.search}</button>
            ${c.locked ? `<button data-act="lock-chat-now" data-id="${esc(c.id)}" class="d-pill-icon-btn" style="color:var(--accent);" title="Lock Chat Now">${icons.lock}</button>` : ""}
            <button data-act="toggle-pin-chat" data-id="${esc(c.id)}" class="d-pill-icon-btn" style="color:${c.pinned ? "var(--accent)" : "inherit"};" title="${c.pinned ? "Unpin Chat" : "Pin Chat"}">${icons.pinChat}</button>
            <button data-act="toggle-archive-chat" data-id="${esc(c.id)}" class="d-pill-icon-btn" style="color:${c.archived ? "var(--accent)" : "inherit"};" title="${c.archived ? "Unarchive Chat" : "Archive Chat"}">${icons.archive}</button>
          </div>
          <div class="d-glass-pill d-chat-call-pill">
            <button data-act="start-call" data-id="${esc(c.id)}" data-kind="video" class="d-pill-icon-btn" title="Video Call">${icons.video}</button>
            <button data-act="start-call" data-id="${esc(c.id)}" data-kind="voice" class="d-pill-icon-btn" title="Voice Call">${icons.phone}</button>
          </div>
        </div>
      </header>
      `
      }

      ${
        appState.starredFilterContactId === c.id
          ? `<div style="position:relative;z-index:4;padding:6px 14px;display:flex;align-items:center;justify-content:space-between;background:rgba(0,0,0,0.45);backdrop-filter:blur(10px);font-size:12px;"><span>Showing Starred Messages</span><button data-act="clear-starred-filter" style="color:var(--accent);font-weight:700;">Show All</button></div>`
          : ""
      }

      <div class="chat-stream-stage">
        <div id="chat-stream" class="chat-stream" data-act="clear-msg-sel">
          <div style="text-align:center;padding:4px 0 8px 0;">
            <span class="txt-muted chat-e2ee-pill" style="font-size:11px;">End-to-End Encrypted · ECDH + AES-256-GCM</span>
          </div>
          ${(() => {
            let prevDayKey = "";
            return visibleMsgs
              .map((m) => {
                const dk = getChatDayKey(m.ts || Date.now());
                const divHtml = dk && dk !== prevDayKey ? renderDateDividerHtml(m.ts || Date.now()) : "";
                if (dk) prevDayKey = dk;
                return divHtml + renderSingleBubbleRowHtml(m, searchMatches, curMatchId);
              })
              .join("");
          })()}
        </div>

        <div id="chat-bottom-dock" class="chat-bottom-dock">
          <div id="chat-scroll-fabs" class="chat-scroll-fabs">
            <button id="chat-scroll-top-btn" data-act="scroll-chat-top" class="chat-scroll-fab hidden" title="First message" aria-label="Go to first message">${icons.chevronUp}</button>
            <button id="chat-scroll-bot-btn" data-act="scroll-chat-bottom" class="chat-scroll-fab hidden" title="Latest messages" aria-label="Go to latest messages">${icons.chevronDown}</button>
          </div>

          <div id="m-typing-slot" class="m-typing-slot ${appState.typingByContact[c.id] ? "visible" : ""}" aria-live="polite">
            <div class="typing-bubble">
              <span class="typing-dot"></span>
              <span class="typing-dot"></span>
              <span class="typing-dot"></span>
            </div>
          </div>

          <div id="chat-extras">${renderChatExtrasHtml(activeMsg)}</div>

          <div id="chat-bottom-bar">${bottomHtml}</div>
        </div>
      </div>
    </main>
  `;
}

function renderProfileSettingsDetail(hideHeader = false) {
  const p = appState.vault.profile;
  const prefs = appState.vault.prefs;
  const c = getContact();
  const titles = {
    account: "Account",
    privacy: "Privacy",
    chats: "Chats",
    appearance: "Appearance",
    notifications: "Notifications",
    storage: "Storage and data",
    linked: "Linked Devices",
    help: "Help and feedback"
  };

  const toggleBtn = (val, key) => `
    <button data-act="toggle-pref" data-key="${key}" style="width:42px;height:24px;border-radius:9999px;padding:2px;display:inline-flex;align-items:center;justify-content:${val ? "flex-end" : "flex-start"};background:${val ? "var(--accent)" : "var(--liquid-strong)"};transition:all 0.2s;">
      <span style="width:20px;height:20px;border-radius:9999px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></span>
    </button>
  `;

  let body = "";
  if (appState.settingsCat === "account") {
    body = `
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Display Name</div><div class="txt-muted" style="font-size:12px;">${esc(p.displayName)} (${esc(p.username)})</div></div>
        <button data-act="open-edit-profile" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">Edit</button>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Switch / Manage Accounts</div><div class="txt-muted" style="font-size:12px;">Open directly without app lock screen</div></div>
        <button data-act="open-account-switcher" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">Switch</button>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">1-Time Invite QR</div><div class="txt-muted" style="font-size:12px;">Pair with a new friend or device</div></div>
        <button data-act="open-invite" class="liquid-orb" style="padding:6px 14px;border-radius:9999px;font-size:12px;font-weight:600;">Show QR</button>
      </div>
    `;
  } else if (appState.settingsCat === "privacy") {
    const lockedCount = (appState.vault?.contacts || []).filter((x) => x.locked).length;
    const chatBioLbl = chatLockPlatformLabel();
    body = `
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div>
          <div style="font-size:13px;font-weight:600;">Chat Lock (${lockedCount} locked)</div>
          <div class="txt-muted" style="font-size:12px;">Hides messages, shows new message count only &amp; auto-locks on minimize or 5m idle</div>
        </div>
        ${lockedCount > 0 ? `<button data-act="lock-all-chats-now" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;flex-shrink:0;">Lock Now</button>` : ""}
      </div>
      ${
        chatBioLbl && appState.biometricAvailable
          ? `
        <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <div><div style="font-size:13px;font-weight:600;">Unlock Locked Chats with ${esc(chatBioLbl)}</div><div class="txt-muted" style="font-size:12px;">Use ${esc(chatBioLbl)} + custom chat passcode</div></div>
          ${toggleBtn(prefs.chatLockBio !== false, "chatLockBio")}
        </div>
      `
          : ""
      }
      ${
        c
          ? `
        <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <div style="min-width:0;"><div style="font-size:13px;font-weight:600;">Safety Number · ${esc(c.name)}</div><div class="txt-muted" style="font-size:11px;font-family:monospace;margin-top:2px;">${esc(c.safetyNumber)}</div></div>
          <button data-act="toggle-verify" data-id="${esc(c.id)}" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;color:${c.verified ? "var(--accent)" : "#f59e0b"};">${c.verified ? "Verified" : "Verify"}</button>
        </div>
      `
          : ""
      }
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Disappearing Messages</div><div class="txt-muted" style="font-size:12px;">Default auto-delete timer</div></div>
        <button data-act="cycle-pref" data-key="disappearing" data-opts="Off,30s,5m,1h,24h" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">${esc(prefs.disappearing)}</button>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">STUN NAT Traversal</div><div class="txt-muted" style="font-size:12px;">Helps direct P2P calls connect</div></div>
        ${toggleBtn(prefs.stunEnabled, "stunEnabled")}
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Strict P2P-Only Calls</div><div class="txt-muted" style="font-size:12px;">Disable STUN &amp; TURN completely</div></div>
        ${toggleBtn(prefs.p2pOnly, "p2pOnly")}
      </div>
      <div style="padding:14px 0;display:flex;flex-direction:column;gap:8px;">
        <div style="font-size:13px;font-weight:600;">Custom TURN Relay (Optional)</div>
        <input id="turn-url" type="text" value="${esc(prefs.turnUrl)}" placeholder="turn:relay.example.com:3478" class="liquid-bar" style="padding:9px 14px;border-radius:9999px;font-size:12px;outline:none;" />
        <div style="display:flex;gap:8px;">
          <input id="turn-user" type="text" value="${esc(prefs.turnUser)}" placeholder="Username" class="liquid-bar" style="flex:1;min-width:0;padding:9px 14px;border-radius:9999px;font-size:12px;outline:none;" />
          <input id="turn-pass" type="password" value="${esc(prefs.turnPass)}" placeholder="Credential" class="liquid-bar" style="flex:1;min-width:0;padding:9px 14px;border-radius:9999px;font-size:12px;outline:none;" />
          <button data-act="save-turn" class="liquid-orb" style="padding:9px 14px;border-radius:9999px;font-size:12px;font-weight:600;">Save</button>
        </div>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Delete This Profile</div><div class="txt-muted" style="font-size:12px;">Erase local keys &amp; chats</div></div>
        <button data-act="delete-this-profile" style="background:var(--danger);color:#fff;padding:7px 14px;border-radius:9999px;font-size:12px;font-weight:600;">Panic Wipe</button>
      </div>
    `;
  } else if (appState.settingsCat === "appearance") {
    const curTheme = prefs.theme || "system";
    const isLightNow = resolveEffectiveLightTheme();
    const curWp = prefs.chatWallpaper || DEFAULT_CHAT_WALLPAPER_ID;
    const wpTitle = curWp === "custom" && prefs.customWallpaper ? "Custom Photo" : findWallpaperPreset(curWp).name;
    const themeDesc =
      curTheme === "system"
        ? `Matches device (${isSystemLightMode() ? "Light" : "Dark"})`
        : curTheme === "light"
          ? "Light Frost"
          : "Dark Gradient";
    body = `
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div><div style="font-size:13px;font-weight:600;">Theme</div><div class="txt-muted" style="font-size:12px;">${esc(themeDesc)}</div></div>
        <div class="theme-seg-group" role="group" aria-label="Theme mode">
          <button data-act="set-theme" data-theme="system" class="theme-seg-btn ${curTheme === "system" ? "active" : ""}">System</button>
          <button data-act="set-theme" data-theme="dark" class="theme-seg-btn ${curTheme === "dark" ? "active" : ""}">Dark</button>
          <button data-act="set-theme" data-theme="light" class="theme-seg-btn ${curTheme === "light" ? "active" : ""}">Light</button>
        </div>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Chat Text Size</div><div class="txt-muted" style="font-size:12px;">Scales message bubbles</div></div>
        <button data-act="cycle-pref" data-key="textSize" data-opts="Compact,Standard,Large" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">${esc(prefs.textSize)}</button>
      </div>
      <div style="padding:14px 0;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <div><div style="font-size:13px;font-weight:600;">UI Glass Transparency</div><div class="txt-muted" style="font-size:12px;">Adjusts transparency of bars, cards &amp; sheets</div></div>
          <span id="ui-transparency-val" class="liquid-capsule" style="padding:4px 10px;border-radius:9999px;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;">${Math.round(typeof prefs.uiTransparency === "number" ? prefs.uiTransparency : 55)}%</span>
        </div>
        <input id="ui-transparency-range" type="range" min="0" max="100" step="1" value="${Math.round(typeof prefs.uiTransparency === "number" ? prefs.uiTransparency : 55)}" style="width:100%;accent-color:#0a84ff;cursor:pointer;" aria-label="UI Glass Transparency" />
      </div>
      <div style="padding:14px 0;display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <div style="font-size:13px;font-weight:600;">Chat Wallpaper</div>
            <div class="txt-muted" style="font-size:11.5px;">${esc(wpTitle)} · Auto-adapts for Dark &amp; Light</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            ${curWp !== DEFAULT_CHAT_WALLPAPER_ID ? `<button data-act="reset-wallpaper" class="liquid-capsule" style="padding:6px 11px;border-radius:9999px;font-size:11.5px;font-weight:600;">Default</button>` : ""}
            <label class="liquid-orb" style="padding:6px 12px;border-radius:9999px;font-size:11.5px;font-weight:600;display:inline-flex;align-items:center;gap:5px;cursor:pointer;">
              <span>${icons.image}</span>
              <span>Gallery</span>
              <input id="pick-wallpaper" type="file" accept="image/*" class="hidden" />
            </label>
          </div>
        </div>

        <div class="wp-preview-card">
          ${renderWallpaperLayersHtml(prefs, isLightNow)}
          <div class="wp-preview-bubble peer">Encrypted end-to-end 🔒</div>
          <div class="wp-preview-bubble me">Shifts cleanly between Dark &amp; Light!</div>
        </div>

        <div class="wp-cat-bar" role="tablist" aria-label="Wallpaper categories">
          ${WALLPAPER_CATEGORIES.map(
            (cat) => `<button data-act="set-wp-cat" data-cat="${esc(cat.id)}" class="wp-cat-chip ${(appState.wpCategory || "all") === cat.id ? "active" : ""}">${esc(cat.label)}</button>`
          ).join("")}
        </div>

        <div class="wp-grid">
          ${
            prefs.customWallpaper && (appState.wpCategory || "all") === "all"
              ? `
            <button data-act="set-wallpaper" data-id="custom" class="wp-item ${curWp === "custom" ? "active" : ""}">
              <span class="wp-swatch-box" style="background-image:url('${esc(prefs.customWallpaper)}');background-size:cover;background-position:center;"></span>
              <span class="wp-item-label">Gallery</span>
            </button>
          `
              : ""
          }
          ${filterWallpapersByCategory(appState.wpCategory || "all").map(
            (wp) => `
            <button data-act="set-wallpaper" data-id="${esc(wp.id)}" class="wp-item ${curWp === wp.id ? "active" : ""}" title="${esc(wp.name)}">
              ${renderWallpaperSwatchHtml(wp, isLightNow)}
              <span class="wp-item-label">${esc(wp.name)}</span>
            </button>
          `
          ).join("")}
        </div>
      </div>
    `;
  } else if (appState.settingsCat === "notifications") {
    body = `
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">In-App Sounds &amp; Ringtone</div><div class="txt-muted" style="font-size:12px;">Audio chimes for calls and messages</div></div>
        ${toggleBtn(prefs.sounds, "sounds")}
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Notification Previews</div><div class="txt-muted" style="font-size:12px;">Text shown on OS alert banners</div></div>
        <button data-act="cycle-pref" data-key="previews" data-opts="Name & Text,Name Only,Hidden" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">${esc(prefs.previews)}</button>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Desktop / PWA Alerts</div><div class="txt-muted" style="font-size:12px;">Popup alerts when app is in background</div></div>
        ${toggleBtn(prefs.pushAlerts, "pushAlerts")}
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">System Notification Permission</div><div class="txt-muted" style="font-size:12px;">Required for OS lock-screen popups</div></div>
        <button data-act="req-notif-perm" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">${esc(appState.nativeNotifPerm || "default")}</button>
      </div>
    `;
  } else if (appState.settingsCat === "chats") {
    const curWpId = prefs.chatWallpaper || DEFAULT_CHAT_WALLPAPER_ID;
    const wpLabel = curWpId === "custom" && prefs.customWallpaper ? "Custom Gallery Photo" : findWallpaperPreset(curWpId).name;
    body = `
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Chat Wallpaper</div><div class="txt-muted" style="font-size:12px;">${esc(wpLabel)}</div></div>
        <button data-act="open-settings-cat" data-cat="appearance" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">Change</button>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Disappearing Messages</div><div class="txt-muted" style="font-size:12px;">Default auto-delete timer</div></div>
        <button data-act="cycle-pref" data-key="disappearing" data-opts="Off,30s,5m,1h,24h" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">${esc(prefs.disappearing)}</button>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Read Receipts</div><div class="txt-muted" style="font-size:12px;">Show blue/green checkmarks when read</div></div>
        ${toggleBtn(prefs.readReceipts !== false, "readReceipts")}
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Encrypted .veilvault Backup</div><div class="txt-muted" style="font-size:12px;">Export full local encrypted vault</div></div>
        <button data-act="export-vault" class="liquid-orb" style="padding:7px 14px;border-radius:9999px;font-size:12px;font-weight:600;">Export</button>
      </div>
    `;
  } else if (appState.settingsCat === "linked") {
    const devices = appState.vault.linkedDevices || [];
    const onlineSet = new Set(appState.syncOnlinePeers || []);
    const formatPlatformTitle = (plat) => {
      const p = String(plat || "").toLowerCase();
      if (p.includes("mac") || p.includes("darwin")) return "macOS";
      if (p.includes("ios") || p.includes("iphone") || p.includes("ipad")) return "iOS";
      if (p.includes("android")) return "Android";
      if (p.includes("win")) return "Windows";
      if (p.includes("linux")) return "Linux";
      return plat ? esc(plat) : "Web";
    };
    const renderDeviceIconSvg = (plat, size = 22) => {
      const p = String(plat || "").toLowerCase();
      if (p.includes("mac") || p.includes("darwin")) {
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12.5 3c-.9 4-.9 8.5-.2 12H14"/><path d="M12.2 15c.2 2 .6 4.2 1.2 6"/><line x1="8" y1="8.5" x2="8" y2="10"/><line x1="16" y1="8.5" x2="16" y2="10"/><path d="M7.5 14.2c1.4 1.5 3 2.1 4.6 2.1 1.7 0 3.3-.6 4.4-2"/></svg>`;
      }
      if (p.includes("ios") || p.includes("android") || p.includes("iphone")) {
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`;
      }
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/></svg>`;
    };
    const formatDeviceActivity = (d, isOnline) => {
      if (isOnline) return "Active now · Syncing";
      const ts = d.lastSeenAt || d.linkedAt;
      if (!ts) return "Synced";
      try {
        const dt = new Date(ts);
        const sameDay = dt.toDateString() === new Date().toDateString();
        const tStr = dt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        return sameDay ? `Last active today at ${tStr}` : `Last active ${dt.toLocaleDateString()}`;
      } catch {
        return "Synced";
      }
    };

    const detailDev = appState.linkedDeviceDetailId
      ? devices.find((d) => d.id === appState.linkedDeviceDetailId) || null
      : null;
    if (!detailDev) appState.linkedDeviceDetailId = null;

    if (detailDev) {
      const isOnline = onlineSet.has(`sync_${detailDev.id}`);
      const activityTxt = formatDeviceActivity(detailDev, isOnline);
      const platTxt = formatPlatformTitle(detailDev.platform);
      body = `
        <div class="ld-wrap">
          <div style="display:flex;justify-content:center;padding:8px 0 6px 0;">
            <div class="ld-detail-hero-ico">${renderDeviceIconSvg(detailDev.platform, 36)}</div>
          </div>

          <div class="ld-section-lbl">Device name</div>
          <div class="wa-card-group" style="margin-bottom:14px;">
            <div class="wa-card-row" style="cursor:default;">
              <span style="font-size:15px;font-weight:500;">${esc(detailDev.name || platTxt)}</span>
            </div>
          </div>

          <div class="wa-card-group" style="margin-bottom:16px;">
            <button data-act="sync-device-now" data-id="${esc(detailDev.id)}" class="wa-card-row">
              <span class="wa-card-row-l">
                <span class="wa-card-row-ico">${icons.sync}</span>
                <span>
                  <span style="display:block;font-size:15px;font-weight:500;">Chat history</span>
                  <span class="txt-muted" style="display:block;font-size:12.5px;margin-top:2px;">${isOnline ? "Live E2EE messages synced now." : "Messages synced automatically when online."}</span>
                </span>
              </span>
              <span class="txt-muted">${icons.chevron}</span>
            </button>
          </div>

          <div class="ld-section-lbl">Device status</div>
          <div class="wa-card-group" style="margin-bottom:18px;">
            <div class="wa-card-row" style="cursor:default;">
              <span style="font-size:15px;">Activity</span>
              <span style="font-size:13.5px;color:${isOnline ? "#22c55e" : "var(--muted)"};text-align:right;">${esc(activityTxt)}</span>
            </div>
            <div class="wa-card-row" style="cursor:default;">
              <span style="font-size:15px;">Platform</span>
              <span class="txt-muted" style="font-size:14px;">${platTxt}</span>
            </div>
            <div class="wa-card-row" style="cursor:default;">
              <span style="font-size:15px;">Connection</span>
              <span class="txt-muted" style="font-size:14px;">${detailDev.role === "primary" ? "Primary Device" : "End-to-End Linked"}</span>
            </div>
          </div>

          <div class="wa-card-group" style="margin-bottom:10px;">
            <button data-act="unlink-device" data-id="${esc(detailDev.id)}" class="wa-card-row" style="justify-content:center;color:#ef4444;font-weight:600;">
              <span>Log out</span>
            </button>
          </div>
        </div>
      `;
    } else {
      body = `
        <div class="ld-wrap">
          <div class="wa-card-group ld-hero-card">
            <div class="ld-hero-illus" aria-hidden="true">
              <svg width="168" height="92" viewBox="0 0 168 92" fill="none">
                <rect x="16" y="14" width="38" height="66" rx="8" fill="#d9fdd3" stroke="#0b141a" stroke-width="2.4"/>
                <circle cx="35" cy="21" r="1.8" fill="#0b141a"/>
                <rect x="29" y="72" width="12" height="3" rx="1.5" fill="#0b141a"/>
                <path d="M96 14 L144 36 L124 72 L76 50 Z" fill="#25d366" stroke="#0b141a" stroke-width="2.4" stroke-linejoin="round"/>
                <path d="M76 50 L124 72 L106 84 L58 62 Z" fill="#1eb858" stroke="#0b141a" stroke-width="2.4" stroke-linejoin="round"/>
                <rect x="40" y="29" width="26" height="20" rx="6" fill="#ffffff" stroke="#0b141a" stroke-width="2.2"/>
                <line x1="46" y1="36" x2="60" y2="36" stroke="#0b141a" stroke-width="2" stroke-linecap="round"/>
                <line x1="46" y1="42" x2="56" y2="42" stroke="#0b141a" stroke-width="2" stroke-linecap="round"/>
                <rect x="70" y="24" width="30" height="22" rx="8" fill="#ffffff" stroke="#0b141a" stroke-width="2.2"/>
                <path d="M85 40.5c-4.2-2.9-6.5-5.2-6.5-8.1a3.6 3.6 0 0 1 6.5-2.1 3.6 3.6 0 0 1 6.5 2.1c0 2.9-2.3 5.2-6.5 8.1Z" fill="#00a884"/>
                <rect x="104" y="29" width="24" height="20" rx="6" fill="#ffffff" stroke="#0b141a" stroke-width="2.2"/>
                <path d="M111 40c2-4 8-4 8 0s-4 4-6 1" stroke="#0b141a" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <div style="font-size:13.5px;line-height:1.45;color:var(--muted);text-align:center;">
              You can link other devices to this account. <button data-act="toggle-ld-learn-more" style="color:#22c55e;font-weight:600;">Learn more</button>
            </div>
            ${
              appState.linkedLearnMoreOpen
                ? `<div class="txt-muted" style="font-size:12px;line-height:1.45;text-align:center;background:rgba(34,197,94,0.1);border:1px solid rgba(34,197,94,0.22);padding:8px 12px;border-radius:12px;">
                    All messages and edits sync end-to-end encrypted directly between your linked devices and stay up to date automatically.
                  </div>`
                : ""
            }
            <button data-act="open-link-device-qr" class="ld-primary-btn">Link a device</button>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;padding:0 6px;">
            <span class="ld-section-lbl" style="padding:0;">Linked devices</span>
            <button data-act="sync-now" style="font-size:12px;font-weight:600;color:#22c55e;display:inline-flex;align-items:center;gap:4px;">${icons.sync}<span>Sync now</span></button>
          </div>

          <div class="wa-card-group" style="margin-top:8px;margin-bottom:6px;">
            ${
              devices.length === 0
                ? `<div class="wa-card-row" style="cursor:default;justify-content:center;"><span class="txt-muted" style="font-size:13.5px;">No other devices linked yet</span></div>`
                : devices
                    .map((d) => {
                      const isOnline = onlineSet.has(`sync_${d.id}`);
                      const activityTxt = formatDeviceActivity(d, isOnline);
                      return `
                        <button data-act="open-linked-device-detail" data-id="${esc(d.id)}" class="wa-card-row">
                          <span class="wa-card-row-l">
                            <span class="ld-list-ico">${renderDeviceIconSvg(d.platform, 22)}</span>
                            <span style="min-width:0;">
                              <span style="display:block;font-size:15.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(d.name || formatPlatformTitle(d.platform))}</span>
                              <span style="display:block;font-size:12.5px;color:${isOnline ? "#22c55e" : "var(--muted)"};margin-top:2px;">${esc(activityTxt)}</span>
                            </span>
                          </span>
                          <span class="txt-muted">${icons.chevron}</span>
                        </button>
                      `;
                    })
                    .join("")
            }
          </div>
          <div class="txt-muted" style="font-size:12.5px;padding:2px 6px 14px 6px;">Tap a device to view details or log out.</div>

          <div class="ld-section-lbl">This device</div>
          <div class="wa-card-group" style="margin-bottom:18px;">
            <div class="wa-card-row" style="cursor:default;">
              <span class="wa-card-row-l">
                <span class="ld-list-ico" style="color:var(--accent);">${renderDeviceIconSvg(appState.vault.devicePlatform || getPlatformChannel(), 22)}</span>
                <span>
                  <span style="display:block;font-size:15px;font-weight:600;">${esc(appState.vault.deviceName || getFriendlyDeviceLabel())}</span>
                  <span class="txt-muted" style="display:block;font-size:12.5px;margin-top:2px;">${formatPlatformTitle(appState.vault.devicePlatform || getPlatformChannel())} · ${appState.vault.deviceRole === "linked" ? "Linked Device" : "Primary Device"}</span>
                </span>
              </span>
              <span style="font-size:12px;color:#22c55e;font-weight:600;">Active</span>
            </div>
          </div>

          <div style="text-align:center;font-size:12px;color:var(--muted);line-height:1.5;padding:4px 12px 16px 12px;display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;">
            <span style="display:inline-flex;opacity:0.75;transform:scale(0.82);">${icons.lock}</span>
            <span>Your personal messages are <strong style="color:#22c55e;font-weight:600;">end-to-end encrypted</strong> on all of your devices.</span>
          </div>
        </div>
      `;
    }
  } else if (appState.settingsCat === "help") {
    body = `
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Hussh Version</div><div class="txt-muted" style="font-size:12px;">Zero-storage E2EE (${esc(appState.otaInfo.platform)})</div></div>
        <span style="font-size:12px;font-family:monospace;">${esc(APP_VERSION)}</span>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Identity Fingerprint</div><div class="txt-muted" style="font-size:12px;">ECDH / ECDSA P-256</div></div>
        <span style="font-size:12px;font-family:monospace;color:var(--accent);">${esc(appState.vault.keys?.fingerprint || "")}</span>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">End-to-End Encryption</div><div class="txt-muted" style="font-size:12px;">HKDF-SHA256 + AES-256-GCM + DTLS-SRTP</div></div>
        <span style="font-size:12px;color:var(--accent);">Active</span>
      </div>
    `;
  } else if (appState.settingsCat === "storage") {
    const approxBytes = new Blob([JSON.stringify(appState.vault)]).size;
    body = `
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">On-Device Vault Size</div><div class="txt-muted" style="font-size:12px;">0 bytes stored on Cloudflare</div></div>
        <span style="font-size:12px;font-family:monospace;color:var(--accent);">${formatBytes(approxBytes)}</span>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Photos Auto-Download</div><div class="txt-muted" style="font-size:12px;">Save incoming photos automatically</div></div>
        <button data-act="cycle-pref" data-key="autoMediaPhotos" data-opts="Wi-Fi Only,Always,Never" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">${esc(resolveAutoMediaPref("autoMediaPhotos", prefs))}</button>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Videos Auto-Download</div><div class="txt-muted" style="font-size:12px;">Save incoming videos automatically</div></div>
        <button data-act="cycle-pref" data-key="autoMediaVideos" data-opts="Wi-Fi Only,Always,Never" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">${esc(resolveAutoMediaPref("autoMediaVideos", prefs))}</button>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Documents Auto-Download</div><div class="txt-muted" style="font-size:12px;">Save incoming files automatically</div></div>
        <button data-act="cycle-pref" data-key="autoMediaDocs" data-opts="Wi-Fi Only,Always,Never" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">${esc(resolveAutoMediaPref("autoMediaDocs", prefs))}</button>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Encrypted .veilvault Backup</div><div class="txt-muted" style="font-size:12px;">Move chats across iOS, Android, Mac, Win</div></div>
        <button data-act="export-vault" class="liquid-orb" style="padding:7px 14px;border-radius:9999px;font-size:12px;font-weight:600;">Export</button>
      </div>
      <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <div><div style="font-size:13px;font-weight:600;">Clear Media Cache</div><div class="txt-muted" style="font-size:12px;">Keeps text chats intact</div></div>
        <button data-act="clear-media" class="liquid-capsule" style="padding:7px 14px;border-radius:9999px;font-size:12px;">Clear Media</button>
      </div>
      ${
        canManageDesktopMediaFolder()
          ? `
        <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <div style="min-width:0;flex:1;">
            <div style="font-size:13px;font-weight:600;">Media Download Folder</div>
            <div class="txt-muted" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(appState.mediaSaveDir || "~/Downloads/Hussh")}">${esc(appState.mediaSaveDir || "Downloads / Hussh")}</div>
          </div>
          <button data-act="pick-media-save-dir" class="liquid-capsule" style="padding:7px 14px;border-radius:9999px;font-size:12px;flex-shrink:0;">Choose Folder</button>
        </div>
      `
          : ""
      }
      ${
        isStandaloneApp()
          ? `
        <div style="padding:14px 0;display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <div>
            <div style="font-size:13px;font-weight:600;">Platform Auto-Updates</div>
            <div class="txt-muted" style="font-size:12px;">Channel: ${esc(appState.otaInfo.platform)} · ${appState.otaInfo.version ? `v${esc(APP_VERSION)} (OTA ${esc(String(appState.otaInfo.version).slice(-6))})` : `Bundled v${esc(APP_VERSION)}`}</div>
          </div>
          <button data-act="check-ota-now" class="liquid-capsule" style="padding:7px 14px;border-radius:9999px;font-size:12px;">${appState.otaInfo.checking ? "Checking..." : "Check Now"}</button>
        </div>
      `
          : ""
      }
    `;
  }

  return `
    <div>
      ${
        hideHeader
          ? ""
          : `<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
               <button data-act="settings-back" class="liquid-capsule circle-btn" style="width:32px;height:32px;">${icons.back}</button>
               <div style="font-size:15px;font-weight:600;">${titles[appState.settingsCat] || "Settings"}</div>
             </div>`
      }
      <div class="divide-list">${body}</div>
    </div>
  `;
}

function renderEditProfileFormHtml() {
  const p = appState.vault.profile;
  return `
    <form id="edit-profile-form" style="display:flex;flex-direction:column;gap:14px;padding-top:4px;">
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <button type="button" data-act="cancel-edit-profile" class="liquid-capsule" style="padding:6px 14px;border-radius:9999px;font-size:12px;">Cancel</button>
        <span style="font-size:13px;font-weight:600;">Edit Profile</span>
        <button type="submit" class="liquid-orb" style="padding:6px 16px;border-radius:9999px;font-size:12px;font-weight:600;">Save</button>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
        ${renderHeroAvatar(84)}
        <label class="liquid-bar liquid-bar-btn" style="padding:7px 14px;border-radius:9999px;font-size:12px;cursor:pointer;">
          <span style="position:relative;z-index:2;">Change Profile Picture</span>
          <input id="pick-avatar" type="file" accept="image/*" class="hidden" />
        </label>
      </div>
      <div>
        <div class="txt-muted" style="font-size:12px;margin-bottom:4px;">Display Name</div>
        <input id="ep-name" type="text" value="${esc(p.displayName)}" required class="liquid-bar" style="width:100%;padding:10px 14px;border-radius:9999px;font-size:13px;outline:none;" />
      </div>
      <div>
        <div class="txt-muted" style="font-size:12px;margin-bottom:4px;">Username</div>
        <input id="ep-user" type="text" value="${esc(p.username)}" required class="liquid-bar" style="width:100%;padding:10px 14px;border-radius:9999px;font-size:13px;outline:none;" />
      </div>
      <div>
        <div class="txt-muted" style="font-size:12px;margin-bottom:4px;">Status Thought</div>
        <input id="ep-status" type="text" value="${esc(p.statusNote)}" class="liquid-bar" style="width:100%;padding:10px 14px;border-radius:9999px;font-size:13px;outline:none;" />
      </div>
    </form>
  `;
}

function renderProfilePage(isMobile, opts = {}) {
  const p = appState.vault.profile;
  const linkedCount = (appState.vault.linkedDevices || []).length;
  const starredCount = getStarredMessages().length;
  const q = (appState.profileSearchQuery || "").trim().toLowerCase();
  const isSubView = Boolean(appState.sharingProfile || appState.editingProfile || appState.settingsCat);

  const subTitleMap = {
    linked: "Linked devices",
    account: "Account",
    privacy: "Privacy",
    chats: "Chats",
    appearance: "Appearance",
    notifications: "Notifications",
    storage: "Storage and data",
    linked: "Linked devices",
    help: "Help and feedback"
  };

  let topTitle = p.displayName;
  if (appState.editingProfile) topTitle = "Edit profile";
  else if (appState.sharingProfile) topTitle = "My QR code";
  else if (appState.settingsCat === "linked" && appState.linkedDeviceDetailId) topTitle = "Device info";
  else if (appState.settingsCat) topTitle = subTitleMap[appState.settingsCat] || "Settings";

  let contentHtml = "";
  if (appState.sharingProfile) {
    const link = appState.activeInviteLink || `${getPublicWebOrigin()}/#inv=${appState.activeInviteToken || ""}`;
    const qr = appState.activeInviteToken ? renderQrSvg(link, 180) : "";
    contentHtml = `
      <div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:14px;padding-top:12px;">
        <div class="wa-card-group" style="padding:20px;display:inline-flex;flex-direction:column;align-items:center;gap:12px;">
          <div style="padding:10px;border-radius:20px;background:#ffffff;">${qr}</div>
          <div style="font-size:15px;font-weight:700;">${esc(p.displayName)} <span class="txt-muted" style="font-weight:400;font-size:13px;">${esc(p.username)}</span></div>
          <div class="txt-muted" style="font-size:11px;font-family:monospace;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(link)}</div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
          <button data-act="copy-invite" class="liquid-orb" style="padding:10px 18px;border-radius:9999px;font-size:12.5px;font-weight:600;">Copy Invite Link</button>
          <button data-act="open-qr-scanner" class="liquid-bar liquid-bar-btn" style="padding:10px 16px;border-radius:9999px;font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;gap:6px;"><span style="position:relative;z-index:2;display:inline-flex;">${icons.qrScan}</span><span style="position:relative;z-index:2;">Scan QR</span></button>
        </div>
      </div>
    `;
  } else if (appState.editingProfile) {
    contentHtml = `<div class="wa-card-group" style="padding:16px;">${renderEditProfileFormHtml()}</div>`;
  } else if (appState.settingsCat === "linked") {
    contentHtml = renderProfileSettingsDetail(true);
  } else if (appState.settingsCat) {
    contentHtml = `<div class="wa-card-group" style="padding:4px 16px;">${renderProfileSettingsDetail(true)}</div>`;
  } else {
    const match = (label) => !q || label.toLowerCase().includes(q);
    const renderGroup = (rows) => {
      const vis = rows.filter((r) => match(r.label));
      if (vis.length === 0) return "";
      return `
        <div class="wa-card-group">
          ${vis
            .map(
              (r) => `
            <button data-act="${r.act}" ${r.extra || ""} class="wa-card-row">
              <span class="wa-card-row-left">
                <span class="wa-card-row-ico">${r.icon}</span>
                <span style="font-size:15.5px;font-weight:500;">${esc(r.label)}</span>
              </span>
              <span style="display:inline-flex;align-items:center;gap:8px;">
                ${r.badge ? `<span class="wa-card-count-pill">${esc(r.badge)}</span>` : ""}
                <span class="txt-muted">${icons.chevron}</span>
              </span>
            </button>
          `
            )
            .join("")}
        </div>
      `;
    };

    const g1 = [
      { act: "open-starred-profile", label: "Starred", icon: icons.star, badge: starredCount ? String(starredCount) : "" },
      { act: "open-settings-cat", extra: 'data-cat="linked"', label: "Linked devices", icon: icons.devices, badge: linkedCount ? String(linkedCount) : "" }
    ];
    const g2 = [
      { act: "open-settings-cat", extra: 'data-cat="account"', label: "Account", icon: icons.key || icons.user },
      { act: "open-settings-cat", extra: 'data-cat="privacy"', label: "Privacy", icon: icons.lock },
      { act: "open-settings-cat", extra: 'data-cat="chats"', label: "Chats", icon: icons.chatsOutline },
      { act: "open-settings-cat", extra: 'data-cat="appearance"', label: "Appearance", icon: icons.palette },
      { act: "open-settings-cat", extra: 'data-cat="notifications"', label: "Notifications", icon: icons.bell },
      { act: "open-settings-cat", extra: 'data-cat="storage"', label: "Storage and data", icon: icons.database }
    ];
    const g3 = [
      { act: "open-settings-cat", extra: 'data-cat="help"', label: "Help and feedback", icon: icons.info },
      { act: "invite-friend-profile", label: "Invite a friend", icon: icons.forward }
    ];
    const g4 = [
      { act: "export-vault", label: "Export encrypted backup", icon: icons.download },
      { act: "open-account-switcher", label: "Switch / Manage accounts", icon: icons.user }
    ];

    contentHtml = `
      ${
        appState.profileSearchOpen
          ? `<div style="margin-bottom:14px;">
              <input id="wa-profile-search-in" type="search" value="${esc(appState.profileSearchQuery || "")}" placeholder="Search settings..." autofocus style="width:100%;padding:10px 16px;border-radius:14px;background:rgba(128,128,140,0.16);border:1px solid rgba(128,128,140,0.2);font-size:14px;outline:none;color:var(--text);" />
            </div>`
          : ""
      }
      ${
        !appState.profileSearchOpen && !q
          ? `
        <div class="wa-profile-hero">
          <button data-act="open-edit-profile" class="wa-speech-pill">${esc(p.statusNote || "Smile is the best way to stay encrypted")}</button>
          <div style="position:relative;z-index:2;">${renderHeroAvatar(88)}</div>
          <div style="margin-top:12px;display:flex;align-items:center;justify-content:center;gap:7px;">
            <span style="font-size:22px;font-weight:700;letter-spacing:-0.015em;">${esc(p.displayName)}</span>
            <button data-act="add-new-account" title="Add Account" aria-label="Add Account" style="width:20px;height:20px;border-radius:9999px;border:1.8px solid #22c55e;color:#22c55e;font-size:14px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;line-height:1;">+</button>
          </div>
          <div class="txt-muted" style="font-size:13.5px;margin-top:2px;">${esc(p.username)}</div>
        </div>
      `
          : ""
      }
      ${renderGroup(g1)}
      ${renderGroup(g2)}
      ${renderGroup(g3)}
      ${renderGroup(g4)}
    `;
  }

  return `
    <main class="main-pane wa-profile-pane">
      <header class="wa-profile-topbar">
        ${
          isSubView
            ? `<button data-act="profile-sub-back" class="wa-profile-top-circle" aria-label="Back">${icons.back}</button>`
            : `<button data-act="toggle-profile-search" class="wa-profile-top-circle" aria-label="Search settings">${icons.search}</button>`
        }
        <span id="wa-profile-top-title" class="wa-profile-top-title ${isSubView ? "visible" : ""}">${esc(topTitle)}</span>
        ${
          isSubView
            ? `<span style="width:38px;"></span>`
            : `<div class="wa-profile-top-pill">
                <button data-act="open-share-qr" class="wa-profile-top-pill-btn" title="My QR code" aria-label="My QR code">${icons.qrScan}</button>
                <button data-act="open-edit-profile" class="wa-profile-top-pill-btn" title="Edit profile" aria-label="Edit profile">${icons.edit}</button>
              </div>`
        }
      </header>

      <div id="wa-profile-scroll" class="wa-profile-scroll">
        <div style="max-width:560px;margin:0 auto;">
          ${contentHtml}
        </div>
      </div>

      ${isMobile && !isSubView && !opts?.omitNav ? renderBottomBar("settings") : ""}
    </main>
  `;
}

function getCallSpeakerButtonUi(call) {
  const isBt = call.audioRoute === "bluetooth";
  const isWired = call.audioRoute === "wired";
  const desktop = isDesktopDevice();
  const active = desktop ? true : Boolean(call.speakerOn || isBt || isWired);
  const ico = isBt ? icons.bluetooth : (desktop ? icons.speakerOn : (call.speakerOn ? icons.speakerOn : icons.speakerOff));
  const lbl = isBt
    ? "Bluetooth Audio"
    : isWired
      ? "Headset Audio"
      : (desktop || call.speakerOn ? "Speaker" : "Earpiece");
  return { ico, lbl, active };
}

function renderCallRoutePopoverHtml(call) {
  if (!call?.routeMenuOpen || call.incoming) return "";
  const routes = Array.isArray(call.audioRoutes) && call.audioRoutes.length > 0
    ? call.audioRoutes
    : (isDesktopDevice()
        ? [{ id: "default", label: "Speaker", kind: "speaker" }]
        : [
            { id: "earpiece", label: "Phone Earpiece", kind: "earpiece" },
            { id: "speaker", label: "Speaker", kind: "speaker" }
          ]);
  const curId = call.audioRoute || (isDesktopDevice() ? "default" : (call.speakerOn ? "speaker" : "earpiece"));
  return `
    <div id="call-route-popover" class="call-route-popover" role="menu" aria-label="Audio Output">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.04em;opacity:0.6;padding:4px 10px 6px;">AUDIO OUTPUT</div>
      ${routes
        .map((r) => {
          const isCur = r.id === curId || (curId === "speaker" && r.kind === "speaker" && r.id === "default") || (r.kind === "bluetooth" && curId === "bluetooth");
          const ico = r.kind === "bluetooth" ? icons.bluetooth : r.kind === "earpiece" ? icons.phone : icons.speakerOn;
          return `
            <button data-act="select-call-audio-route" data-route="${esc(r.id)}" data-kind="${esc(r.kind || "speaker")}" class="call-route-item ${isCur ? "active" : ""}" role="menuitemradio" aria-checked="${isCur ? "true" : "false"}">
              <span style="display:inline-flex;align-items:center;gap:9px;min-width:0;">
                <span style="display:inline-flex;opacity:${isCur ? "1" : "0.78"};">${ico}</span>
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.label)}</span>
              </span>
              ${isCur ? `<span style="color:var(--accent);font-weight:700;">✓</span>` : ""}
            </button>
          `;
        })
        .join("")}
    </div>
  `;
}

let callOverlayTickTimer = null;

function formatCallDurationClock(call) {
  if (!call) return "";
  if (call.incoming) return `Incoming ${call.kind} call...`;
  if (call.state === "ringing") return "Calling...";
  const hasLiveClock = Boolean(call.connectedAt) && (call.state === "connected" || call.state === "reconnecting");
  if (!hasLiveClock) {
    if (call.state !== "connected") return esc(call.state || "Connecting...");
    return "00:00";
  }
  const sec = Math.max(0, Math.floor((Date.now() - call.connectedAt) / 1000));
  const mm = String(Math.floor(sec / 60)).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");
  return call.state === "reconnecting" ? `${mm}:${ss} · Reconnecting` : `${mm}:${ss}`;
}

function syncCallTimerTicker() {
  const call = appState.callOverlay;
  if (call && !call.incoming && call.connectedAt && (call.state === "connected" || call.state === "reconnecting")) {
    if (!callOverlayTickTimer) {
      callOverlayTickTimer = setInterval(() => {
        const cur = appState.callOverlay;
        if (!cur || !cur.connectedAt || (cur.state !== "connected" && cur.state !== "reconnecting")) {
          clearInterval(callOverlayTickTimer);
          callOverlayTickTimer = null;
          return;
        }
        const txt = formatCallDurationClock(cur);
        const sub = document.getElementById("call-top-subtitle");
        if (sub) sub.textContent = txt;
        const mini = document.getElementById("call-mini-timer");
        if (mini) mini.textContent = txt;
      }, 1000);
    }
  } else if (callOverlayTickTimer) {
    clearInterval(callOverlayTickTimer);
    callOverlayTickTimer = null;
  }
}

function renderCallOverlay() {
  const call = appState.callOverlay;
  if (!call) return "";
  const c = getContact(call.contactId) || { name: "Peer" };
  const spkUi = getCallSpeakerButtonUi(call);
  const desktop = isDesktopDevice();
  const isMini = Boolean(call.minimized);
  const subTxt = formatCallDurationClock(call);

  return `
    ${
      isMini
        ? `
      <div id="call-mini-pill" class="call-mini-pill">
        <button data-act="restore-call-overlay" style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;text-align:left;">
          ${renderAvatar(c, 32)}
          <div style="min-width:0;">
            <div style="font-size:13.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.name)}</div>
            <div id="call-mini-timer" style="font-size:11.5px;color:#4ade80;font-weight:600;font-variant-numeric:tabular-nums;">${esc(subTxt)}</div>
          </div>
        </button>
        <button data-act="call-end" class="circle-btn" style="width:34px;height:34px;background:#ef4444;color:#fff;flex-shrink:0;" aria-label="End call">${icons.endCall}</button>
      </div>
    `
        : ""
    }
    <div id="call-overlay-box" data-phase="${call.incoming ? "incoming" : "active"}" data-kind="${esc(call.kind)}" class="call-screen-enter ${isMini ? "is-minimized" : ""} ${call.controlsHidden ? "call-controls-hidden" : ""}">
      <div class="call-wallpaper-bg"></div>
      <div class="call-stage">
        ${call.kind === "video" && !call.incoming ? `<video id="remote-video" class="remote-video" autoplay playsinline></video>` : `<audio id="remote-audio" autoplay playsinline></audio>`}

        <div class="call-top-bar">
          ${
            call.incoming
              ? `<span style="width:44px;flex-shrink:0;"></span>`
              : `<button data-act="minimize-call-overlay" class="m-glass-circle" style="width:44px;height:44px;" title="Minimize call" aria-label="Minimize call">${icons.minimizeCall}</button>`
          }
          <div style="text-align:center;min-width:0;flex:1;">
            <div style="font-size:20px;font-weight:700;letter-spacing:-0.015em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.name)}</div>
            <div id="call-top-subtitle" class="txt-muted" style="font-size:13.5px;margin-top:2px;font-variant-numeric:tabular-nums;">${esc(subTxt)}</div>
          </div>
          <button data-act="call-e2ee-badge" class="m-glass-circle" style="width:44px;height:44px;color:var(--accent);" title="End-to-End Encrypted (DTLS-SRTP)" aria-label="Encryption info">${icons.shield}</button>
        </div>

        <div id="call-center-stage" style="position:relative;z-index:10;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;">
          ${
            call.kind !== "video" || call.incoming || (call.state !== "connected" && !(call.state === "reconnecting" && call.connectedAt))
              ? `<div class="${!call.incoming && call.state !== "connected" ? "aura-ring" : ""}" style="border-radius:9999px;">${renderAvatar(c, 136)}</div>`
              : ""
          }
        </div>

        ${
          call.kind === "video" && !call.incoming
            ? `<div id="call-pip-box" class="local-pip">${call.camOff ? `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:12px;" class="txt-muted">Cam Off</div>` : `<video id="local-video" autoplay playsinline muted></video>`}</div>`
            : ""
        }

        <div class="call-bottom-dock-wrap">
          <div id="call-route-popover-slot">${renderCallRoutePopoverHtml(call)}</div>
          ${
            call.incoming
              ? `
            <div class="call-dock-card call-dock-incoming">
              <button data-act="decline-call" class="call-dock-item">
                <span class="call-dock-circle is-danger">${icons.endCall}</span>
                <span>Decline</span>
              </button>
              <button data-act="accept-call" class="call-dock-item">
                <span class="call-dock-circle is-accept">${call.kind === "video" ? icons.video : icons.phone}</span>
                <span>Accept</span>
              </button>
            </div>
          `
              : `
            <div class="call-dock-card">
              <div class="call-dock-grid">
                <button id="call-speaker-btn" data-act="call-speaker" class="call-dock-item" title="${esc(spkUi.lbl)}">
                  <span id="call-speaker-circle" class="call-dock-circle ${spkUi.active ? "is-white" : ""}">${spkUi.ico}</span>
                  <span id="call-speaker-lbl">${esc(spkUi.lbl)}</span>
                </button>
                <button id="call-cam-btn" data-act="${call.kind === "video" ? "call-cam" : "call-e2ee-badge"}" class="call-dock-item" ${call.kind !== "video" ? 'style="opacity:0.45;"' : ""}>
                  <span class="call-dock-circle ${call.kind === "video" && !call.camOff ? "is-white" : ""}">${icons.video}</span>
                  <span>Video</span>
                </button>
                <button id="call-mute-btn" data-act="call-mute" class="call-dock-item" title="${call.muted ? "Unmute" : "Mute"}">
                  <span id="call-mute-circle" class="call-dock-circle ${call.muted ? "is-white" : ""}">${call.muted ? icons.micOff : icons.mic}</span>
                  <span>${call.muted ? "Unmute" : "Mute"}</span>
                </button>
                <button data-act="call-more-routes" class="call-dock-item">
                  <span class="call-dock-circle">${icons.dots}</span>
                  <span>More</span>
                </button>
                <button data-act="call-end" class="call-dock-item">
                  <span class="call-dock-circle is-danger">${icons.endCall}</span>
                  <span>End</span>
                </button>
                ${
                  desktop
                    ? `
                  <button data-act="call-screen" class="call-dock-item">
                    <span class="call-dock-circle ${call.sharing ? "is-white" : ""}">${icons.shareSquare}</span>
                    <span>Share</span>
                  </button>
                `
                    : `
                  <button data-act="${call.kind === "video" ? "call-flip" : "call-e2ee-badge"}" class="call-dock-item" ${call.kind !== "video" ? 'style="opacity:0.45;"' : ""}>
                    <span class="call-dock-circle">${icons.flip}</span>
                    <span>Flip</span>
                  </button>
                `
                }
              </div>
            </div>
          `
          }
        </div>
      </div>
    </div>
  `;
}

function bindPipDrag() {
  const pip = document.getElementById("call-pip-box");
  if (!pip || pip.dataset.dragBound === "1") return;
  pip.dataset.dragBound = "1";

  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let origLeft = 0;
  let origTop = 0;
  let stageRect = null;
  let pipRect = null;

  pip.addEventListener("pointerdown", (e) => {
    const stage = pip.parentElement;
    if (!stage) return;
    dragging = true;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    stageRect = stage.getBoundingClientRect();
    pipRect = pip.getBoundingClientRect();
    origLeft = pipRect.left - stageRect.left;
    origTop = pipRect.top - stageRect.top;
    pip.style.left = `${origLeft}px`;
    pip.style.top = `${origTop}px`;
    pip.style.right = "auto";
    pip.style.bottom = "auto";
    pip.classList.add("dragging");
    pip.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });

  pip.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== pointerId || !stageRect || !pipRect) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const maxLeft = Math.max(8, stageRect.width - pipRect.width - 8);
    const maxTop = Math.max(8, stageRect.height - pipRect.height - 8);
    const nextLeft = Math.min(maxLeft, Math.max(8, origLeft + dx));
    const nextTop = Math.min(maxTop, Math.max(8, origTop + dy));
    pip.style.left = `${nextLeft}px`;
    pip.style.top = `${nextTop}px`;
  });

  const endDrag = (e) => {
    if (!dragging || (e.pointerId != null && e.pointerId !== pointerId)) return;
    dragging = false;
    pointerId = null;
    pip.classList.remove("dragging");
  };
  pip.addEventListener("pointerup", endDrag);
  pip.addEventListener("pointercancel", endDrag);
}

function renderCallLayer() {
  const layer = document.getElementById("call-layer");
  if (!layer) return;
  const call = appState.callOverlay;
  syncCallTimerTicker();
  if (!call) {
    layer.innerHTML = "";
    return;
  }
  const existing = document.getElementById("call-overlay-box");
  const wantPhase = call.incoming ? "incoming" : "active";
  const wantMini = Boolean(call.minimized);
  const hasMiniDom = Boolean(document.getElementById("call-mini-pill"));
  if (
    existing &&
    existing.dataset.phase === wantPhase &&
    existing.dataset.kind === call.kind &&
    wantMini === hasMiniDom
  ) {
    const c = getContact(call.contactId) || { name: "Peer" };
    const subTxt = formatCallDurationClock(call);
    const subEl = document.getElementById("call-top-subtitle");
    if (subEl) subEl.textContent = subTxt;
    const miniTimer = document.getElementById("call-mini-timer");
    if (miniTimer) miniTimer.textContent = subTxt;
    const center = document.getElementById("call-center-stage");
    if (center) {
      center.innerHTML =
        call.kind !== "video" || call.incoming || (call.state !== "connected" && !(call.state === "reconnecting" && call.connectedAt))
          ? `<div class="${!call.incoming && call.state !== "connected" ? "aura-ring" : ""}" style="border-radius:9999px;">${renderAvatar(c, 136)}</div>`
          : "";
    }
    const muteCircle = document.getElementById("call-mute-circle");
    if (muteCircle) {
      muteCircle.innerHTML = call.muted ? icons.micOff : icons.mic;
      muteCircle.classList.toggle("is-white", Boolean(call.muted));
    }
    const spkBtn = document.getElementById("call-speaker-btn");
    const spkCircle = document.getElementById("call-speaker-circle");
    const spkLbl = document.getElementById("call-speaker-lbl");
    if (spkCircle) {
      const spkUi = getCallSpeakerButtonUi(call);
      spkCircle.innerHTML = spkUi.ico;
      spkCircle.classList.toggle("is-white", Boolean(spkUi.active));
      if (spkBtn) spkBtn.title = spkUi.lbl;
      if (spkLbl) spkLbl.textContent = spkUi.lbl;
    }
    const routeSlot = document.getElementById("call-route-popover-slot");
    if (routeSlot) {
      routeSlot.innerHTML = renderCallRoutePopoverHtml(call);
    }
    const pip = document.getElementById("call-pip-box");
    if (pip) {
      if (call.camOff) {
        pip.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:12px;" class="txt-muted">Cam Off</div>`;
      } else if (!document.getElementById("local-video")) {
        pip.innerHTML = `<video id="local-video" autoplay playsinline muted></video>`;
      }
      bindPipDrag();
    }
    attachMediaStreams();
    return;
  }

  layer.innerHTML = renderCallOverlay();
  bindPipDrag();
  attachMediaStreams();
  if (call.kind === "video" && !call.incoming && !call.minimized && !call.controlsHidden) {
    scheduleCallControlsAutoHide();
  }
}

let callControlsAutoHideTimer = null;

function syncCallControlsHiddenDom() {
  const box = document.getElementById("call-overlay-box");
  if (!box) return;
  box.classList.toggle("call-controls-hidden", Boolean(appState.callOverlay?.controlsHidden));
}

function scheduleCallControlsAutoHide() {
  clearTimeout(callControlsAutoHideTimer);
  callControlsAutoHideTimer = null;
  const call = appState.callOverlay;
  if (!call || call.kind !== "video" || call.incoming || call.minimized || call.routeMenuOpen || call.controlsHidden) {
    return;
  }
  callControlsAutoHideTimer = setTimeout(() => {
    callControlsAutoHideTimer = null;
    const cur = appState.callOverlay;
    if (!cur || cur.kind !== "video" || cur.incoming || cur.minimized || cur.routeMenuOpen) return;
    cur.controlsHidden = true;
    syncCallControlsHiddenDom();
  }, 3000);
}

const CAM_FILTERS = [
  { id: "none", label: "Normal", css: "none" },
  { id: "vivid", label: "Vivid", css: "contrast(1.16) saturate(1.38)" },
  { id: "bw", label: "B&W", css: "grayscale(1) contrast(1.12)" },
  { id: "warm", label: "Warm", css: "sepia(0.28) saturate(1.22) brightness(1.03)" },
  { id: "cool", label: "Cool", css: "hue-rotate(-14deg) saturate(1.08) contrast(1.06)" },
  { id: "fade", label: "Fade", css: "contrast(0.88) brightness(1.08) saturate(0.82)" }
];

function camFilterCss(id) {
  return CAM_FILTERS.find((f) => f.id === id)?.css || "none";
}

function formatDurationSec(sec) {
  const s = Math.max(0, Math.round(sec || 0));
  const mm = Math.floor(s / 60);
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function estimateDataUrlSize(dataUrl) {
  if (!dataUrl || typeof dataUrl !== "string") return "0 KB";
  const b64 = dataUrl.split(",")[1] || "";
  const bytes = Math.round((b64.length * 3) / 4);
  return formatBytes(bytes);
}

function getRecentCameraMedia() {
  if (window.innerWidth < 768 && Array.isArray(appState.camRecentNative) && appState.camRecentNative.length > 0) {
    return appState.camRecentNative.map((it) => ({
      id: it.id,
      type: it.type || "photo",
      src: it.thumbUrl || it.src,
      durationSec: it.durationSec || 2,
      native: true,
      ts: it.ts || 0
    }));
  }
  if (!appState.vault?.chatsByPeer) return [];
  const items = [];
  for (const list of Object.values(appState.vault.chatsByPeer)) {
    for (const m of list || []) {
      if (m.deleted || m.viewOnce) continue;
      if (m.photo) {
        items.push({ type: "photo", src: m.photo, ts: m.ts || 0 });
      } else if (m.video?.src) {
        items.push({
          type: "video",
          src: m.video.src,
          durationSec: m.video.durationSec || 2,
          sizeLabel: m.video.size || estimateDataUrlSize(m.video.src),
          ts: m.ts || 0
        });
      }
    }
  }
  items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  return items.slice(0, 10);
}

function openMediaEditor(opts) {
  appState.camUi.open = false;
  const dur = Math.max(0, Number(opts.videoDurationSec || 0));
  const rawType = opts.type === "video" || opts.isVideoNote ? "video" : "photo";
  const resolvedType = typeof opts.rawSrc === "string" && opts.rawSrc.startsWith("data:image/") ? "photo" : rawType;
  appState.mediaEditor = {
    type: resolvedType,
    rawSrc: opts.rawSrc,
    videoDurationSec: dur,
    trimStart: 0,
    trimEnd: dur,
    filmstripFrames: [],
    sizeLabel: opts.sizeLabel || estimateDataUrlSize(opts.rawSrc),
    videoMuted: Boolean(opts.videoMuted),
    asGif: false,
    isVideoNote: Boolean(opts.isVideoNote),
    hd: false,
    viewOnce: false,
    caption: "",
    filter: opts.filter || "none",
    rotation: 0,
    cropAspect: "free",
    activeTool: null,
    drawColor: "#ef4444",
    strokes: [],
    stickers: [],
    texts: [],
    playing: false
  };
  renderOverlaysOnly();
}

function isUsingNativeCam() {
  return Boolean(isCapacitorNative() && hasNativeCameraBridge() && window.innerWidth < 768 && appState.camUi.nativeActive);
}

function measureNativeCamFrame() {
  const el = document.getElementById("cam-vf-target") || document.querySelector(".cam-viewfinder-wrap");
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return {
    x: Math.round(r.left),
    y: Math.round(r.top),
    width: Math.max(1, Math.round(r.width)),
    height: Math.max(1, Math.round(r.height)),
    cornerRadius: appState.camUi.mode === "VIDEO NOTE" ? Math.round(r.width / 2) : 22,
    mode: appState.camUi.mode || "PHOTO"
  };
}

function renderCameraScreenHtml() {
  const cam = appState.camUi;
  const nativeCam = Boolean(cam.nativeActive && window.innerWidth < 768);
  const fCss = camFilterCss(cam.filter);
  const mirror = (cam.facing === "user" || window.innerWidth >= 768) ? "scaleX(-1) " : "";
  const cssScale = cam.zoom > 1 && !(appState.camStream?.getVideoTracks?.()[0]?.getCapabilities?.()?.zoom) ? `scale(${cam.zoom})` : "";
  const recent = getRecentCameraMedia();
  const radius = 35;
  const circ = (2 * Math.PI * radius).toFixed(2);
  const isMobileCam = window.innerWidth < 768;
  const flashMode = cam.flashMode || (cam.flashOn ? "on" : "off");
  const flashActive = flashMode === "on" || (flashMode === "auto" && isMobileCam);

  return `
    <div id="cam-screen" class="cam-screen ${nativeCam ? "native-cam-live" : ""}">
      <div id="cam-flash-burst" class="cam-flash-screen"></div>
      <div class="cam-viewfinder-wrap ${cam.mode === "VIDEO NOTE" ? "video-note-mode" : ""}">
        ${
          nativeCam
            ? `<div id="cam-vf-target" class="cam-native-slot"></div>`
            : `<video id="live-cam-video" class="cam-viewfinder" autoplay playsinline muted style="filter:${fCss};transform:${mirror}${cssScale};"></video>`
        }
      </div>
      ${
        cam.focusBox
          ? `<div class="cam-focus-reticle" style="left:${Math.round(cam.focusBox.x)}px;top:${Math.round(cam.focusBox.y)}px;"></div>`
          : ""
      }

      <div class="cam-top-bar">
        <button data-act="cam-close" class="cam-icon-btn" title="Close">${icons.close}</button>
        <div id="cam-rec-pill" class="cam-rec-pill ${cam.recording ? "" : "hidden"}">
          <span>●</span>
          <span id="cam-rec-time">${formatDurationSec(cam.recSeconds)}</span>
        </div>
        ${
          isMobileCam
            ? `<button data-act="cam-flash" class="cam-icon-btn cam-flash-btn-wrap ${flashMode === "on" ? "active-gold" : flashActive ? "active-accent" : ""}" title="Flash: ${esc(flashMode)}">
          ${icons.flash}
          ${flashMode === "auto" ? `<span class="cam-flash-auto-tag">A</span>` : ""}
        </button>`
            : `<span style="width:40px;height:40px;flex-shrink:0;"></span>`
        }
      </div>

      <div class="cam-bottom-stack">
        ${
          cam.filterMenuOpen
            ? `
          <div class="editor-filter-row">
            ${CAM_FILTERS.map(
              (f) => `<button data-act="cam-set-filter" data-filter="${f.id}" class="filter-chip ${cam.filter === f.id ? "active" : ""}">${esc(f.label)}</button>`
            ).join("")}
          </div>
        `
            : ""
        }

        <div style="display:flex;justify-content:center;padding-bottom:2px;">
          <div style="width:36px;height:4px;border-radius:9999px;background:rgba(255,255,255,0.45);"></div>
        </div>

        <div class="cam-gallery-strip" id="cam-gallery-strip">
          ${
            isMobileCam
              ? `<button data-act="cam-open-gallery" class="cam-thumb-item" style="flex-direction:column;gap:4px;border-radius:10px;">
            ${icons.image}
            <span style="font-size:10px;font-weight:600;">Gallery</span>
          </button>`
              : `<label class="cam-thumb-item" style="cursor:pointer;flex-direction:column;gap:4px;border-radius:10px;">
            ${icons.image}
            <span style="font-size:10px;font-weight:600;">Gallery</span>
            <input id="cam-pick-gallery" type="file" accept="image/*,video/*" class="hidden" />
          </label>`
          }
          ${recent
            .map(
              (item, idx) => `
            <button data-act="cam-pick-recent" data-idx="${idx}" class="cam-thumb-item" style="border-radius:8px;padding:0;">
              ${
                item.type === "video"
                  ? item.native
                    ? `<img src="${esc(item.src)}" alt="Video" /><span style="position:absolute;bottom:4px;left:4px;background:rgba(0,0,0,0.68);padding:1px 5px;border-radius:6px;font-size:9px;font-weight:700;">${formatDurationSec(item.durationSec)}</span>`
                    : `<video src="${esc(item.src)}" muted playsinline></video><span style="position:absolute;bottom:4px;left:4px;background:rgba(0,0,0,0.65);padding:1px 5px;border-radius:6px;font-size:9px;font-weight:700;">${formatDurationSec(item.durationSec)}</span>`
                  : `<img src="${esc(item.src)}" alt="Recent" />`
              }
            </button>
          `
            )
            .join("")}
        </div>

        <div class="cam-controls-row">
          ${
            isMobileCam
              ? `<button data-act="cam-open-gallery" class="cam-icon-btn" title="Choose Photo/Video">${icons.image}</button>`
              : `<label class="cam-icon-btn" style="cursor:pointer;" title="Choose Photo/Video">
            ${icons.image}
            <input id="cam-pick-gallery-btn" type="file" accept="image/*,video/*" class="hidden" />
          </label>`
          }

          <button data-act="cam-toggle-filters" class="cam-icon-btn ${cam.filterMenuOpen || cam.filter !== "none" ? "active-accent" : ""}" title="Filters">${icons.sparkles}</button>

          <button id="cam-shutter-btn" class="cam-shutter-wrap ${cam.recording ? "recording" : ""}" title="Tap for photo, hold 1.5s for video">
            <svg class="cam-shutter-ring" width="78" height="78" viewBox="0 0 78 78">
              <circle cx="39" cy="39" r="${radius}" fill="none" stroke="rgba(255,255,255,0.38)" stroke-width="4" />
              <circle id="cam-hold-ring-circle" cx="39" cy="39" r="${radius}" fill="none" stroke="${cam.recording ? "#ef4444" : "#facc15"}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${cam.recording ? "0" : circ}" />
            </svg>
            <span class="cam-shutter-core"></span>
          </button>

          <button data-act="cam-zoom" class="cam-zoom-pill" title="Zoom">${cam.zoom}x</button>

          ${
            isMobileCam
              ? `<button data-act="cam-flip" class="cam-icon-btn" title="Flip Camera">${icons.flip}</button>`
              : `<span style="width:40px;height:40px;flex-shrink:0;"></span>`
          }
        </div>

        <div class="cam-mode-bar">
          ${["VIDEO", "PHOTO", "VIDEO NOTE"]
            .map((m) => `<button data-act="cam-mode" data-mode="${m}" class="cam-mode-btn ${cam.mode === m ? "active" : ""}">${m}</button>`)
            .join("")}
        </div>
      </div>
    </div>
  `;
}

function renderMediaEditorHtml() {
  const ed = appState.mediaEditor;
  if (!ed) return "";
  const c = getContact();
  const recipientName = c ? c.name : "Chat";
  const fCss = camFilterCss(ed.filter);
  const aspectMap = { "free": "", "1:1": "aspect-ratio:1/1;object-fit:cover;", "4:3": "aspect-ratio:4/3;object-fit:cover;", "16:9": "aspect-ratio:16/9;object-fit:cover;" };
  const cropCss = aspectMap[ed.cropAspect] || "";

  return `
    <div id="media-editor-screen" class="editor-screen">
      <div class="editor-top-bar">
        <button data-act="editor-close" class="cam-icon-btn" title="Discard">${icons.close}</button>
        <div class="editor-tools-right">
          <button data-act="editor-save" class="cam-icon-btn" title="Save to device">${icons.download}</button>
          <button data-act="editor-hd" class="cam-icon-btn ${ed.hd ? "active-accent" : ""}" title="HD Quality" style="font-size:11px;font-weight:800;letter-spacing:0.03em;">HD</button>
          ${ed.type === "photo" ? `<button data-act="editor-tool" data-tool="crop" class="cam-icon-btn ${ed.activeTool === "crop" ? "active-accent" : ""}" title="Crop / Rotate">${icons.crop}</button>` : ""}
          ${ed.type === "photo" ? `<button data-act="editor-tool" data-tool="sticker" class="cam-icon-btn ${ed.activeTool === "sticker" ? "active-accent" : ""}" title="Stickers">${icons.sticker}</button>` : ""}
          ${ed.type === "photo" ? `<button data-act="editor-tool" data-tool="text" class="cam-icon-btn ${ed.activeTool === "text" ? "active-accent" : ""}" title="Add Text" style="font-size:14px;font-weight:700;">Aa</button>` : ""}
          ${ed.type === "photo" ? `<button data-act="editor-tool" data-tool="draw" class="cam-icon-btn ${ed.activeTool === "draw" ? "active-accent" : ""}" title="Draw">${icons.edit}</button>` : ""}
        </div>
      </div>

      ${
        ed.type === "video"
          ? (() => {
              const totalDur = Math.max(0.5, Number(ed.videoDurationSec || 1));
              const tStart = Math.max(0, Math.min(Number(ed.trimStart || 0), totalDur - 0.3));
              const tEnd = Math.max(tStart + 0.3, Math.min(Number(ed.trimEnd || totalDur), totalDur));
              const leftPct = ((tStart / totalDur) * 100).toFixed(2);
              const rightPct = ((1 - tEnd / totalDur) * 100).toFixed(2);
              const frames = Array.isArray(ed.filmstripFrames) ? ed.filmstripFrames : [];
              const clipSec = Math.max(1, Math.round(tEnd - tStart));
              return `
        <div class="editor-video-meta">
          <div class="editor-filmstrip" id="editor-filmstrip">
            <div class="editor-filmstrip-frames" id="editor-filmstrip-frames">
              ${
                frames.length > 0
                  ? frames.map((src) => `<img src="${esc(src)}" alt="" />`).join("")
                  : `<div style="flex:1;display:flex;align-items:center;justify-content:center;font-size:10.5px;color:rgba(255,255,255,0.68);">Loading frames...</div>`
              }
            </div>
            <div class="editor-trim-mask left" id="editor-trim-mask-l" style="width:${leftPct}%;"></div>
            <div class="editor-trim-mask right" id="editor-trim-mask-r" style="width:${rightPct}%;"></div>
            <div class="editor-trim-window" id="editor-trim-window" style="left:${leftPct}%;right:${rightPct}%;">
              <div class="editor-trim-handle left" id="editor-trim-handle-l" title="Trim start">‹</div>
              <div class="editor-trim-handle right" id="editor-trim-handle-r" title="Trim end">›</div>
            </div>
            <div class="editor-trim-playhead" id="editor-trim-playhead" style="left:${leftPct}%;"></div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <button data-act="editor-vid-mute" class="cam-icon-btn" style="width:42px;height:30px;border-radius:9999px;${ed.videoMuted || ed.asGif ? "opacity:0.65;" : ""}" title="Toggle Audio">${ed.videoMuted || ed.asGif ? icons.volOff : icons.volOn}</button>
              <span id="editor-vid-dur-badge" style="padding:5px 12px;border-radius:9999px;background:rgba(24,24,27,0.72);font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;">${formatDurationSec(clipSec)} · ${esc(ed.sizeLabel)}</span>
            </div>
            <button data-act="editor-vid-gif" style="display:inline-flex;align-items:center;padding:3px;border-radius:9999px;background:rgba(24,24,27,0.72);border:1px solid rgba(255,255,255,0.12);">
              <span style="padding:4px 10px;border-radius:9999px;font-size:11px;font-weight:700;display:inline-flex;align-items:center;${!ed.asGif ? "background:rgba(255,255,255,0.24);color:#fff;" : "color:rgba(255,255,255,0.6);"}">${icons.video}</span>
              <span style="padding:4px 10px;border-radius:9999px;font-size:11px;font-weight:700;${ed.asGif ? "background:rgba(255,255,255,0.24);color:#fff;" : "color:rgba(255,255,255,0.6);"}">GIF</span>
            </button>
          </div>
        </div>
      `;
            })()
          : ""
      }

      <div class="editor-stage">
        <div id="editor-media-frame" class="editor-media-frame" style="${ed.isVideoNote ? "border-radius:9999px;width:min(76vw,300px);height:min(76vw,300px);" : ""}">
          ${
            ed.type === "video"
              ? `
            <video id="editor-video-el" data-act="editor-toggle-play" src="${esc(ensurePlayableMediaUrl(ed.rawSrc))}" preload="auto" playsinline webkit-playsinline ${ed.asGif ? "autoplay loop muted" : ed.videoMuted ? "muted" : ""} style="cursor:pointer;filter:${fCss};${ed.isVideoNote ? "width:100%;height:100%;object-fit:cover;" : ""}"></video>
            ${
              !ed.asGif
                ? `
              <div id="editor-play-overlay" class="editor-play-overlay" style="${ed.playing ? "opacity:0;pointer-events:none;" : ""}">
                <button id="editor-play-btn" data-act="editor-toggle-play" class="editor-play-circle">${ed.playing ? icons.pause : icons.play}</button>
              </div>
            `
                : ""
            }
          `
              : `
            <img id="editor-photo-el" src="${esc(ed.rawSrc)}" alt="Preview" style="filter:${fCss};transform:rotate(${ed.rotation}deg);${cropCss}" />
            <canvas id="editor-draw-canvas" class="editor-draw-canvas" style="pointer-events:${ed.activeTool === "draw" ? "auto" : "none"};"></canvas>
            ${ed.stickers
              .map(
                (st, i) => `<button data-act="editor-rm-sticker" data-idx="${i}" style="position:absolute;left:${st.x * 100}%;top:${st.y * 100}%;transform:translate(-50%,-50%);font-size:38px;z-index:4;text-shadow:0 2px 10px rgba(0,0,0,0.45);">${st.emoji}</button>`
              )
              .join("")}
            ${ed.texts
              .map(
                (tx, i) => `<button data-act="editor-rm-text" data-idx="${i}" style="position:absolute;left:${tx.x * 100}%;top:${tx.y * 100}%;transform:translate(-50%,-50%);padding:6px 14px;border-radius:10px;background:rgba(0,0,0,0.58);color:${esc(tx.color)};font-size:18px;font-weight:700;z-index:4;white-space:nowrap;">${esc(tx.text)}</button>`
              )
              .join("")}
          `
          }
        </div>
      </div>

      <div class="editor-bottom-stack">
        ${
          ed.activeTool === "crop"
            ? `
          <div class="editor-filter-row">
            <button data-act="editor-rotate" class="filter-chip">Rotate 90°</button>
            ${["free", "1:1", "4:3", "16:9"]
              .map((a) => `<button data-act="editor-aspect" data-aspect="${a}" class="filter-chip ${ed.cropAspect === a ? "active" : ""}">${a === "free" ? "Original" : a}</button>`)
              .join("")}
          </div>
        `
            : ed.activeTool === "sticker"
            ? `
          <div class="editor-filter-row">
            ${["❤️", "🔥", "😂", "😍", "👍", "✨", "💯"]
              .map((em) => `<button data-act="editor-add-sticker" data-emoji="${em}" class="filter-chip" style="font-size:18px;padding:4px 10px;">${em}</button>`)
              .join("")}
          </div>
        `
            : ed.activeTool === "text"
            ? `
          <form id="editor-text-form" class="editor-filter-row" style="width:100%;">
            <input id="editor-text-in" type="text" placeholder="Type text badge..." style="padding:7px 12px;border-radius:9999px;background:rgba(39,39,42,0.9);color:#fff;border:1px solid rgba(255,255,255,0.2);font-size:13px;outline:none;width:180px;" />
            <button type="submit" class="filter-chip active">Add</button>
          </form>
        `
            : ed.activeTool === "draw"
            ? `
          <div class="editor-filter-row">
            ${["#ffffff", "#ef4444", "#facc15", "#22c55e", "#3b82f6"]
              .map((col) => `<button data-act="editor-draw-color" data-color="${col}" style="width:26px;height:26px;border-radius:9999px;background:${col};border:2px solid ${ed.drawColor === col ? "#fff" : "rgba(255,255,255,0.25)"};transform:scale(${ed.drawColor === col ? 1.15 : 1});"></button>`)
              .join("")}
            <button data-act="editor-draw-undo" class="filter-chip">Undo</button>
            <button data-act="editor-draw-clear" class="filter-chip">Clear</button>
          </div>
        `
            : ed.activeTool === "filters"
            ? `
          <div class="editor-filter-row">
            ${CAM_FILTERS.map(
              (f) => `<button data-act="editor-set-filter" data-filter="${f.id}" class="filter-chip ${ed.filter === f.id ? "active" : ""}">${esc(f.label)}</button>`
            ).join("")}
          </div>
        `
            : `
          <div style="display:flex;flex-direction:column;align-items:center;gap:2px;">
            <span style="font-size:11px;opacity:0.75;line-height:1;">^</span>
            <button data-act="editor-tool" data-tool="filters" class="filter-chip" style="display:inline-flex;align-items:center;gap:6px;background:rgba(39,39,42,0.85);">
              ${icons.sparkles}<span>Filters${ed.filter !== "none" ? ` · ${esc(CAM_FILTERS.find((x) => x.id === ed.filter)?.label || "")}` : ""}</span>
            </button>
          </div>
        `
        }

        <div class="editor-caption-pill">
          <button data-act="editor-retake" class="cam-icon-btn" style="width:32px;height:32px;background:transparent;border:none;" title="Retake">${icons.camera}</button>
          <input id="editor-caption-in" type="text" value="${esc(ed.caption)}" placeholder="Add a caption" />
          <button data-act="editor-view-once" class="cam-icon-btn" style="width:32px;height:32px;${ed.viewOnce ? "background:#22c55e;color:#052e16;border-color:#22c55e;" : "background:transparent;border:none;"}" title="View Once">${icons.viewOnce}</button>
        </div>

        <div class="editor-footer-row">
          <span class="editor-recipient-pill">${esc(recipientName)}</span>
          <button data-act="editor-send" class="editor-send-btn" title="Send">${icons.send}</button>
        </div>
      </div>
    </div>
  `;
}

function renderSettingsPopupModal() {
  if (!appState.settingsPopupOpen || !appState.vault) return "";
  const p = appState.vault.profile;
  const q = (appState.settingsSearch || "").trim().toLowerCase();
  const linkedCount = (appState.vault.linkedDevices || []).length;
  const starredCount = getStarredMessages().length;
  const syncCount = (appState.syncOnlinePeers || []).length;

  const isSubView = Boolean(appState.settingsCat || appState.editingProfile || appState.sharingProfile);
  const subTitle = appState.editingProfile
    ? "Edit Profile"
    : appState.sharingProfile
      ? "Share Invite QR"
      : appState.settingsCat === "linked" && appState.linkedDeviceDetailId
        ? "Device info"
        : {
          account: "Account",
          privacy: "Privacy",
          chats: "Chats",
          appearance: "Appearance",
          notifications: "Notifications",
          storage: "Storage and data",
          linked: "Linked devices",
          help: "Help and feedback"
        }[appState.settingsCat] || "Settings";

  let bodyHtml = "";
  if (appState.editingProfile) {
    bodyHtml = renderEditProfileFormHtml();
  } else if (appState.sharingProfile) {
    const link = appState.activeInviteLink || `${getPublicWebOrigin()}/#inv=${appState.activeInviteToken || ""}`;
    const shortCode = appState.activeInviteShortCode || "";
    const qr = appState.activeInviteToken ? renderQrSvg(link, 176) : "";
    bodyHtml = `
      <div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;padding:6px 0;">
        <div style="padding:10px;border-radius:18px;background:#ffffff;">${qr}</div>
        <div style="font-size:13px;font-weight:600;">${esc(p.displayName)} <span class="txt-muted" style="font-weight:400;">${esc(p.username)}</span></div>
        ${
          shortCode
            ? `
          <div class="invite-short-code-box">
            <span class="invite-short-code-txt">${esc(shortCode)}</span>
            <button data-act="copy-invite-code" class="m-glass-circle" style="width:32px;height:32px;" title="Copy 5-char invite code" aria-label="Copy invite code">${icons.copy}</button>
          </div>
        `
            : ""
        }
        <div class="txt-muted" style="font-size:11px;font-family:monospace;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(link)}</div>
        <div style="display:flex;gap:8px;">
          <button data-act="copy-invite" class="liquid-orb" style="padding:8px 16px;border-radius:9999px;font-size:12px;font-weight:600;">Copy Link</button>
          <button data-act="close-share" class="liquid-capsule" style="padding:8px 16px;border-radius:9999px;font-size:12px;font-weight:600;">Done</button>
        </div>
      </div>
    `;
  } else if (appState.settingsCat) {
    bodyHtml = renderProfileSettingsDetail(true);
  } else {
    const match = (txt) => !q || txt.toLowerCase().includes(q);
    const group1 = [
      { act: "set-chat-filter", extra: 'data-filter="starred"', label: "Starred", icon: icons.star, right: starredCount ? String(starredCount) : "", closePopup: true },
      { act: "open-settings-cat", extra: 'data-cat="linked"', label: "Linked Devices", icon: icons.devices, right: linkedCount ? String(linkedCount) : "" }
    ].filter((it) => match(it.label));

    const group3 = [
      { cat: "account", label: "Account", icon: icons.lock },
      { cat: "privacy", label: "Privacy", icon: icons.shield },
      { cat: "chats", label: "Chats", icon: icons.chatsOutline },
      { cat: "appearance", label: "Appearance", icon: icons.palette },
      { cat: "notifications", label: "Notifications", icon: icons.bell },
      { cat: "storage", label: "Storage and data", icon: icons.database }
    ].filter((it) => match(it.label));

    bodyHtml = `
      <div class="desktop-search-box" style="margin-bottom:2px;">
        <span class="txt-muted" style="display:inline-flex;">${icons.search}</span>
        <input id="settings-search-in" type="text" value="${esc(appState.settingsSearch)}" placeholder="Search" style="flex:1;min-width:0;background:transparent;border:none;outline:none;font-size:13px;" />
      </div>

      ${
        !q || match(p.displayName) || match(p.statusNote || "")
          ? `
        <div class="settings-group">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;">
            <button data-act="open-edit-profile" style="display:flex;align-items:center;gap:12px;min-width:0;flex:1;text-align:left;">
              ${renderAvatar(p, 46)}
              <span style="min-width:0;">
                <span style="display:block;font-size:14.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.displayName)}</span>
                <span class="txt-muted" style="display:block;font-size:12px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.statusNote || p.username)}</span>
              </span>
            </button>
            <button data-act="open-share-qr" class="desktop-icon-btn" title="Share 1-Time Invite QR">${icons.qrScan}</button>
          </div>
        </div>
      `
          : ""
      }

      ${
        group1.length > 0
          ? `
        <div class="settings-group">
          ${group1
            .map(
              (it) => `
            <button data-act="${it.act}" ${it.extra} ${it.closePopup ? 'data-close-settings="1"' : ""} class="settings-row-btn">
              <span style="display:inline-flex;align-items:center;gap:12px;">${it.icon}<span>${it.label}</span></span>
              <span class="txt-muted" style="display:inline-flex;align-items:center;gap:6px;font-size:12px;">${it.right ? `<span>${esc(it.right)}</span>` : ""}${icons.chevron}</span>
            </button>
          `
            )
            .join("")}
        </div>
      `
          : ""
      }

      ${
        match("Chat history sync")
          ? `
        <div>
          <div class="settings-group">
            <button data-act="sync-now" class="settings-row-btn">
              <span style="display:inline-flex;align-items:center;gap:12px;">${icons.sync}<span>Chat history &amp; sync</span></span>
              <span class="txt-muted" style="display:inline-flex;align-items:center;gap:6px;font-size:12px;">${syncCount > 0 ? `<span style="color:var(--accent);">${syncCount} online</span>` : ""}${icons.chevron}</span>
            </button>
          </div>
          <div class="txt-muted" style="font-size:11px;padding:6px 10px 0 10px;">
            ${linkedCount > 0 ? `Synced across ${linkedCount + 1} devices · E2EE real-time + offline queue` : "Link another phone or computer to sync all chats automatically."}
          </div>
        </div>
      `
          : ""
      }

      ${
        group3.length > 0
          ? `
        <div class="settings-group">
          ${group3
            .map(
              (it) => `
            <button data-act="open-settings-cat" data-cat="${it.cat}" class="settings-row-btn">
              <span style="display:inline-flex;align-items:center;gap:12px;">${it.icon}<span>${it.label}</span></span>
              <span class="txt-muted" style="display:inline-flex;">${icons.chevron}</span>
            </button>
          `
            )
            .join("")}
        </div>
      `
          : ""
      }

      ${
        match("Help and feedback")
          ? `
        <div class="settings-group">
          <button data-act="open-settings-cat" data-cat="help" class="settings-row-btn">
            <span style="display:inline-flex;align-items:center;gap:12px;">${icons.shield}<span>Help and feedback</span></span>
            <span class="txt-muted" style="display:inline-flex;">${icons.chevron}</span>
          </button>
        </div>
      `
          : ""
      }
    `;
  }

  return `
    <div class="modal-backdrop" data-act="close-settings-popup">
      <div class="settings-modal-card" role="dialog" aria-label="Settings">
        <div class="settings-modal-head">
          ${
            isSubView
              ? `<button data-act="${appState.editingProfile ? "cancel-edit-profile" : appState.sharingProfile ? "close-share" : "settings-back"}" class="desktop-icon-btn" title="Back">${icons.back}</button>`
              : `<button data-act="close-settings-popup" class="desktop-icon-btn" title="Close">${icons.close}</button>`
          }
          <span style="font-size:14px;font-weight:700;">${esc(subTitle)}</span>
          <span style="width:30px;"></span>
        </div>
        <div class="settings-modal-body">${bodyHtml}</div>
      </div>
    </div>
  `;
}

function renderEditSidebarModal() {
  if (!appState.editSidebarOpen || !appState.vault) return "";
  const hidden = appState.vault.prefs?.sidebarHidden || {};
  const items = [
    { key: "calls", label: "Calls", icon: icons.phone },
    { key: "invite", label: "1-Time Invite", icon: icons.qrScan },
    { key: "linked", label: "Linked Devices", icon: icons.devices },
    { key: "archived", label: "Archived", icon: icons.archive },
    { key: "starred", label: "Starred", icon: icons.star }
  ];
  return `
    <div class="modal-backdrop" data-act="close-edit-sidebar">
      <div class="settings-modal-card" style="max-width:340px;height:auto;" role="dialog" aria-label="Edit sidebar">
        <div class="settings-modal-head">
          <button data-act="close-edit-sidebar" class="desktop-icon-btn" title="Close">${icons.close}</button>
          <span style="font-size:14px;font-weight:700;">Edit sidebar</span>
          <span style="width:30px;"></span>
        </div>
        <div class="settings-modal-body">
          <div class="settings-group">
            ${items
              .map((it) => {
                const visible = !hidden[it.key];
                return `
                  <button data-act="toggle-sidebar-item" data-key="${it.key}" class="settings-row-btn">
                    <span style="display:inline-flex;align-items:center;gap:12px;">${it.icon}<span>${it.label}</span></span>
                    <span style="width:38px;height:22px;border-radius:9999px;padding:2px;display:inline-flex;align-items:center;justify-content:${visible ? "flex-end" : "flex-start"};background:${visible ? "var(--accent)" : "var(--liquid-strong)"};transition:all 0.2s;">
                      <span style="width:18px;height:18px;border-radius:9999px;background:#fff;"></span>
                    </span>
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderModals() {
  let html = "";
  html += renderSettingsPopupModal();
  html += renderEditSidebarModal();
  if (appState.qrScannerOpen) {
    const isLinkScan = Boolean(appState.qrScannerForLink);
    html += `
      <div class="modal-backdrop">
        <div class="liquid-bar modal-card ld-scan-modal" style="display:flex;flex-direction:column;gap:12px;text-align:center;">
          <div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;">
            <button data-act="close-qr-scanner" class="liquid-capsule circle-btn" style="width:32px;height:32px;">${icons.close}</button>
            <span style="font-size:15px;font-weight:700;">${isLinkScan ? "Scan QR code" : "Scan Friend's QR Code"}</span>
            <span style="width:32px;"></span>
          </div>
          <div class="txt-muted" style="position:relative;z-index:2;font-size:12.5px;line-height:1.4;">
            ${isLinkScan ? "Open Hussh on another phone, desktop app, or web to link." : "Point camera at a Hussh 1-Time Invite QR"}
          </div>
          <div style="position:relative;z-index:2;width:100%;height:250px;border-radius:20px;overflow:hidden;background:#000;">
            <video id="qr-scan-video" autoplay playsinline muted style="width:100%;height:100%;object-fit:cover;display:block;"></video>
            <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;">
              <div style="width:166px;height:166px;border:2px solid rgba(255,255,255,0.75);border-radius:22px;box-shadow:0 0 0 999px rgba(0,0,0,0.42);"></div>
            </div>
          </div>
          <div style="position:relative;z-index:2;display:flex;gap:8px;justify-content:center;">
            <button data-act="flip-qr-scanner" class="liquid-capsule" style="padding:9px 14px;border-radius:9999px;font-size:12px;display:inline-flex;align-items:center;gap:6px;">${icons.flip}<span>Flip Cam</span></button>
            <label class="liquid-orb" style="padding:9px 16px;border-radius:9999px;font-size:12px;font-weight:600;cursor:pointer;">
              Scan from Photo
              <input id="pick-qr-image" type="file" accept="image/*" class="hidden" />
            </label>
          </div>
          ${
            isLinkScan
              ? `
            <div style="position:relative;z-index:2;padding-top:4px;">
              ${
                appState.qrLinkCodeInputOpen
                  ? `
                <form id="link-device-form" style="display:flex;gap:8px;">
                  <input id="link-device-input" type="text" placeholder="Paste veil://link/... code" required autofocus class="liquid-bar" style="flex:1;min-width:0;padding:9px 14px;border-radius:9999px;font-size:12.5px;outline:none;" />
                  <button type="submit" class="ld-primary-btn" style="width:auto;padding:9px 16px;font-size:12.5px;">Link</button>
                </form>
              `
                  : `<button data-act="toggle-qr-paste-code" style="color:#22c55e;font-size:13px;font-weight:600;">Link with code instead</button>`
              }
            </div>
          `
              : ""
          }
        </div>
      </div>
    `;
  }
  if (appState.camUi.open) {
    html += renderCameraScreenHtml();
  }
  if (appState.mediaEditor) {
    html += renderMediaEditorHtml();
  }
  if (appState.videoPreviewData) {
    const vd = appState.videoPreviewData;
    const fCss = camFilterCss(vd.filter || "none");
    html += `
      <div class="photo-lightbox" data-act="close-video-view">
        <div class="photo-lightbox-top">
          <button data-act="close-video-view" class="liquid-capsule circle-btn" style="width:38px;height:38px;">${icons.close}</button>
          ${!vd.viewOnce ? `<a href="${esc(vd.src)}" download="veil-video.webm" class="liquid-bar liquid-bar-btn" style="padding:8px 14px;border-radius:9999px;font-size:12px;font-weight:600;display:inline-flex;align-items:center;gap:6px;text-decoration:none;"><span style="position:relative;z-index:2;display:inline-flex;">${icons.download}</span><span style="position:relative;z-index:2;">Save</span></a>` : `<span class="liquid-bar" style="padding:6px 12px;border-radius:9999px;font-size:12px;"><span style="position:relative;z-index:2;">View Once</span></span>`}
        </div>
        <div class="photo-lightbox-stage">
          <video id="view-once-video-el" src="${esc(ensurePlayableMediaUrl(vd.src))}" preload="auto" autoplay ${vd.asGif ? "loop muted" : ""} playsinline webkit-playsinline style="max-width:100%;max-height:100%;border-radius:14px;filter:${fCss};cursor:pointer;"></video>
        </div>
        ${
          vd.asGif
            ? `<div style="height:18px;"></div>`
            : `
          <div class="video-fs-controls">
            <button type="button" id="vid-fs-play-btn" class="vid-fs-icon-btn" aria-label="Play or Pause">${icons.pause}</button>
            <span id="vid-fs-cur" class="vid-fs-time">0:00</span>
            <input id="vid-fs-seek" class="vid-fs-seek" type="range" min="0" max="1000" value="0" aria-label="Seek video" />
            <span id="vid-fs-dur" class="vid-fs-time">0:00</span>
            <button type="button" id="vid-fs-mute-btn" class="vid-fs-icon-btn" aria-label="Mute or Unmute">${icons.volOn}</button>
          </div>
        `
        }
      </div>
    `;
  }
  if (appState.contactPickerOpen) {
    html += `
      <div class="modal-backdrop">
        <div class="liquid-bar modal-card" style="display:flex;flex-direction:column;gap:12px;">
          <div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:13px;font-weight:600;">Send Contact</span>
            <button data-act="close-contact-picker" class="liquid-capsule circle-btn" style="width:28px;height:28px;">${icons.close}</button>
          </div>
          <div class="divide-list" style="position:relative;z-index:2;max-height:260px;overflow-y:auto;">
            ${appState.vault.contacts
              .map(
                (c) => `
              <button data-act="send-contact-card" data-id="${esc(c.id)}" style="width:100%;padding:10px 4px;display:flex;align-items:center;justify-content:space-between;">
                <span style="display:flex;align-items:center;gap:10px;">${renderAvatar(c, 34)}<span style="font-size:13px;font-weight:500;">${esc(c.name)}</span></span>
                <span style="font-size:12px;color:var(--accent);">Send</span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>
      </div>
    `;
  }
  if (appState.forwardMsgId) {
    html += `
      <div class="modal-backdrop">
        <div class="liquid-bar modal-card" style="display:flex;flex-direction:column;gap:12px;">
          <div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:13px;font-weight:600;">Forward To</span>
            <button data-act="close-forward" class="liquid-capsule circle-btn" style="width:28px;height:28px;">${icons.close}</button>
          </div>
          <div class="divide-list" style="position:relative;z-index:2;max-height:260px;overflow-y:auto;">
            ${appState.vault.contacts
              .map(
                (c) => `
              <button data-act="forward-to" data-id="${esc(c.id)}" style="width:100%;padding:10px 4px;display:flex;align-items:center;justify-content:space-between;">
                <span style="display:flex;align-items:center;gap:10px;">${renderAvatar(c, 34)}<span style="font-size:13px;font-weight:500;">${esc(c.name)}</span></span>
                <span class="liquid-orb" style="padding:5px 12px;border-radius:9999px;font-size:11px;font-weight:600;">Send</span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>
      </div>
    `;
  }
  if (appState.contactInfoId) {
    const infoC = getContact(appState.contactInfoId);
    if (infoC) {
      const online = Boolean(appState.onlineByContact[infoC.id]);
      const msgs = getMsgs(infoC.id);
      const isLight = resolveEffectiveLightTheme();
      let cardBodyHtml = "";
      if (appState.desktopInfoView === "media-vault") {
        cardBodyHtml = renderMediaVaultScreenHtml({ c: infoC, msgs, tab: appState.mediaVaultTab, mediaUrlMap: resolvedMediaCache, icons, esc, inModal: true });
      } else if (appState.desktopInfoView === "chat-theme") {
        cardBodyHtml = renderChatThemeScreenHtml({
          c: infoC,
          prefs: appState.vault?.prefs,
          isLight,
          resetMenuOpen: appState.themeResetMenuOpen,
          bubblePickerOpen: appState.bubblePickerOpen,
          icons,
          esc,
          inModal: true
        });
      } else if (appState.desktopInfoView === "disappearing") {
        cardBodyHtml = renderDisappearingScreenHtml({ c: infoC, prefs: appState.vault?.prefs, icons, esc, inModal: true });
      } else {
        cardBodyHtml = renderContactInfoScreenHtml({ c: infoC, msgs, prefs: appState.vault?.prefs, online, icons, esc, renderAvatar, inModal: true });
      }
      html += `
        <div class="modal-backdrop" data-act="close-contact-info">
          <div class="settings-modal-card desktop-contact-info-card" role="dialog" aria-label="Contact Info">
            ${cardBodyHtml}
          </div>
        </div>
      `;
    }
  }
  if (appState.mediaLightbox) {
    const lb = appState.mediaLightbox;
    const cur = lb.items?.[lb.index] || null;
    const playUrl = cur?.isVideo && (cur.src || resolvedMediaCache.get(cur.id))
      ? ensurePlayableMediaUrl(cur.src || resolvedMediaCache.get(cur.id))
      : cur?.src || (cur?.id ? resolvedMediaCache.get(cur.id) : "") || "";
    html += renderUnifiedMediaLightboxHtml({ lightbox: lb, playUrl, icons, esc });
  }
  if (appState.photoPreviewSrc) {
    html += `
      <div class="photo-lightbox" data-act="close-photo-view">
        <div class="photo-lightbox-top">
          <button data-act="close-photo-view" class="liquid-capsule circle-btn" style="width:38px;height:38px;">${icons.close}</button>
          ${appState.photoPreviewViewOnceId ? `<span class="liquid-bar" style="padding:6px 12px;border-radius:9999px;font-size:12px;"><span style="position:relative;z-index:2;">View Once</span></span>` : `<a href="${esc(appState.photoPreviewSrc)}" download="veil-photo.jpg" class="liquid-bar liquid-bar-btn" style="padding:8px 14px;border-radius:9999px;font-size:12px;font-weight:600;display:inline-flex;align-items:center;gap:6px;text-decoration:none;"><span style="position:relative;z-index:2;display:inline-flex;">${icons.download}</span><span style="position:relative;z-index:2;">Save</span></a>`}
        </div>
        <div class="photo-lightbox-stage">
          <img src="${esc(appState.photoPreviewSrc)}" alt="Full Photo" />
        </div>
      </div>
    `;
  }
  if (appState.passcodeModal) {
    const pm = appState.passcodeModal;
    html += `
      <div class="modal-backdrop" data-act="close-passcode-modal">
        <div class="settings-modal-card" style="max-width:340px;height:auto;" role="dialog" aria-label="${esc(pm.title || "Enter Passcode")}">
          <div class="settings-modal-head">
            <button data-act="close-passcode-modal" class="desktop-icon-btn" title="Close">${icons.close}</button>
            <span style="font-size:14px;font-weight:700;">${esc(pm.title || "Enter Passcode")}</span>
            <span style="width:30px;"></span>
          </div>
          <div class="settings-modal-body">
            <form id="passcode-modal-form" style="display:flex;flex-direction:column;gap:12px;">
              <div class="txt-muted" style="font-size:12px;">${esc(pm.subtitle || "")}</div>
              <input id="passcode-modal-input" type="${esc(pm.inputType || "password")}" value="${esc(pm.initialValue || "")}" minlength="${Number(pm.minLength ?? 4)}" placeholder="${esc(pm.placeholder || "Enter passcode")}" required autofocus class="liquid-bar" style="padding:11px 14px;border-radius:12px;font-size:13px;outline:none;" />
              ${
                pm.bioLabel
                  ? `
                <button type="button" data-act="chat-bio-unlock-btn" class="liquid-capsule" style="padding:9px 14px;border-radius:9999px;font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;gap:7px;">
                  ${icons.bio}<span>Use ${esc(pm.bioLabel)}</span>
                </button>
              `
                  : ""
              }
              <div style="display:flex;gap:8px;justify-content:flex-end;">
                <button type="button" data-act="close-passcode-modal" class="liquid-capsule" style="padding:8px 14px;border-radius:9999px;font-size:12px;font-weight:600;">Cancel</button>
                <button type="submit" class="liquid-orb" style="padding:8px 16px;border-radius:9999px;font-size:12px;font-weight:600;">${esc(pm.confirmLabel || "Confirm")}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;
  }
  const activeChatContact = getContact();
  if (appState.attachOpen && activeChatContact) {
    let anchor = appState.attachAnchor || null;
    if (window.innerWidth >= 768) {
      const plusBtn =
        document.getElementById("composer-left-btn") ||
        document.querySelector('[data-act="composer-left"], [data-act="toggle-attach"]');
      if (plusBtn) {
        const r = plusBtn.getBoundingClientRect();
        anchor = {
          left: Math.max(12, Math.min(window.innerWidth - 276, Math.round(r.left))),
          bottom: Math.max(64, Math.round(window.innerHeight - r.top + 10))
        };
        appState.attachAnchor = anchor;
      }
    }
    html += renderPlusAttachMenuHtml({ icons, isMobile: window.innerWidth < 768, anchor });
  }
  if (appState.stickersOpen && activeChatContact) {
    html += renderStickersSheetHtml({ icons });
  }
  if (appState.drawingOpen && activeChatContact) {
    html += renderDrawingModalHtml({ drawColor: appState.drawColor || "#ffffff", icons });
  }
  if (appState.gallerySheetOpen && activeChatContact) {
    html += renderQuickGallerySheetHtml({
      items: buildQuickGalleryItems(),
      albums: appState.galleryAlbums || [],
      hasMore: Boolean(appState.galleryNativeHasMore),
      nativeStatus: appState.galleryNativeStatus || "default",
      selectedIds: appState.gallerySelectedIds,
      tab: appState.galleryTab || "photos",
      activeAlbum: appState.galleryActiveAlbum,
      activeAlbumTitle: appState.galleryActiveAlbumTitle || "",
      expanded: Boolean(appState.galleryExpanded),
      hd: appState.galleryHd !== false,
      singlePick: Boolean(appState.galleryFromCamera),
      icons,
      esc
    });
  }
  if (appState.chatHeaderMenuOpen && activeChatContact) {
    html += renderChatMenuSheetHtml({ c: activeChatContact, icons, esc, renderAvatar });
  }
  if (appState.muteSheetOpen && activeChatContact) {
    html += renderMuteSheetHtml({ c: activeChatContact, icons });
  }
  if (appState.msgActionModalId && activeChatContact) {
    const targetMsg = getMsgs(activeChatContact.id).find((x) => x.id === appState.msgActionModalId);
    if (targetMsg) {
      html += renderMsgActionOverlayHtml({
        msg: targetMsg,
        anchor: appState.msgActionAnchor,
        moreOpen: appState.msgActionMoreOpen,
        icons,
        esc,
        focusedBubbleHtml: renderBubbleCardOnlyHtml(targetMsg)
      });
    }
  }
  if (appState.mediaTileMenu) {
    const mtC = getContact(appState.mediaTileMenu.contactId || appState.contactInfoId || appState.selectedContactId);
    const mtM = mtC ? getMsgs(mtC.id).find((x) => x.id === appState.mediaTileMenu.msgId) : null;
    if (mtM && !mtM.deleted) {
      const isVid = Boolean((mtM.video && !String(mtM.video.src || "").startsWith("data:image/")) || mtM.localMediaRef?.type === "video");
      const thumbSrc = resolvedMediaCache.get(mtM.id) || mtM.video?.poster || mtM.photo || mtM.mediaPreview || mtM.video?.src || "";
      html += renderMediaTileActionOverlayHtml({ msg: mtM, src: thumbSrc, isVideo: isVid, icons, esc });
    }
  }
  if (appState.deleteSheetOpen && activeChatContact) {
    const msgs = getMsgs(activeChatContact.id);
    const selMsgs = msgs.filter((x) => appState.selectedMsgIds.includes(x.id));
    if (selMsgs.length > 0) {
      html += renderDeleteConfirmSheetHtml({ selectedMsgs: selMsgs, icons });
    }
  }
  if (appState.accountSwitcherOpen) {
    html += renderAccountSwitcherSheetHtml({
      profiles: appState.profiles || [],
      activeProfileId: appState.activeProfileId,
      getAcctMeta: getAccountCardMeta,
      icons,
      esc
    });
  }
  if (appState.chatRowMoreSheetId) {
    const moreC = getContact(appState.chatRowMoreSheetId);
    if (moreC) {
      html += renderChatRowMoreSheetHtml({ c: moreC, icons, esc, renderAvatar });
    }
  }
  if (appState.callRowMoreSheetLogId) {
    const logItem = getNormalizedCallLogs().find((l) => l.id === appState.callRowMoreSheetLogId);
    if (logItem) {
      html += renderCallRowMoreSheetHtml({
        log: logItem,
        contact: getContact(logItem.contactId),
        icons,
        esc,
        renderAvatar
      });
    }
  }
  if (appState.callRowActionLogId) {
    const logItem = getNormalizedCallLogs().find((l) => l.id === appState.callRowActionLogId);
    if (logItem) {
      html += renderCallRowActionMenuHtml({
        log: logItem,
        contact: getContact(logItem.contactId),
        moreOpen: Boolean(appState.callRowActionMoreOpen),
        icons,
        esc,
        renderAvatar
      });
    }
  }
  if (appState.usUnlocked && appState.usSettingsOpen) {
    const us = ensureUsSectionVault();
    const bioLbl = chatLockPlatformLabel() || "";
    const bioSup = Boolean(bioLbl && appState.biometricAvailable && hasNativeBiometricBridge());
    const partnerCandidates = (appState.vault.contacts || []).filter((x) => !x.blocked);
    html += renderUsSettingsSheetHtml({ us, contacts: partnerCandidates, bioLabel: bioLbl, bioSupported: bioSup, icons, esc });
  }
  if (appState.callsPickerKind) {
    const pickKind = appState.callsPickerKind;
    html += `
      <div class="m-sheet-backdrop" data-act="close-call-contact-picker">
        <div class="m-bottom-sheet" role="dialog" aria-modal="true" aria-label="Start ${pickKind === "video" ? "Video" : "Voice"} Call">
          <div class="m-bottom-sheet-head">
            <span style="width:36px;"></span>
            <span style="font-size:16px;font-weight:700;">Start ${pickKind === "video" ? "Video" : "Voice"} Call</span>
            <button data-act="close-call-contact-picker" class="m-glass-circle" style="width:36px;height:36px;" aria-label="Close">${icons.close}</button>
          </div>
          <div class="m-card-group">
            ${
              appState.vault.contacts.length === 0
                ? `<div class="txt-muted" style="padding:18px;text-align:center;font-size:13px;">No contacts paired yet.</div>`
                : appState.vault.contacts
                    .map(
                      (c) => `
                  <button data-act="start-call" data-id="${esc(c.id)}" data-kind="${esc(pickKind)}" class="m-card-row" style="justify-content:space-between;">
                    <span style="display:flex;align-items:center;gap:11px;min-width:0;">
                      ${renderAvatar(c, 36)}
                      <span style="font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(c.name)}</span>
                    </span>
                    <span style="color:var(--accent);display:inline-flex;">${pickKind === "video" ? icons.video : icons.phone}</span>
                  </button>
                `
                    )
                    .join("")
            }
          </div>
          <div class="m-card-group">
            <button data-act="open-invite" class="m-card-row m-row-green" style="justify-content:center;gap:8px;font-weight:600;">
              <span>+</span><span>Add New Contact</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }
  return html;
}

async function applyActiveCallAudioRoute(explicitRoute = null, explicitKind = null) {
  const call = appState.callOverlay;
  if (!call || call.incoming) return;
  const desktop = isDesktopDevice();
  const ra = document.getElementById("remote-audio");
  const rv = document.getElementById("remote-video");
  const els = [ra, rv].filter(Boolean);

  let targetRoute = explicitRoute || call.audioRoute || (desktop ? "default" : (call.kind === "video" ? "speaker" : "earpiece"));
  if (!explicitRoute && !call.routeChosenByUser) {
    const info = await net.getAvailableAudioRoutes().catch(() => null);
    if (info) {
      call.audioRoutes = info.routes || [];
      if (!desktop && info.hasBluetooth) {
        targetRoute = "bluetooth";
      } else if (desktop && info.hasBluetooth) {
        const btRoute = (info.routes || []).find((r) => r.kind === "bluetooth");
        if (btRoute) targetRoute = btRoute.id;
      }
    }
  }
  if (desktop && targetRoute === "earpiece") targetRoute = "default";

  const res = await net.setAudioRoute(targetRoute, els).catch(() => null);
  const applied = res?.route || targetRoute;
  const resolvedKind = explicitKind || (applied === "bluetooth" ? "bluetooth" : applied === "earpiece" ? "earpiece" : applied === "wired" ? "wired" : "speaker");
  call.audioRoute = resolvedKind === "bluetooth" && !desktop ? "bluetooth" : applied;
  call.speakerOn = desktop ? true : resolvedKind === "speaker";
  await net.setProximitySensor(!desktop && !call.incoming && resolvedKind === "earpiece").catch(() => {});
  renderCallLayer();
}

function attachMediaStreams() {
  const rv = document.getElementById("remote-video");
  const ra = document.getElementById("remote-audio");
  const lv = document.getElementById("local-video");
  const remTracks = appState.remoteStream ? appState.remoteStream.getTracks() : [];
  const remCountStr = String(remTracks.length);

  if (rv && appState.remoteStream) {
    const isNewStream = rv.srcObject !== appState.remoteStream;
    const tracksGrew = rv.dataset.trackCount !== remCountStr;
    if (isNewStream) {
      rv.srcObject = appState.remoteStream;
      rv.onloadedmetadata = () => rv.play().catch(() => {});
    }
    rv.dataset.trackCount = remCountStr;
    rv.muted = false;
    rv.volume = 1;
    if (isNewStream || tracksGrew || rv.paused) {
      rv.play().catch(() => {});
    }
  }
  if (ra && appState.remoteStream) {
    const isNewStream = ra.srcObject !== appState.remoteStream;
    const tracksGrew = ra.dataset.trackCount !== remCountStr;
    if (isNewStream) {
      ra.srcObject = appState.remoteStream;
      ra.onloadedmetadata = () => ra.play().catch(() => {});
      ra.onplaying = () => {
        if (!isDesktopDevice() && appState.callOverlay && !appState.callOverlay.incoming && appState.callOverlay.audioRoute === "earpiece") {
          setTimeout(() => {
            if (appState.callOverlay && !appState.callOverlay.incoming && appState.callOverlay.audioRoute === "earpiece") {
              net.setAudioRoute("earpiece", [ra, rv].filter(Boolean)).catch(() => {});
            }
          }, 350);
        }
      };
    }
    ra.dataset.trackCount = remCountStr;
    ra.muted = false;
    ra.volume = 1;
    if (isNewStream || tracksGrew || ra.paused) {
      ra.play().catch(() => {});
    }
  }
  if (lv && appState.localStream) {
    if (lv.srcObject !== appState.localStream) {
      lv.srcObject = appState.localStream;
      lv.muted = true;
      lv.play().catch(() => {});
    }
  }
}

function renderNotifBanner() {
  const b = appState.bannerNotif;
  if (!b) return "";
  return `
    <div data-act="open-notif-banner" data-id="${esc(b.contactId)}" class="liquid-bar notif-banner">
      <div style="position:relative;z-index:2;display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
        ${renderAvatar(b.contact || { name: b.title }, 36)}
        <div style="min-width:0;">
          <div style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(b.title)}</div>
          <div class="txt-muted" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(b.body)}</div>
        </div>
      </div>
      <button data-act="close-notif-banner" class="liquid-capsule circle-btn" style="position:relative;z-index:2;width:26px;height:26px;">${icons.close}</button>
    </div>
  `;
}

function renderChatContextMenu() {
  const cm = appState.chatContextMenu;
  if (!cm || !appState.vault) return "";
  const c = getContact(cm.contactId);
  if (!c) return "";
  const isOpen = appState.screen === "chat" && appState.selectedContactId === c.id;
  const unread = (appState.unreadByContact[c.id] || 0) > 0;

  return `
    <div class="chat-ctx-backdrop" data-act="close-chat-ctx">
      <div class="chat-ctx-menu" style="left:${Math.round(cm.x)}px;top:${Math.round(cm.y)}px;" role="menu">
        ${isOpen ? `<button data-act="ctx-close-chat" data-id="${esc(c.id)}" class="chat-ctx-item" role="menuitem"><span>Close Chat</span></button>` : ""}
        <button data-act="ctx-toggle-unread" data-id="${esc(c.id)}" class="chat-ctx-item" role="menuitem"><span>${unread ? "Mark as read" : "Mark as unread"}</span></button>
        <button data-act="ctx-toggle-archive" data-id="${esc(c.id)}" class="chat-ctx-item" role="menuitem"><span>${c.archived ? "Unarchive" : "Archive"}</span></button>
        <button data-act="ctx-toggle-pin" data-id="${esc(c.id)}" class="chat-ctx-item" role="menuitem"><span>${c.pinned ? "Unpin" : "Pin"}</span></button>
        <button data-act="ctx-toggle-block" data-id="${esc(c.id)}" class="chat-ctx-item" role="menuitem"><span>${c.blocked ? `Unblock ${esc(c.name)}` : `Block ${esc(c.name)}`}</span></button>
        <button data-act="ctx-toggle-mute" data-id="${esc(c.id)}" class="chat-ctx-item" role="menuitem"><span>${c.muted ? "Unmute" : "Mute"}</span><span class="txt-muted" style="font-size:11px;">${c.muted ? "Muted" : ""}</span></button>
        <button data-act="toggle-contact-lock" data-id="${esc(c.id)}" class="chat-ctx-item" role="menuitem"><span>${c.locked ? "Unlock chat" : "Lock chat"}</span><span class="txt-muted" style="font-size:11px;">${c.locked ? "Locked" : ""}</span></button>
        <div class="chat-ctx-sep"></div>
        <button data-act="ctx-contact-info" data-id="${esc(c.id)}" class="chat-ctx-item" role="menuitem"><span>Contact info</span></button>
        <button data-act="ctx-export-chat" data-id="${esc(c.id)}" class="chat-ctx-item" role="menuitem"><span>Export chat</span></button>
        <button data-act="ctx-clear-chat" data-id="${esc(c.id)}" class="chat-ctx-item" role="menuitem"><span>Clear chat</span></button>
        <button data-act="ctx-delete-chat" data-id="${esc(c.id)}" class="chat-ctx-item danger" role="menuitem"><span>Delete chat</span></button>
      </div>
    </div>
  `;
}

function renderOtaUpdateModalHtml() {
  const om = appState.otaModal;
  if (!om) return "";
  const isUpdating = om.stage === "updating";
  const isWhatsNew = om.stage === "whats-new";
  const pct = Math.max(0, Math.min(100, Math.round(Number(om.progress) || 0)));
  const sizeLabel = om.totalBytes > 0 ? formatBytes(om.totalBytes) : "";
  const changelog = Array.isArray(om.changelog) && om.changelog.length > 0 ? om.changelog : APP_CHANGELOG;

  return `
    <div class="modal-backdrop ota-backdrop" ${isWhatsNew ? 'data-act="dismiss-whats-new"' : ""}>
      <div class="ota-update-card" role="dialog" aria-modal="true" aria-label="Hussh App Update">
        <img src="/icon.png" alt="Hussh" class="ota-app-icon" />
        <div style="font-size:19px;font-weight:700;letter-spacing:-0.015em;">
          ${isWhatsNew ? "Hussh Updated" : isUpdating ? "Updating Hussh" : "Update Required"}
        </div>
        <div class="ota-ver-pill">
          ${esc(om.displayVer || `v${APP_VERSION}`)}${sizeLabel && !isWhatsNew ? ` · ${esc(sizeLabel)}` : ""}
        </div>
        ${
          isWhatsNew
            ? `
          <div class="txt-muted" style="font-size:12.5px;margin-top:2px;">What's new &amp; fixed in this release:</div>
          <ul class="ota-changelog-list">
            ${changelog.slice(0, 6).map((item) => `<li>${esc(item)}</li>`).join("")}
          </ul>
          <button data-act="dismiss-whats-new" class="ld-primary-btn" style="width:100%;padding:11px;font-size:13.5px;margin-top:4px;">Got it</button>
        `
            : isUpdating
              ? `
          <div id="ota-status-txt" class="txt-muted" style="font-size:13px;margin-top:4px;min-height:18px;">${esc(om.statusText || "Downloading update...")}</div>
          <div class="ota-progress-track">
            <div id="ota-progress-fill" class="ota-progress-fill" style="width:${pct}%;"></div>
          </div>
          <div id="ota-progress-pct" style="font-size:13px;font-weight:700;color:var(--accent);font-variant-numeric:tabular-nums;">${pct}%</div>
        `
              : `
          <div class="txt-muted" style="font-size:13px;line-height:1.45;margin-top:4px;">
            A new update for Hussh (${esc(om.platform || "this device")}) must be installed before continuing. Updating takes a few seconds and restarts automatically.
          </div>
          <button data-act="start-ota-update" class="ld-primary-btn" style="width:100%;padding:12px;font-size:14px;margin-top:10px;">Update Now</button>
        `
        }
      </div>
    </div>
  `;
}

function bindFullscreenVideoControls() {
  const vid = document.getElementById("view-once-video-el");
  if (!vid || vid.dataset.fsBound === "1") return;
  vid.dataset.fsBound = "1";
  const playBtn = document.getElementById("vid-fs-play-btn");
  const bottomPlayBtn = document.getElementById("wa-lb-bottom-play");
  const centerPlayBtn = document.getElementById("wa-lb-center-play");
  const muteBtn = document.getElementById("vid-fs-mute-btn");
  const seek = document.getElementById("vid-fs-seek");
  const curEl = document.getElementById("vid-fs-cur");
  const durEl = document.getElementById("vid-fs-dur");

  const syncUi = () => {
    const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 0;
    const cur = Number.isFinite(vid.currentTime) ? vid.currentTime : 0;
    if (curEl) curEl.textContent = formatSecClock(Math.floor(cur), true);
    if (durEl && dur > 0) durEl.textContent = formatSecClock(Math.floor(dur), true);
    if (seek && dur > 0 && !seek.dataset.scrubbing) {
      seek.value = String(Math.round((cur / dur) * 1000));
    }
    const ico = vid.paused ? icons.play : icons.pause;
    if (playBtn) playBtn.innerHTML = ico;
    if (bottomPlayBtn) bottomPlayBtn.innerHTML = ico;
    if (centerPlayBtn) centerPlayBtn.classList.toggle("hidden", !vid.paused);
    if (muteBtn) muteBtn.innerHTML = vid.muted ? icons.volOff : icons.volOn;
  };

  const togglePlay = () => {
    if (vid.paused) vid.play().catch(() => {});
    else vid.pause();
    syncUi();
  };

  if (!vid.closest(".wa-lightbox")) {
    vid.addEventListener("click", (e) => {
      e.stopPropagation();
      togglePlay();
    });
  }
  centerPlayBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePlay();
  });
  bottomPlayBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePlay();
  });
  playBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePlay();
  });
  muteBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    vid.muted = !vid.muted;
    syncUi();
  });
  if (seek) {
    const applySeek = () => {
      const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 0;
      if (dur > 0) {
        vid.currentTime = (Number(seek.value) / 1000) * dur;
      }
      syncUi();
    };
    seek.addEventListener("pointerdown", () => { seek.dataset.scrubbing = "1"; });
    seek.addEventListener("pointerup", () => { delete seek.dataset.scrubbing; });
    seek.addEventListener("input", applySeek);
    seek.addEventListener("change", () => {
      delete seek.dataset.scrubbing;
      applySeek();
    });
  }
  vid.addEventListener("loadedmetadata", syncUi);
  vid.addEventListener("durationchange", syncUi);
  vid.addEventListener("timeupdate", syncUi);
  vid.addEventListener("play", syncUi);
  vid.addEventListener("pause", syncUi);
  vid.addEventListener("ended", syncUi);
  syncUi();
}

async function preloadMediaLightboxNeighbors(lb) {
  if (!lb || !Array.isArray(lb.items)) return;
  const msgs = lb.contactId ? getMsgs(lb.contactId) : [];
  const byId = new Map(msgs.map((m) => [m.id, m]));
  const idx = lb.index || 0;
  const order = [];
  for (let d = 0; d <= 3; d += 1) {
    if (idx + d < lb.items.length) order.push(idx + d);
    if (d > 0 && idx - d >= 0) order.push(idx - d);
  }
  for (let i = 0; i < lb.items.length; i += 1) {
    if (!order.includes(i) && !lb.items[i].thumb) order.push(i);
  }
  for (const i of order) {
    if (appState.mediaLightbox !== lb) return;
    const item = lb.items[i];
    if (!item) continue;
    let raw = item.src;
    if (!raw && byId.size > 0) {
      const m = byId.get(item.id);
      if (m) {
        raw = await loadMessageMediaSrc(m).catch(() => "");
        if (raw) item.src = raw;
      }
    }
    if (raw && !item.playSrc) {
      item.playSrc = ensurePlayableMediaUrl(raw);
    }
    if (!item.isVideo && item.playSrc) {
      item.thumb = item.thumb || item.playSrc;
      const pre = new Image();
      pre.src = item.playSrc;
      pre.decode?.().catch(() => {});
    } else if (item.isVideo && !item.thumb && item.poster) {
      item.thumb = item.poster;
    }
    if (appState.mediaLightbox !== lb) return;
    if (Math.abs(i - lb.index) <= 2) {
      const slide = document.querySelector(`.wa-lb-slide[data-idx="${i}"]`);
      if (slide) {
        const isCurr = i === lb.index;
        const wrap = slide.querySelector(".wa-lb-media-wrap");
        const nextUrl = item.playSrc || item.src || item.poster || "";
        if (wrap && !wrap.querySelector(".wa-lb-media") && nextUrl) {
          slide.innerHTML = renderLightboxSlideInnerHtml(item, isCurr, icons, esc, nextUrl);
          if (isCurr && item.isVideo) bindFullscreenVideoControls();
        } else if (wrap && nextUrl) {
          const mediaEl = wrap.querySelector(".wa-lb-media");
          if (mediaEl && !mediaEl.getAttribute("src")) {
            mediaEl.setAttribute("src", nextUrl);
          }
        }
      }
    }
    if (item.thumb) {
      const thumbBtn = document.querySelector(`#wa-lb-strip .wa-lb-thumb[data-idx="${i}"]`);
      if (thumbBtn && !thumbBtn.querySelector("img")) {
        thumbBtn.innerHTML = `<img src="${esc(item.thumb)}" alt="" />`;
      }
    }
  }
}

function syncLightboxUiInPlace(lb, prevIdx) {
  const idx = lb.index || 0;
  const cur = lb.items[idx];
  if (!cur) return;
  const activeSrc = cur.playSrc || cur.src || cur.poster || "";

  // Pause & unmount previous video if leaving a video slide, mount active video if landing on one
  if (prevIdx !== idx && prevIdx >= 0 && prevIdx < lb.items.length) {
    const prevSlide = document.querySelector(`.wa-lb-slide[data-idx="${prevIdx}"]`);
    const prevVid = prevSlide?.querySelector("video");
    if (prevVid) {
      try { prevVid.pause(); } catch {}
      prevSlide.innerHTML = renderLightboxSlideInnerHtml(lb.items[prevIdx], false, icons, esc, "");
    }
  }
  const curSlide = document.querySelector(`.wa-lb-slide[data-idx="${idx}"]`);
  if (curSlide) {
    const hasActiveVideo = cur.isVideo && curSlide.querySelector("video#view-once-video-el");
    const hasPhoto = !cur.isVideo && curSlide.querySelector("img.wa-lb-media");
    if ((cur.isVideo && !hasActiveVideo) || (!cur.isVideo && !hasPhoto)) {
      curSlide.innerHTML = renderLightboxSlideInnerHtml(cur, true, icons, esc, activeSrc);
    }
  }
  // Hydrate immediate neighbors and unload distant slides cleanly
  document.querySelectorAll(".wa-lb-slide[data-idx]").forEach((sl) => {
    const si = Number(sl.dataset.idx);
    if (Math.abs(si - idx) <= 2) {
      if (si !== idx && !sl.querySelector(".wa-lb-media") && lb.items[si]) {
        sl.innerHTML = renderLightboxSlideInnerHtml(lb.items[si], false, icons, esc, "");
      }
    } else if (sl.querySelector(".wa-lb-media")) {
      sl.innerHTML = '<div class="wa-lb-media-wrap"></div>';
    }
  });

  const senderEl = document.getElementById("wa-lb-sender");
  if (senderEl) senderEl.textContent = cur.sender || "You";
  const dateEl = document.getElementById("wa-lb-date");
  if (dateEl) dateEl.textContent = cur.tsLabel || cur.time || "";
  const leftArr = document.getElementById("wa-lb-arrow-left");
  if (leftArr) leftArr.style.display = lb.items.length > 1 && idx > 0 ? "" : "none";
  const rightArr = document.getElementById("wa-lb-arrow-right");
  if (rightArr) rightArr.style.display = lb.items.length > 1 && idx < lb.items.length - 1 ? "" : "none";
  const saveTop = document.getElementById("wa-lb-save-top");
  if (saveTop) saveTop.setAttribute("href", activeSrc);

  document.querySelectorAll("#wa-lb-strip .wa-lb-thumb").forEach((el, i) => {
    el.classList.toggle("active", i === idx);
  });
  const menuEl = document.getElementById("wa-lb-menu-slot");
  if (menuEl) menuEl.remove();
  lb.menuOpen = false;

  const videoSlot = document.getElementById("wa-lb-video-slot");
  if (videoSlot) videoSlot.innerHTML = renderLightboxVideoControlsHtml(cur, icons);
  const actionsSlot = document.getElementById("wa-lb-actions-slot");
  if (actionsSlot) actionsSlot.innerHTML = renderLightboxActionsHtml(lb, cur, activeSrc, icons, esc);

  if (cur.isVideo) bindFullscreenVideoControls();
  requestAnimationFrame(() => centerActiveLightboxThumb("smooth"));
  preloadMediaLightboxNeighbors(lb);
}

function toggleLightboxChrome() {
  const lb = appState.mediaLightbox;
  if (!lb) return;
  if (lb.menuOpen) {
    lb.menuOpen = false;
    document.getElementById("wa-lb-menu-slot")?.remove();
    return;
  }
  lb.chromeHidden = !lb.chromeHidden;
  const wrap = document.querySelector(".wa-lightbox");
  if (wrap) wrap.classList.toggle("chrome-hidden", Boolean(lb.chromeHidden));
}

function stepLightboxCarousel(targetOrDelta, { isAbs = false, currentTrackDx = null } = {}) {
  const lb = appState.mediaLightbox;
  if (!lb || !Array.isArray(lb.items) || !lb.items.length) return;
  const prevIdx = lb.index || 0;
  const nextIdx = isAbs ? Number(targetOrDelta) : prevIdx + Number(targetOrDelta);
  if (nextIdx < 0 || nextIdx >= lb.items.length) return;
  resetLbZoom(false);

  const track = document.getElementById("wa-lb-track");
  if (!track) {
    lb.index = nextIdx;
    lb.menuOpen = false;
    renderOverlaysOnly();
    preloadMediaLightboxNeighbors(lb);
    requestAnimationFrame(() => centerActiveLightboxThumb("smooth"));
    return;
  }

  lb.index = nextIdx;
  syncLightboxUiInPlace(lb, prevIdx);

  if (typeof currentTrackDx === "number") {
    track.style.transition = "none";
    const w = document.getElementById("media-lightbox-stage")?.clientWidth || window.innerWidth || 390;
    track.style.transform = `translate3d(${Math.round(-prevIdx * w + currentTrackDx)}px, 0, 0)`;
    void track.offsetWidth;
  }
  track.style.transition = "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)";
  track.style.transform = `translate3d(${-nextIdx * 100}%, 0, 0)`;
}

async function openUnifiedMediaLightbox(startMsgId, { contactId = null, standaloneSrc = "", standaloneItems = null } = {}) {
  resetLbZoom(false);
  const c = getContact(contactId || appState.contactInfoId || appState.selectedContactId);
  if (Array.isArray(standaloneItems) && standaloneItems.length > 0) {
    const startIdx = Math.max(0, standaloneItems.findIndex((it) => it.src === standaloneSrc || it.id === startMsgId));
    appState.mediaLightbox = {
      items: standaloneItems.map((it) => ({ ...it, playSrc: ensurePlayableMediaUrl(it.src) })),
      index: startIdx,
      menuOpen: false,
      chromeHidden: false,
      isChatMedia: false,
      contactId: null
    };
    renderOverlaysOnly();
    requestAnimationFrame(() => centerActiveLightboxThumb("auto"));
    return;
  }
  if (!startMsgId && standaloneSrc) {
    const pUrl = ensurePlayableMediaUrl(standaloneSrc);
    appState.mediaLightbox = {
      items: [{ id: "single", src: standaloneSrc, playSrc: pUrl, thumb: pUrl, isVideo: false, sender: "Memory", tsLabel: "" }],
      index: 0,
      menuOpen: false,
      chromeHidden: false,
      isChatMedia: false,
      contactId: null
    };
    renderOverlaysOnly();
    return;
  }
  if (!c) return;
  const msgs = getMsgs(c.id);
  const rawMedia = msgs.filter((m) => {
    if (!m || m.deleted || m.viewOnce || m.deferredMedia) return false;
    if (appState.missingMediaByMsgId?.[m.id]) return false;
    const isPhoto = Boolean(m.photo || m.localMediaRef?.type === "photo" || (typeof m.video?.src === "string" && m.video.src.startsWith("data:image/")));
    const isVid = Boolean((m.video && !m.video.isVideoNote) || m.localMediaRef?.type === "video");
    return isPhoto || isVid;
  });
  if (rawMedia.length === 0) return;

  const targetMsg = rawMedia.find((m) => m.id === startMsgId);
  if (targetMsg) {
    const exists = await checkSingleMessageMediaExists(targetMsg);
    if (!exists) {
      updateMessageRowDom(targetMsg);
      const isVidTarget = Boolean(targetMsg.video && !String(targetMsg.video.src || "").startsWith("data:image/")) || targetMsg.localMediaRef?.type === "video";
      showToast(isVidTarget ? "This video no longer exists" : "This image no longer exists");
      return;
    }
    if (!targetMsg.photo && !targetMsg.video?.src) {
      await loadMessageMediaSrc(targetMsg);
    }
  }

  const items = [];
  for (const m of rawMedia) {
    const isVid = (Boolean(m.video && !m.video.isVideoNote) && !String(m.video?.src || "").startsWith("data:image/")) || m.localMediaRef?.type === "video";
    const resolved = resolvedMediaCache.get(m.id) || (isVid ? m.video?.src : m.photo || m.video?.src) || "";
    const playSrc = resolved ? ensurePlayableMediaUrl(resolved) : "";
    const poster = m.video?.poster || m.mediaPreview || (!isVid ? playSrc : "");
    let tsLabel = m.time || "";
    if (m.ts) {
      try {
        tsLabel = new Date(m.ts).toLocaleString([], { month: "numeric", day: "numeric", year: "2-digit", hour: "numeric", minute: "2-digit" });
      } catch {}
    }
    items.push({
      id: m.id,
      isVideo: isVid,
      asGif: Boolean(m.video?.asGif),
      src: resolved,
      playSrc,
      poster,
      thumb: poster || playSrc,
      sender: m.me ? "You" : (c.name || "Partner"),
      tsLabel,
      time: m.time || "",
      starred: Boolean(m.starred)
    });
  }
  const index = Math.max(0, items.findIndex((it) => it.id === startMsgId));
  appState.mediaLightbox = {
    items,
    index,
    menuOpen: false,
    chromeHidden: false,
    isChatMedia: true,
    contactId: c.id
  };
  renderOverlaysOnly();
  requestAnimationFrame(() => centerActiveLightboxThumb("auto"));
  preloadMediaLightboxNeighbors(appState.mediaLightbox);
}

async function compressOutboundPhotoFile(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error("Could not read photo"));
    r.onload = () => resolve(String(r.result || ""));
    r.readAsDataURL(file);
  });
  if (!dataUrl || (file.size <= 450000 && /^data:image\/(jpeg|webp|png);/i.test(dataUrl))) {
    return dataUrl;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(dataUrl);
    img.onload = () => {
      try {
        const maxSide = 2048;
        const w = img.naturalWidth || img.width || 1000;
        const h = img.naturalHeight || img.height || 1000;
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(dataUrl);
        ctx.drawImage(img, 0, 0, cw, ch);
        const compressed = canvas.toDataURL("image/jpeg", 0.88);
        resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.src = dataUrl;
  });
}

function renderOverlaysOnly() {
  document.documentElement.classList.toggle("cam-active-native", Boolean(appState.camUi?.open && isUsingNativeCam()));
  document.documentElement.classList.toggle("chat-lock-blur-bg", Boolean(appState.lockScreen));
  const ovRoot = document.getElementById("overlay-root");
  if (!ovRoot) {
    render();
    return;
  }
  const lockHtml = appState.lockScreen
    ? renderBiometricLockOverlayHtml({
        bioLabel: appState.lockScreen.bioLabel || "",
        digits: appState.lockScreen.digits || "",
        dotCount: appState.lockScreen.dotCount || 6,
        shake: Boolean(appState.lockScreen.shake),
        fullKeyboard: Boolean(appState.lockScreen.fullKeyboard),
        subtitle: appState.lockScreen.subtitle || "",
        title: appState.lockScreen.title || "Unlock Locked Chat",
        inputPlaceholder: appState.lockScreen.inputPlaceholder || "Enter chat password",
        esc
      })
    : "";
  const otaHtml = renderOtaUpdateModalHtml();
  const gameInviteHtml = appState.vault && !appState.lockScreen ? renderGamesInviteOverlayHtml({ pendingInvite: gamesCtrl.pendingInvite, esc }) : "";
  const overlays = appState.vault
    ? `${renderModals()}${renderChatContextMenu()}${renderNotifBanner()}${gameInviteHtml}${lockHtml}${otaHtml}${appState.toast ? `<div class="liquid-bar toast"><span style="position:relative;z-index:2;">${esc(appState.toast)}</span></div>` : ""}`
    : `${lockHtml}${otaHtml}${appState.toast ? `<div class="liquid-bar toast"><span style="position:relative;z-index:2;">${esc(appState.toast)}</span></div>` : ""}`;
  ovRoot.innerHTML = overlays;
  bindFullscreenVideoControls();
  const fullKbForm = document.getElementById("lock-fullkb-form");
  if (fullKbForm) {
    const inp = document.getElementById("lock-fullkb-input");
    if (inp) setTimeout(() => inp.focus(), 50);
    fullKbForm.onsubmit = async (e) => {
      e.preventDefault();
      const val = document.getElementById("lock-fullkb-input")?.value || "";
      if (val) await verifyLockScreenPasscode(val);
    };
  }
  const pmInput = document.getElementById("passcode-modal-input");
  if (pmInput && appState.passcodeModal) {
    setTimeout(() => pmInput.focus(), 40);
  }
  if (appState.vault) {
    bindAttachInputEvents();
    bindCameraAndEditorEvents();
    bindProfileAndSettingsForms();
    if (appState.screen === "us" && appState.usUnlocked && gamesCtrl.uiState.open) {
      bindGamePlayEvents(gamesCtrl);
    }
  }
}

let pendingTypingSafeRender = false;
function isTypingFocusedInChat() {
  const el = document.activeElement;
  if (!el) return false;
  if (el.id === "msg-in" || el.id === "in-chat-search-in") return true;
  if (/^(INPUT|TEXTAREA)$/.test(el.tagName) && el.closest(".chat-pane-themed, .m-composer-mobile, .composer-area")) return true;
  return false;
}

function renderSafe({ allowKeyboardTeardown = false } = {}) {
  if (!allowKeyboardTeardown && window.innerWidth < 768 && isTypingFocusedInChat()) {
    updatePeerListItemDom();
    if (!pendingTypingSafeRender) {
      pendingTypingSafeRender = true;
      const el = document.activeElement;
      if (el) {
        el.addEventListener(
          "blur",
          () => {
            if (!pendingTypingSafeRender) return;
            pendingTypingSafeRender = false;
            setTimeout(() => {
              if (!isTypingFocusedInChat() && appState.vault) render();
            }, 90);
          },
          { once: true }
        );
      }
    }
    return;
  }
  render();
}

function dismissSheetAnimated(selector, clearFn, ms = 165) {
  const el = document.querySelector(selector);
  if (!el) {
    clearFn();
    renderOverlaysOnly();
    return;
  }
  if (el.dataset.closing === "1") return;
  el.dataset.closing = "1";
  const backdrop = el.closest(".m-sheet-backdrop, .modal-backdrop");
  el.classList.add("m-closing");
  if (backdrop) backdrop.classList.add("m-backdrop-closing");
  setTimeout(() => {
    clearFn();
    renderOverlaysOnly();
  }, ms);
}

function slideOutMobileChatAndGo(nextFn) {
  const pane = window.innerWidth < 768 ? document.querySelector(".veil-shell > .main-pane") : null;
  if (!pane || pane.dataset.slidingOut === "1") {
    nextFn();
    return;
  }
  pane.dataset.slidingOut = "1";
  pane.classList.remove("m-anim-push");
  pane.style.animation = "none";
  const underlay = document.getElementById("m-swipe-underlay");
  if (underlay) {
    underlay.style.transition = "none";
    underlay.classList.add("visible");
    underlay.style.filter = "blur(12px)";
    underlay.style.transform = "scale(0.96)";
    underlay.style.opacity = "0.65";
    void underlay.offsetWidth;
    underlay.style.transition = "filter 0.25s cubic-bezier(0.22, 1, 0.36, 1), transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease";
    underlay.style.filter = "blur(0px)";
    underlay.style.transform = "scale(1)";
    underlay.style.opacity = "1";
  }
  void pane.offsetWidth;
  pane.style.willChange = "transform";
  pane.style.transition = "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)";
  requestAnimationFrame(() => {
    pane.style.transform = `translate3d(${window.innerWidth}px, 0, 0)`;
  });
  setTimeout(() => {
    nextFn();
  }, 245);
}

function getMobileBottomTabKey() {
  if (!appState.vault || window.innerWidth >= 768) return null;
  if (appState.screen === "home" && !appState.chatListSelectMode) return "home";
  if (appState.screen === "calls" && !appState.callInfoContactId) return "calls";
  if (appState.screen === "us" && appState.usUnlocked && !gamesCtrl.uiState.open) return "us";
  if (appState.screen === "settings" && !appState.sharingProfile && !appState.editingProfile && !appState.settingsCat) return "settings";
  return null;
}

function render() {
  const root = document.getElementById("app");
  if (!root) return;
  document.documentElement.classList.toggle("chat-lock-blur-bg", Boolean(appState.lockScreen));
  applyRootTheme();
  syncAppBadge();

  if (!appState.vault) {
    root.innerHTML = renderAuthScreen();
    renderOverlaysOnly();
    renderCallLayer();
    bindAuthEvents();
    return;
  }

  const isDesktop = window.innerWidth >= 768;
  let rightHtml = "";
  if (appState.screen === "home") rightHtml = renderHomeEmpty();
  else if (appState.screen === "calls") rightHtml = renderCallsPage(!isDesktop);
  else if (appState.screen === "us") rightHtml = appState.usUnlocked ? renderUsPage(!isDesktop) : renderHomeEmpty();
  else if (appState.screen === "chat") rightHtml = renderChatPage(!isDesktop);
  else if (appState.screen === "invite") rightHtml = renderInvitePage(!isDesktop);
  else if (appState.screen === "settings") rightHtml = renderProfilePage(!isDesktop);

  if (isDesktop) {
    root.innerHTML = `<div class="veil-shell">${renderDesktopSidebar()}${renderLeftRail(true)}${rightHtml}</div>`;
  } else {
    const tabKey = getMobileBottomTabKey();
    if (tabKey) {
      const tabHtml =
        tabKey === "home"
          ? renderLeftRail(false, { omitNav: true })
          : tabKey === "calls"
            ? renderCallsPage(true, { omitNav: true })
            : tabKey === "us"
              ? renderUsPage(true, { omitNav: true })
              : renderProfilePage(true, { omitNav: true });
      const existingShell = root.querySelector('.veil-shell[data-mobile-tabs="1"]');
      const existingViewport = document.getElementById("m-tab-viewport");
      const existingNav = document.getElementById("m-persistent-nav");
      const tabAnim = appState.mobileTabAnim === "next" ? "m-tab-slide-next" : appState.mobileTabAnim === "prev" ? "m-tab-slide-prev" : "";
      appState.mobileTabAnim = "";
      if (existingShell && existingViewport && existingNav) {
        existingViewport.classList.remove("m-tab-slide-next", "m-tab-slide-prev");
        existingViewport.style.transition = "";
        existingViewport.style.transform = "";
        existingViewport.innerHTML = tabHtml;
        if (tabAnim) {
          void existingViewport.offsetWidth;
          existingViewport.classList.add(tabAnim);
        }
        syncPersistentBottomBar(tabKey);
      } else {
        root.innerHTML = `<div class="veil-shell" data-mobile-tabs="1"><div id="m-tab-viewport" class="m-tab-viewport ${tabAnim}">${tabHtml}</div>${renderBottomBar(tabKey)}</div>`;
      }
    } else {
      const mobileContent = appState.screen === "home" ? renderLeftRail(false) : rightHtml;
      const underlayHtml =
        appState.screen === "chat"
          ? `<div id="m-swipe-underlay" class="m-swipe-underlay" aria-hidden="true">${renderLeftRail(false).replace(/\sid="[^"]*"/g, "")}</div>`
          : "";
      root.innerHTML = `<div class="veil-shell">${underlayHtml}${mobileContent}</div>`;
    }
  }

  renderOverlaysOnly();
  renderCallLayer();
  bindAppEvents();
  appState.mobileAnimPush = "";
  const animPane = document.querySelector(".veil-shell > .main-pane.m-anim-push");
  if (animPane) {
    animPane.addEventListener(
      "animationend",
      () => {
        animPane.classList.remove("m-anim-push");
        animPane.style.animation = "";
      },
      { once: true }
    );
  }
  const cs = document.getElementById("chat-stream");
  if (cs) {
    const pendingJump = appState.pendingScrollToMsgId;
    if (pendingJump && appState.screen === "chat") {
      appState.pendingScrollToMsgId = null;
      jumpScrollLockUntil = Date.now() + 2600;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          jumpToRepliedMessage(pendingJump, { durationMs: 2000 });
        });
      });
    } else if (Date.now() >= jumpScrollLockUntil) {
      cs.scrollTop = cs.scrollHeight;
    }
    updateChatScrollFabs();
    requestAnimationFrame(() => updateChatScrollFabs());
    setTimeout(updateChatScrollFabs, 100);
  }
}

function bindAuthEvents() {
  const unlockForm = document.getElementById("unlock-form");
  if (unlockForm) {
    unlockForm.onsubmit = async (e) => {
      e.preventDefault();
      const pid = appState.selectedProfileId || appState.profiles[0]?.id;
      const pass = document.getElementById("unlock-pass").value;
      try {
        const res = await unlockProfile(pid, pass);
        await saveDirectSession(res.id, pass);
        await onVaultUnlocked(res);
      } catch (err) {
        showToast(err.message || "Incorrect passcode");
      }
    };
  }

  const createForm = document.getElementById("create-form");
  if (createForm) {
    createForm.onsubmit = async (e) => {
      e.preventDefault();
      const displayName = document.getElementById("create-name").value.trim();
      let username = document.getElementById("create-user").value.trim();
      if (username && !username.startsWith("@")) username = "@" + username;
      const passcode = `hussh_${randomToken(18)}`;
      try {
        const res = await createProfile({ displayName, username, passcode });
        await onVaultUnlocked(res);
      } catch (err) {
        showToast(err.message || "Could not create profile");
      }
    };
  }

  const linkSetupForm = document.getElementById("link-setup-form");
  if (linkSetupForm) {
    linkSetupForm.onsubmit = async (e) => {
      e.preventDefault();
      const passcode = `hussh_${randomToken(18)}`;
      const linkToken = `link_${randomToken(18)}`;
      const deviceId = `dev_${randomToken(6)}`;
      appState.linkSetup = { linkToken, passcode, deviceId };
      render();
      try {
        await net.openDeviceLinkSecondary(linkToken, {
          deviceId,
          deviceName: getFriendlyDeviceLabel(),
          platform: getPlatformChannel()
        });
      } catch (err) {
        showToast(err?.message || "Could not connect for device linking");
      }
    };
  }

  const importFile = document.getElementById("import-file");
  if (importFile) {
    importFile.onchange = () => {
      const f = importFile.files?.[0];
      const lbl = document.getElementById("import-file-label");
      if (f && lbl) lbl.textContent = f.name;
    };
  }

  const importForm = document.getElementById("import-form");
  if (importForm) {
    importForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = document.getElementById("import-file").files?.[0];
      if (!f) return showToast("Pick a .veilvault file");
      const bPass = document.getElementById("import-backup-pass").value;
      const lPass = `hussh_${randomToken(18)}`;
      try {
        const txt = await f.text();
        const res = await importEncryptedBackup(txt, bPass, lPass);
        await onVaultUnlocked(res);
        showToast("Profile restored locally");
      } catch (err) {
        showToast(err.message || "Import failed");
      }
    };
  }
}

let camMediaRecorder = null;
let camRecChunks = [];
let camRecStartedAt = 0;
let camRecInterval = null;
let camHoldTimer = null;
let camHoldInterval = null;

function clearCamTimers() {
  clearTimeout(camHoldTimer);
  camHoldTimer = null;
  clearInterval(camHoldInterval);
  camHoldInterval = null;
  clearInterval(camRecInterval);
  camRecInterval = null;
}

function stopCameraModalStream() {
  clearCamTimers();
  if (camMediaRecorder && camMediaRecorder.state !== "inactive") {
    try {
      camMediaRecorder.onstop = null;
      camMediaRecorder.stop();
    } catch {
      // Ignore stop race
    }
  }
  camMediaRecorder = null;
  appState.camUi.recording = false;
  appState.camUi.recSeconds = 0;
  if (appState.camUi.nativeActive) {
    appState.camUi.nativeActive = false;
    document.documentElement.classList.remove("cam-active-native");
    nativeCamStop().catch(() => {});
  }
  if (appState.camStream) {
    appState.camStream.getTracks().forEach((t) => t.stop());
    appState.camStream = null;
  }
}

function stopQrScanner() {
  clearInterval(appState.qrScanTimer);
  appState.qrScanTimer = null;
  if (appState.qrScanStream) {
    appState.qrScanStream.getTracks().forEach((t) => t.stop());
    appState.qrScanStream = null;
  }
}

async function handleDecodedQrText(rawText) {
  const linkTok = parseDeviceLinkInput(rawText);
  if (linkTok && linkTok.length >= 10) {
    stopQrScanner();
    appState.qrScannerOpen = false;
    playTone(720, 0.12);
    render();
    await linkDeviceFromPrimary(linkTok);
    return true;
  }
  const tok = parseInviteInput(rawText);
  if (!tok || tok.length < 10) {
    showToast("Not a valid Hussh QR code");
    return false;
  }
  stopQrScanner();
  appState.qrScannerOpen = false;
  playTone(720, 0.12);
  render();
  await net.openInviteChannel(tok, appState.vault.keys, appState.vault.profile);
  showToast("QR scanned! Connecting to friend...");
  return true;
}

async function openQrScanner() {
  stopQrScanner();
  appState.qrScannerOpen = true;
  render();
  try {
    appState.qrScanStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: appState.qrScanFacing } },
      audio: false
    });
    const vid = document.getElementById("qr-scan-video");
    if (!vid) return;
    vid.srcObject = appState.qrScanStream;
    await vid.play().catch(() => {});

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const detector = "BarcodeDetector" in window ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;

    appState.qrScanTimer = setInterval(async () => {
      if (!appState.qrScannerOpen || !vid.videoWidth || !vid.videoHeight) return;
      try {
        if (detector) {
          const hits = await detector.detect(vid);
          if (hits && hits.length > 0 && hits[0].rawValue) {
            await handleDecodedQrText(hits[0].rawValue);
            return;
          }
        }
        if (typeof window.jsQR === "function") {
          const maxDim = 560;
          const scale = Math.min(1, maxDim / Math.max(vid.videoWidth, vid.videoHeight));
          const w = Math.max(1, Math.round(vid.videoWidth * scale));
          const h = Math.max(1, Math.round(vid.videoHeight * scale));
          canvas.width = w;
          canvas.height = h;
          ctx.drawImage(vid, 0, 0, w, h);
          const img = ctx.getImageData(0, 0, w, h);
          const code = window.jsQR(img.data, w, h, { inversionAttempts: "attemptBoth" });
          if (code && code.data) {
            await handleDecodedQrText(code.data);
          }
        }
      } catch {
        // Ignore single frame decode error
      }
    }, 180);
  } catch {
    showToast("Allow camera or choose 'Scan from Photo'");
  }
}

async function decodeQrFromImageFile(file) {
  if (!file) return;
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = async () => {
    try {
      const c = document.createElement("canvas");
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const data = ctx.getImageData(0, 0, c.width, c.height);
      if (typeof window.jsQR === "function") {
        const res = window.jsQR(data.data, c.width, c.height, { inversionAttempts: "attemptBoth" });
        if (res && res.data) {
          await handleDecodedQrText(res.data);
          return;
        }
      }
      showToast("No QR code found in image");
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  img.src = url;
}

async function applyCamHardwareConstraints() {
  const track = appState.camStream?.getVideoTracks?.()[0];
  if (!track || typeof track.applyConstraints !== "function") return;
  const caps = typeof track.getCapabilities === "function" ? track.getCapabilities() : {};
  const adv = {};
  const flashMode = appState.camUi.flashMode || (appState.camUi.flashOn ? "on" : "off");
  if (caps.torch) adv.torch = flashMode === "on";
  if (caps.zoom) {
    const zMin = Number(caps.zoom.min || 1);
    const zMax = Number(caps.zoom.max || 1);
    appState.camUi.zoomMin = zMin;
    appState.camUi.zoomMax = zMax;
    const reqZoom = Number(appState.camUi.zoom || 1);
    adv.zoom = Math.min(zMax, Math.max(zMin, reqZoom));
  } else {
    appState.camUi.zoomMin = 1;
    appState.camUi.zoomMax = 2;
  }
  if (Object.keys(adv).length > 0) {
    try {
      await track.applyConstraints({ advanced: [adv] });
    } catch {
      // Fallback gracefully to CSS zoom & screen flash
    }
  }
}

async function startCameraStream() {
  if (appState.camStream) {
    appState.camStream.getTracks().forEach((t) => t.stop());
    appState.camStream = null;
  }
  const facing = appState.camUi.facing;
  const isDesktop = window.innerWidth >= 768;
  const isPort = window.innerHeight >= window.innerWidth;
  // On mobile fallback, prefer 4:3 full-sensor FOV; on desktop, use native 16:9 full-frame webcam without cropping
  const videoConstraints = isDesktop
    ? {
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      }
    : {
        facingMode: { ideal: facing },
        width: { ideal: isPort ? 1080 : 1440 },
        height: { ideal: isPort ? 1440 : 1080 },
        aspectRatio: { ideal: isPort ? 3 / 4 : 4 / 3 }
      };
  try {
    appState.camStream = await navigator.mediaDevices.getUserMedia({
      video: videoConstraints,
      audio: true
    });
  } catch {
    try {
      appState.camStream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false
      });
    } catch {
      showToast("Camera access denied — tap Gallery to choose a file");
      return;
    }
  }
  const v = document.getElementById("live-cam-video");
  if (v) {
    v.srcObject = appState.camStream;
    v.play().catch(() => {});
  }
  await applyCamHardwareConstraints();
}

async function loadCameraNativeRecentStrip() {
  if (window.innerWidth >= 768 || !hasNativeGalleryBridge()) return;
  try {
    const perm = await requestNativeGalleryPermission();
    appState.galleryNativeStatus = perm;
    if (perm !== "granted" && perm !== "limited") return;
    const res = await fetchNativeGalleryMedia({ albumId: "recents", offset: 0, limit: 20 });
    if (Array.isArray(res?.items) && res.items.length > 0) {
      appState.camRecentNative = res.items;
      if (appState.camUi.open) renderOverlaysOnly();
    }
  } catch {}
}

async function openLiveCamera() {
  appState.attachOpen = false;
  appState.camUi = {
    open: true,
    facing: appState.camUi.facing || "environment",
    mode: "PHOTO",
    flashMode: "off",
    flashOn: false,
    zoom: 1,
    zoomMin: 1,
    zoomMax: 2,
    filter: "none",
    filterMenuOpen: false,
    recording: false,
    recSeconds: 0,
    nativeActive: false,
    hasUltraWide: false,
    focusBox: null
  };
  if (isCapacitorNative() && hasNativeCameraBridge() && window.innerWidth < 768) {
    appState.camUi.nativeActive = true;
    renderOverlaysOnly();
    loadCameraNativeRecentStrip();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      const rect = measureNativeCamFrame();
      const res = await nativeCamStart({
        facing: appState.camUi.facing,
        mode: appState.camUi.mode,
        zoom: appState.camUi.zoom,
        flashMode: appState.camUi.flashMode,
        ...(rect || {})
      });
      if (appState.camUi.open && appState.camUi.nativeActive) {
        appState.camUi.hasUltraWide = !!res?.hasUltraWide;
        appState.camUi.zoomMin = res?.hasUltraWide ? 0.5 : 1;
        appState.camUi.zoomMax = res?.maxZoom || 4;
        renderOverlaysOnly();
      }
      return;
    } catch {
      appState.camUi.nativeActive = false;
      renderOverlaysOnly();
    }
  } else {
    renderOverlaysOnly();
    loadCameraNativeRecentStrip();
  }
  await startCameraStream();
}

function estimateVideoFrameDark(v) {
  try {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext("2d");
    ctx.drawImage(v, 0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) {
      sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }
    return sum / (data.length / 4) < 78;
  } catch {
    return false;
  }
}

async function captureCamPhoto() {
  if (isUsingNativeCam()) {
    try {
      const fMode = appState.camUi.flashMode || "off";
      let flashEl = null;
      if (appState.camUi.facing === "user" && fMode === "on") {
        flashEl = document.createElement("div");
        flashEl.className = "cam-flash-screen";
        document.body.appendChild(flashEl);
        await new Promise((r) => setTimeout(r, 90));
      }
      const activeFilter = appState.camUi.filter && appState.camUi.filter !== "none" ? appState.camUi.filter : "none";
      const res = await nativeCamCapturePhoto();
      if (flashEl) flashEl.remove();
      if (!res?.dataUrl) {
        showToast("Photo capture failed");
        return;
      }
      stopCameraModalStream();
      appState.camUi.open = false;
      openMediaEditor({
        type: "photo",
        rawSrc: res.dataUrl,
        sizeLabel: res.sizeLabel,
        filter: activeFilter
      });
    } catch (err) {
      document.querySelectorAll(".cam-flash-screen").forEach((el) => el.remove());
      showToast(err?.message || "Photo capture failed");
    }
    return;
  }
  const v = document.getElementById("live-cam-video");
  if (!v || !v.videoWidth) {
    showToast("Camera not ready yet");
    return;
  }
  const fMode = appState.camUi.flashMode || (appState.camUi.flashOn ? "on" : "off");
  const shouldFlash = fMode === "on" || (fMode === "auto" && window.innerWidth < 768 && estimateVideoFrameDark(v));
  if (shouldFlash) {
    const track = appState.camStream?.getVideoTracks?.()[0];
    const caps = typeof track?.getCapabilities === "function" ? track.getCapabilities() : {};
    if (caps.torch && fMode === "auto") {
      try {
        await track.applyConstraints({ advanced: [{ torch: true }] });
        await new Promise((r) => setTimeout(r, 120));
      } catch {}
    }
    const burst = document.getElementById("cam-flash-burst");
    if (burst) {
      burst.style.opacity = "0.92";
      await new Promise((r) => setTimeout(r, 90));
      burst.style.opacity = "0";
    }
    if (caps.torch && fMode === "auto") {
      try {
        await track.applyConstraints({ advanced: [{ torch: false }] });
      } catch {}
    }
  }
  const vw = v.videoWidth;
  const vh = v.videoHeight;
  const z = appState.camUi.zoom || 1;
  const cropW = vw / z;
  const cropH = vh / z;
  const sx = (vw - cropW) / 2;
  const sy = (vh - cropH) / 2;

  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(cropW, cropH));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(cropW * scale));
  c.height = Math.max(1, Math.round(cropH * scale));
  const ctx = c.getContext("2d");
  ctx.filter = camFilterCss(appState.camUi.filter);
  if (appState.camUi.facing === "user") {
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(v, sx, sy, cropW, cropH, 0, 0, c.width, c.height);
  const dataUrl = c.toDataURL("image/jpeg", 0.9);
  const activeFilter = appState.camUi.filter;
  stopCameraModalStream();
  openMediaEditor({ type: "photo", rawSrc: dataUrl, filter: "none", appliedCamFilter: activeFilter });
}

function startCameraVideoRecording() {
  if (isUsingNativeCam()) {
    if (appState.camUi.recording) return false;
    appState.camUi.recording = true;
    appState.camUi.recSeconds = 0;
    camRecStartedAt = Date.now();
    clearInterval(camRecInterval);
    const pill = document.getElementById("cam-rec-pill");
    const lbl = document.getElementById("cam-rec-time");
    const sh = document.getElementById("cam-shutter-btn");
    if (pill) pill.classList.remove("hidden");
    if (lbl) lbl.textContent = "0:00";
    if (sh) sh.classList.add("recording");
    camRecInterval = setInterval(() => {
      appState.camUi.recSeconds = Math.floor((Date.now() - camRecStartedAt) / 1000);
      const tEl = document.getElementById("cam-rec-time");
      if (tEl) tEl.textContent = fmtSec(appState.camUi.recSeconds);
    }, 250);
    nativeCamStartRecording().catch((err) => {
      clearInterval(camRecInterval);
      appState.camUi.recording = false;
      const sh2 = document.getElementById("cam-shutter-btn");
      if (sh2) sh2.classList.remove("recording");
      const pill2 = document.getElementById("cam-rec-pill");
      if (pill2) pill2.classList.add("hidden");
      showToast(err?.message || "Unable to record video");
    });
    return true;
  }
  if (!appState.camStream || camMediaRecorder) return false;
  camRecChunks = [];
  const hasWebM = typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.("video/webm");
  const candidates = hasWebM
    ? [
        "video/webm;codecs=vp8,opus",
        "video/webm;codecs=vp9,opus",
        "video/webm",
        "video/mp4;codecs=avc1",
        "video/mp4"
      ]
    : [
        "video/mp4;codecs=avc1",
        "video/mp4",
        "video/webm;codecs=vp8,opus",
        "video/webm"
      ];
  const chosenMime = candidates.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.(m)) || "";
  try {
    camMediaRecorder = new MediaRecorder(appState.camStream, {
      ...(chosenMime ? { mimeType: chosenMime } : {}),
      videoBitsPerSecond: 420000,
      audioBitsPerSecond: 48000
    });
  } catch {
    try {
      camMediaRecorder = new MediaRecorder(appState.camStream);
    } catch {
      showToast("Video recording is unsupported in this browser");
      return false;
    }
  }
  appState.camUi.recording = true;
  appState.camUi.recSeconds = 0;
  camRecStartedAt = Date.now();
  camMediaRecorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) camRecChunks.push(ev.data);
  };
  // Omit timeslice so iOS Safari writes a complete playable single MP4 container
  camMediaRecorder.start();

  const pill = document.getElementById("cam-rec-pill");
  const timeEl = document.getElementById("cam-rec-time");
  const wrap = document.getElementById("cam-shutter-btn");
  if (pill) pill.classList.remove("hidden");
  if (wrap) {
    wrap.classList.remove("holding");
    wrap.classList.add("recording");
  }
  clearInterval(camRecInterval);
  camRecInterval = setInterval(() => {
    const sec = Math.floor((Date.now() - camRecStartedAt) / 1000);
    appState.camUi.recSeconds = sec;
    if (timeEl) timeEl.textContent = formatDurationSec(sec);
  }, 250);
  return true;
}

async function stopCameraVideoRecording() {
  if (isUsingNativeCam()) {
    if (!appState.camUi.recording) return;
    clearInterval(camRecInterval);
    appState.camUi.recording = false;
    const durSec = Math.max(1, Math.round((Date.now() - camRecStartedAt) / 1000));
    const isNote = appState.camUi.mode === "VIDEO NOTE";
    const activeFilter = appState.camUi.filter && appState.camUi.filter !== "none" ? appState.camUi.filter : "none";
    const sh = document.getElementById("cam-shutter-btn");
    if (sh) sh.classList.remove("recording");
    const pill = document.getElementById("cam-rec-pill");
    if (pill) pill.classList.add("hidden");
    try {
      const res = await nativeCamStopRecording();
      if (!res?.dataUrl) {
        showToast("Video recording empty");
        return;
      }
      stopCameraModalStream();
      appState.camUi.open = false;
      openMediaEditor({
        type: "video",
        rawSrc: res.dataUrl,
        videoDurationSec: res.durationSec || durSec,
        sizeLabel: res.sizeLabel,
        isVideoNote: isNote,
        filter: activeFilter
      });
    } catch (err) {
      showToast(err?.message || "Video recording failed");
    }
    return;
  }
  if (!camMediaRecorder || camMediaRecorder.state === "inactive") return;
  const rec = camMediaRecorder;
  camMediaRecorder = null;
  clearInterval(camRecInterval);
  camRecInterval = null;
  const durSec = Math.max(1, Math.round((Date.now() - camRecStartedAt) / 1000));
  const isNote = appState.camUi.mode === "VIDEO NOTE";
  const activeFilter = appState.camUi.filter;
  appState.camUi.recording = false;

  rec.onstop = () => {
    const firstChunkType = camRecChunks[0]?.type;
    const mime = firstChunkType || rec.mimeType || "video/mp4";
    const blob = new Blob(camRecChunks, { type: mime });
    camRecChunks = [];
    if (!blob || blob.size === 0) {
      showToast("Could not record video — try again");
      stopCameraModalStream();
      appState.camUi.open = false;
      renderOverlaysOnly();
      return;
    }
    const immediateBlobUrl = URL.createObjectURL(blob);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl === "string") {
        blobUrlCache.set(dataUrl, immediateBlobUrl);
      }
      stopCameraModalStream();
      openMediaEditor({
        type: "video",
        rawSrc: dataUrl,
        videoDurationSec: durSec,
        sizeLabel: formatBytes(blob.size),
        isVideoNote: isNote,
        filter: activeFilter
      });
    };
    reader.readAsDataURL(blob);
  };
  rec.stop();
}

function bakeEditedPhoto() {
  const ed = appState.mediaEditor;
  if (!ed || ed.type === "video") return Promise.resolve(ed?.rawSrc || "");
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const rot = ((ed.rotation % 360) + 360) % 360;
      const swap = rot === 90 || rot === 270;
      const rw = swap ? img.height : img.width;
      const rh = swap ? img.width : img.height;

      const rotCanvas = document.createElement("canvas");
      rotCanvas.width = rw;
      rotCanvas.height = rh;
      const rctx = rotCanvas.getContext("2d");
      rctx.translate(rw / 2, rh / 2);
      rctx.rotate((rot * Math.PI) / 180);
      rctx.drawImage(img, -img.width / 2, -img.height / 2);

      let cropW = rw;
      let cropH = rh;
      const targetRatio = ed.cropAspect === "1:1" ? 1 : ed.cropAspect === "4:3" ? 4 / 3 : ed.cropAspect === "16:9" ? 16 / 9 : null;
      if (targetRatio) {
        if (rw / rh > targetRatio) {
          cropW = rh * targetRatio;
        } else {
          cropH = rw / targetRatio;
        }
      }
      const sx = (rw - cropW) / 2;
      const sy = (rh - cropH) / 2;

      const maxDim = ed.hd ? 1920 : 1280;
      const scale = Math.min(1, maxDim / Math.max(cropW, cropH));
      const out = document.createElement("canvas");
      out.width = Math.max(1, Math.round(cropW * scale));
      out.height = Math.max(1, Math.round(cropH * scale));
      const ctx = out.getContext("2d");

      ctx.filter = camFilterCss(ed.filter);
      ctx.drawImage(rotCanvas, sx, sy, cropW, cropH, 0, 0, out.width, out.height);
      ctx.filter = "none";

      for (const s of ed.strokes) {
        if (!s.pts || s.pts.length < 2) continue;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(3, out.width * 0.008);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(s.pts[0].x * out.width, s.pts[0].y * out.height);
        for (let i = 1; i < s.pts.length; i += 1) {
          ctx.lineTo(s.pts[i].x * out.width, s.pts[i].y * out.height);
        }
        ctx.stroke();
      }

      for (const st of ed.stickers) {
        ctx.font = `${Math.round(Math.min(out.width, out.height) * 0.11)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(st.emoji, st.x * out.width, st.y * out.height);
      }

      for (const tx of ed.texts) {
        const fs = Math.round(Math.min(out.width, out.height) * 0.055);
        ctx.font = `700 ${fs}px sans-serif`;
        const tw = ctx.measureText(tx.text).width;
        const px = tx.x * out.width;
        const py = tx.y * out.height;
        ctx.fillStyle = "rgba(0,0,0,0.58)";
        ctx.fillRect(px - tw / 2 - 12, py - fs * 0.72, tw + 24, fs * 1.44);
        ctx.fillStyle = tx.color || "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tx.text, px, py);
      }

      resolve(out.toDataURL("image/jpeg", ed.hd ? 0.92 : 0.84));
    };
    img.src = ed.rawSrc;
  });
}

function redrawEditorCanvas() {
  const ed = appState.mediaEditor;
  const c = document.getElementById("editor-draw-canvas");
  const img = document.getElementById("editor-photo-el");
  if (!ed || !c || !img) return;
  const w = Math.max(1, img.clientWidth || c.parentElement?.clientWidth || 300);
  const h = Math.max(1, img.clientHeight || c.parentElement?.clientHeight || 400);
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  for (const s of ed.strokes) {
    if (!s.pts || s.pts.length < 2) continue;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = Math.max(3, w * 0.01);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(s.pts[0].x * w, s.pts[0].y * h);
    for (let i = 1; i < s.pts.length; i += 1) {
      ctx.lineTo(s.pts[i].x * w, s.pts[i].y * h);
    }
    ctx.stroke();
  }
}

function bindCameraAndEditorEvents() {
  if (appState.camUi.open) {
    if (isUsingNativeCam()) {
      const target = document.getElementById("cam-vf-target");
      if (target) {
        requestAnimationFrame(() => {
          const rect = measureNativeCamFrame();
          if (rect) nativeCamUpdateFrame(rect).catch(() => {});
        });
        if (target.dataset.boundFocus !== "1") {
          target.dataset.boundFocus = "1";
          target.addEventListener("click", (e) => {
            if (e.target.closest("button,[data-act],.cam-recent-strip")) return;
            const r = target.getBoundingClientRect();
            if (!r.width || !r.height) return;
            const nx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
            const ny = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
            nativeCamFocusAt(nx, ny).catch(() => {});
            appState.camUi.focusBox = { x: e.clientX, y: e.clientY };
            clearTimeout(window.__camFocusHideTimer);
            renderOverlaysOnly();
            window.__camFocusHideTimer = setTimeout(() => {
              appState.camUi.focusBox = null;
              if (appState.camUi.open) renderOverlaysOnly();
            }, 900);
          });
        }
      }
    }
    const v = document.getElementById("live-cam-video");
    if (v && appState.camStream && v.srcObject !== appState.camStream) {
      v.srcObject = appState.camStream;
      v.play().catch(() => {});
    }

    const bindGalleryInput = (id) => {
      const inp = document.getElementById(id);
      if (!inp) return;
      inp.onchange = () => {
        const f = inp.files?.[0];
        if (!f) return;
        const immediateUrl = f.type.startsWith("video/") ? URL.createObjectURL(f) : null;
        const r = new FileReader();
        r.onload = () => {
          if (immediateUrl && typeof r.result === "string") {
            blobUrlCache.set(r.result, immediateUrl);
          }
          stopCameraModalStream();
          if (f.type.startsWith("video/")) {
            openMediaEditor({
              type: "video",
              rawSrc: r.result,
              videoDurationSec: 0,
              sizeLabel: formatBytes(f.size)
            });
          } else {
            openMediaEditor({ type: "photo", rawSrc: r.result });
          }
        };
        r.readAsDataURL(f);
      };
    };
    bindGalleryInput("cam-pick-gallery");
    bindGalleryInput("cam-pick-gallery-btn");

    const shutter = document.getElementById("cam-shutter-btn");
    if (shutter && shutter.dataset.bound !== "1") {
      shutter.dataset.bound = "1";
      const HOLD_MS = 1500;
      const CIRC = 2 * Math.PI * 35;
      let holdTriggeredVideo = false;
      let pressStartAt = 0;

      shutter.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        pressStartAt = Date.now();
        holdTriggeredVideo = false;
        shutter.setPointerCapture?.(e.pointerId);

        if (appState.camUi.recording) {
          stopCameraVideoRecording();
          return;
        }

        if (appState.camUi.mode === "VIDEO" || appState.camUi.mode === "VIDEO NOTE") {
          startCameraVideoRecording();
          return;
        }

        // PHOTO mode: hold >= 1.5s to start video recording; release earlier to snap photo
        shutter.classList.add("holding");
        const ring = document.getElementById("cam-hold-ring-circle");
        clearCamTimers();
        camHoldInterval = setInterval(() => {
          const pct = Math.min(1, (Date.now() - pressStartAt) / HOLD_MS);
          if (ring) ring.style.strokeDashoffset = String(CIRC * (1 - pct));
        }, 30);
        camHoldTimer = setTimeout(() => {
          clearInterval(camHoldInterval);
          camHoldInterval = null;
          holdTriggeredVideo = true;
          if (ring) {
            ring.setAttribute("stroke", "#ef4444");
            ring.style.strokeDashoffset = "0";
          }
          navigator.vibrate?.(25);
          startCameraVideoRecording();
        }, HOLD_MS);
      });

      const releaseShutter = () => {
        if (!pressStartAt) return;
        const elapsed = Date.now() - pressStartAt;
        pressStartAt = 0;
        clearTimeout(camHoldTimer);
        camHoldTimer = null;
        clearInterval(camHoldInterval);
        camHoldInterval = null;
        shutter.classList.remove("holding");
        const ring = document.getElementById("cam-hold-ring-circle");

        if (holdTriggeredVideo) {
          holdTriggeredVideo = false;
          stopCameraVideoRecording();
          return;
        }
        if (ring && !appState.camUi.recording) {
          ring.style.strokeDashoffset = String(CIRC);
        }
        if (appState.camUi.mode === "VIDEO" || appState.camUi.mode === "VIDEO NOTE") {
          if (appState.camUi.recording && elapsed >= 550) {
            stopCameraVideoRecording();
          }
          return;
        }
        if (appState.camUi.mode === "PHOTO" && !appState.camUi.recording) {
          captureCamPhoto();
        }
      };

      shutter.addEventListener("pointerup", releaseShutter);
      shutter.addEventListener("pointercancel", releaseShutter);
    }
  }

  if (appState.mediaEditor) {
    const capIn = document.getElementById("editor-caption-in");
    if (capIn) {
      capIn.oninput = () => {
        if (appState.mediaEditor) appState.mediaEditor.caption = capIn.value;
      };
    }

    const txtForm = document.getElementById("editor-text-form");
    if (txtForm) {
      txtForm.onsubmit = (e) => {
        e.preventDefault();
        const val = document.getElementById("editor-text-in")?.value.trim();
        if (!val || !appState.mediaEditor) return;
        appState.mediaEditor.texts.push({
          text: val,
          color: "#ffffff",
          x: 0.5,
          y: 0.35 + (appState.mediaEditor.texts.length % 3) * 0.14
        });
        appState.mediaEditor.activeTool = null;
        render();
      };
    }

    const drawCanvas = document.getElementById("editor-draw-canvas");
    const imgEl = document.getElementById("editor-photo-el");
    if (drawCanvas && imgEl) {
      if (imgEl.complete) redrawEditorCanvas();
      else imgEl.onload = () => redrawEditorCanvas();

      let drawing = false;
      drawCanvas.onpointerdown = (e) => {
        if (!appState.mediaEditor || appState.mediaEditor.activeTool !== "draw") return;
        drawing = true;
        drawCanvas.setPointerCapture?.(e.pointerId);
        const r = drawCanvas.getBoundingClientRect();
        appState.mediaEditor.strokes.push({
          color: appState.mediaEditor.drawColor || "#ef4444",
          pts: [{ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }]
        });
        redrawEditorCanvas();
      };
      drawCanvas.onpointermove = (e) => {
        if (!drawing || !appState.mediaEditor) return;
        const r = drawCanvas.getBoundingClientRect();
        const cur = appState.mediaEditor.strokes[appState.mediaEditor.strokes.length - 1];
        if (cur) {
          cur.pts.push({
            x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
            y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
          });
          redrawEditorCanvas();
        }
      };
      const endDraw = () => { drawing = false; };
      drawCanvas.onpointerup = endDraw;
      drawCanvas.onpointercancel = endDraw;
    }

    const vidEl = document.getElementById("editor-video-el");
    if (vidEl) {
      const seekThumb = () => {
        if (vidEl.paused && vidEl.currentTime === 0) {
          try {
            vidEl.currentTime = 0.01;
          } catch {
            // Ignore seek before buffer
          }
        }
      };
      vidEl.onloadedmetadata = () => {
        seekThumb();
        if (appState.mediaEditor && (!appState.mediaEditor.videoDurationSec || appState.mediaEditor.videoDurationSec <= 0) && isFinite(vidEl.duration)) {
          appState.mediaEditor.videoDurationSec = Math.max(1, Math.round(vidEl.duration));
          renderOverlaysOnly();
        }
      };
      vidEl.onloadeddata = seekThumb;
      vidEl.onplay = () => {
        if (appState.mediaEditor) {
          appState.mediaEditor.playing = true;
          const ov = document.getElementById("editor-play-overlay");
          if (ov) {
            ov.style.opacity = "0";
            ov.style.pointerEvents = "none";
          }
        }
      };
      vidEl.onpause = () => {
        if (appState.mediaEditor) {
          appState.mediaEditor.playing = false;
          const ov = document.getElementById("editor-play-overlay");
          const btn = document.getElementById("editor-play-btn");
          if (btn) btn.innerHTML = icons.play;
          if (ov) {
            ov.style.opacity = "1";
            ov.style.pointerEvents = "";
          }
        }
      };
      vidEl.onended = () => {
        if (appState.mediaEditor && !appState.mediaEditor.asGif) {
          appState.mediaEditor.playing = false;
          const ov = document.getElementById("editor-play-overlay");
          const btn = document.getElementById("editor-play-btn");
          if (btn) btn.innerHTML = icons.play;
          if (ov) {
            ov.style.opacity = "1";
            ov.style.pointerEvents = "";
          }
        }
      };

      vidEl.ontimeupdate = () => {
        const curEd = appState.mediaEditor;
        if (!curEd || !isFinite(curEd.videoDurationSec) || curEd.videoDurationSec <= 0) return;
        const tStart = Number(curEd.trimStart || 0);
        const tEnd = Math.max(tStart + 0.3, Number(curEd.trimEnd || curEd.videoDurationSec));
        if (vidEl.currentTime >= tEnd) {
          if (curEd.asGif) {
            vidEl.currentTime = tStart;
          } else {
            vidEl.pause();
            vidEl.currentTime = tStart;
          }
        }
        const ph = document.getElementById("editor-trim-playhead");
        if (ph) {
          const pct = Math.max(0, Math.min(100, (vidEl.currentTime / curEd.videoDurationSec) * 100));
          ph.style.left = `${pct.toFixed(2)}%`;
        }
      };

      const ed = appState.mediaEditor;
      if (ed && ed.type === "video" && (!ed.filmstripFrames || ed.filmstripFrames.length === 0) && !ed._extractingFrames) {
        ed._extractingFrames = true;
        extractEditorVideoFrames(ed, vidEl.src);
      }

      const strip = document.getElementById("editor-filmstrip");
      const handleL = document.getElementById("editor-trim-handle-l");
      const handleR = document.getElementById("editor-trim-handle-r");
      const syncTrimUi = () => {
        const curEd = appState.mediaEditor;
        if (!curEd) return;
        const totalDur = Math.max(0.5, Number(curEd.videoDurationSec || 1));
        const leftPct = Math.max(0, Math.min(100, (curEd.trimStart / totalDur) * 100));
        const rightPct = Math.max(0, Math.min(100, (1 - curEd.trimEnd / totalDur) * 100));
        const ml = document.getElementById("editor-trim-mask-l");
        const mr = document.getElementById("editor-trim-mask-r");
        const win = document.getElementById("editor-trim-window");
        const ph = document.getElementById("editor-trim-playhead");
        const badge = document.getElementById("editor-vid-dur-badge");
        if (ml) ml.style.width = `${leftPct.toFixed(2)}%`;
        if (mr) mr.style.width = `${rightPct.toFixed(2)}%`;
        if (win) {
          win.style.left = `${leftPct.toFixed(2)}%`;
          win.style.right = `${rightPct.toFixed(2)}%`;
        }
        if (ph) ph.style.left = `${leftPct.toFixed(2)}%`;
        if (badge) {
          const clipSec = Math.max(1, Math.round(curEd.trimEnd - curEd.trimStart));
          badge.textContent = `${formatDurationSec(clipSec)} · ${curEd.sizeLabel || ""}`;
        }
      };

      const bindTrimDrag = (handleEl, side) => {
        if (!handleEl || !strip || handleEl.dataset.bound === "1") return;
        handleEl.dataset.bound = "1";
        let dragging = false;
        const onMove = (ev) => {
          if (!dragging || !appState.mediaEditor) return;
          const curEd = appState.mediaEditor;
          const rect = strip.getBoundingClientRect();
          const totalDur = Math.max(0.5, Number(curEd.videoDurationSec || 1));
          const ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
          const t = ratio * totalDur;
          const minSpan = Math.min(0.5, totalDur * 0.2);
          if (side === "left") {
            curEd.trimStart = Math.max(0, Math.min(t, curEd.trimEnd - minSpan));
            try {
              vidEl.currentTime = curEd.trimStart;
            } catch {}
          } else {
            curEd.trimEnd = Math.min(totalDur, Math.max(t, curEd.trimStart + minSpan));
            try {
              vidEl.currentTime = Math.max(0, curEd.trimEnd - 0.05);
            } catch {}
          }
          syncTrimUi();
        };
        const onUp = () => {
          if (!dragging) return;
          dragging = false;
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
        };
        handleEl.addEventListener("pointerdown", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          dragging = true;
          if (!vidEl.paused) vidEl.pause();
          handleEl.setPointerCapture?.(ev.pointerId);
          window.addEventListener("pointermove", onMove);
          window.addEventListener("pointerup", onUp);
          window.addEventListener("pointercancel", onUp);
        });
      };
      bindTrimDrag(handleL, "left");
      bindTrimDrag(handleR, "right");
    }
  }
}

async function extractEditorVideoFrames(ed, playableSrc) {
  if (!ed || !playableSrc) return;
  try {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = playableSrc;
    await new Promise((resolve) => {
      const done = () => resolve();
      v.onloadeddata = done;
      v.onerror = done;
      setTimeout(done, 2500);
    });
    let dur = Number(v.duration);
    if (!isFinite(dur) || dur <= 0) {
      v.currentTime = 1e6;
      await new Promise((r) => setTimeout(r, 350));
      dur = isFinite(v.duration) && v.duration > 0 ? v.duration : Number(ed.videoDurationSec || 2);
    }
    if (isFinite(dur) && dur > 0) {
      ed.videoDurationSec = dur;
      if (!ed.trimEnd || ed.trimEnd > dur || Math.abs(ed.trimEnd - dur) < 0.05) {
        ed.trimEnd = dur;
      }
    }
    const totalDur = Math.max(0.5, Number(ed.videoDurationSec || 2));
    const count = 9;
    const c = document.createElement("canvas");
    const aspect = v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 0.75;
    c.height = 72;
    c.width = Math.max(36, Math.round(72 * aspect));
    const ctx = c.getContext("2d");
    const frames = [];
    for (let i = 0; i < count; i++) {
      const targetT = Math.min(totalDur - 0.04, Math.max(0.02, ((i + 0.5) / count) * totalDur));
      await new Promise((resolve) => {
        let settled = false;
        const fin = () => {
          if (settled) return;
          settled = true;
          v.onseeked = null;
          resolve();
        };
        v.onseeked = fin;
        setTimeout(fin, 450);
        try {
          v.currentTime = targetT;
        } catch {
          fin();
        }
      });
      if (ctx && v.videoWidth > 0) {
        ctx.drawImage(v, 0, 0, c.width, c.height);
        frames.push(c.toDataURL("image/jpeg", 0.5));
      }
    }
    if (frames.length > 0 && appState.mediaEditor === ed) {
      ed.filmstripFrames = frames;
      const box = document.getElementById("editor-filmstrip-frames");
      if (box) {
        box.innerHTML = frames.map((s) => `<img src="${esc(s)}" alt="" />`).join("");
      }
    }
  } catch {
    // Keep editor functional if browser refuses offscreen video seek
  }
}

async function bakeTrimmedVideoIfNeeded(ed) {
  const totalDur = Math.max(0.5, Number(ed.videoDurationSec || 1));
  const tStart = Math.max(0, Number(ed.trimStart || 0));
  const tEnd = Math.min(totalDur, Number(ed.trimEnd || totalDur));
  const isTrimmed = tStart > 0.15 || tEnd < totalDur - 0.15;
  const clipDur = Math.max(1, Math.round(tEnd - tStart));
  if (!isTrimmed) {
    return { src: ed.rawSrc, durationSec: clipDur, size: ed.sizeLabel };
  }
  try {
    const playable = ensurePlayableMediaUrl(ed.rawSrc);
    const v = document.createElement("video");
    v.src = playable;
    v.playsInline = true;
    v.muted = Boolean(ed.videoMuted || ed.asGif);
    await new Promise((resolve, reject) => {
      v.onloadeddata = resolve;
      v.onerror = reject;
      setTimeout(reject, 3000);
    });
    const vw = v.videoWidth || 720;
    const vh = v.videoHeight || 1280;
    const maxDim = ed.hd ? 1280 : 720;
    const scale = Math.min(1, maxDim / Math.max(vw, vh));
    const c = document.createElement("canvas");
    c.width = Math.max(2, Math.round(vw * scale));
    c.height = Math.max(2, Math.round(vh * scale));
    if (typeof c.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      throw new Error("no captureStream");
    }
    const ctx = c.getContext("2d");
    const stream = c.captureStream(30);
    if (!ed.videoMuted && !ed.asGif) {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) {
          const actx = new Ctx();
          const srcNode = actx.createMediaElementSource(v);
          const dest = actx.createMediaStreamDestination();
          srcNode.connect(dest);
          dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
        }
      } catch {}
    }
    const chunks = [];
    const mime = ["video/mp4", "video/webm;codecs=vp8", "video/webm"].find((m) => MediaRecorder.isTypeSupported?.(m)) || "";
    const rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 480000 });
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    v.currentTime = tStart;
    await new Promise((r) => { v.onseeked = r; setTimeout(r, 400); });
    const donePromise = new Promise((resolve) => {
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: rec.mimeType || "video/mp4" });
        const fr = new FileReader();
        fr.onload = () => resolve({ src: fr.result, durationSec: clipDur, size: formatBytes(blob.size) });
        fr.readAsDataURL(blob);
      };
    });
    showToast("Cropping video...");
    rec.start();
    await v.play();
    let raf = 0;
    const drawLoop = () => {
      if (v.currentTime >= tEnd || v.paused || v.ended) {
        cancelAnimationFrame(raf);
        v.pause();
        if (rec.state !== "inactive") rec.stop();
        return;
      }
      ctx.drawImage(v, 0, 0, c.width, c.height);
      raf = requestAnimationFrame(drawLoop);
    };
    raf = requestAnimationFrame(drawLoop);
    return await donePromise;
  } catch {
    return { src: ed.rawSrc, durationSec: clipDur, size: ed.sizeLabel };
  }
}

async function queuePendingOp(contactId, payload) {
  if (!appState.vault) return;
  if (!Array.isArray(appState.vault.pendingOps)) appState.vault.pendingOps = [];
  appState.vault.pendingOps.push({ contactId, payload, ts: Date.now() });
  await persistVault();
}

async function flushPendingForContact(contactId) {
  if (!appState.vault || !Array.isArray(appState.vault.pendingOps) || appState.vault.pendingOps.length === 0) return;
  const c = getContact(contactId);
  if (!c) return;
  const keep = [];
  let changed = false;
  for (let i = 0; i < appState.vault.pendingOps.length; i += 1) {
    const op = appState.vault.pendingOps[i];
    if (op.contactId !== contactId) {
      keep.push(op);
      continue;
    }
    try {
      await net.sendEncrypted(c, op.payload);
      changed = true;
    } catch {
      keep.push(...appState.vault.pendingOps.slice(i));
      break;
    }
  }
  if (changed) {
    appState.vault.pendingOps = keep;
    await persistVault();
  }
}

async function sendChatPayload(payload) {
  const c = getContact();
  if (!c) return;
  const hadExtras = Boolean(appState.replyTo || appState.attachOpen || appState.activeMsgId);
  const msg = {
    id: `m_${randomToken(8)}`,
    me: true,
    status: "sent",
    time: nowTime(),
    ts: Date.now(),
    ...payload
  };
  const expMs = parseDisappearingMs(c.disappearing);
  if (expMs > 0) msg.expiresAt = Date.now() + expMs;
  if (appState.replyTo) {
    msg.replyTo = { ...appState.replyTo };
    appState.replyTo = null;
  }
  getMsgs(c.id).push(msg);
  appState.attachOpen = false;
  appState.docSubmenu = false;
  appState.activeMsgId = null;
  await persistVault();
  if (hadExtras) {
    updateChatExtrasDom();
    renderOverlaysOnly();
  }
  if (!appendMessageToChatDom(msg)) {
    render();
  } else {
    updatePeerListItemDom();
  }

  const wireMsg = cloneMsgForSync(msg);
  delete wireMsg.me;
  const syncMsg = cloneMsgForSync(msg);
  const eventPayload = {
    kind: "chat-msg",
    msg: wireMsg,
    senderDeviceId: appState.vault.deviceId,
    senderFingerprint: appState.vault.keys.fingerprint
  };
  broadcastSyncOp({ op: "msg-upsert", contactId: c.id, channelHash: c.channelHash, contactSnapshot: stripContactForSync(c), msg: syncMsg });
  try {
    await net.sendEncrypted(c, eventPayload);
  } catch {
    await queuePendingOp(c.id, eventPayload);
    showToast("Offline — queued on device until connected");
  }
  if (!msg.viewOnce && (msg.photo || msg.video?.src)) {
    saveMessageMediaToDevice(msg).then(async (didSave) => {
      if (didSave) {
        await persistVault();
        if (appState.selectedContactId === c.id && appState.screen === "chat") {
          updateMessageRowDom(msg);
        }
      }
    });
  }
}

async function handleSendText() {
  if (appState.recordingVoice) {
    await toggleVoiceRecording();
    return;
  }
  const inp = document.getElementById("msg-in");
  const txt = (inp ? inp.value : appState.draftText).trim();
  if (!txt) return;

  if (appState.editingMsgId) {
    const c = getContact();
    const target = getMsgs(c.id).find((m) => m.id === appState.editingMsgId);
    if (target && target.me && !target.deleted) {
      target.text = txt;
      target.edited = true;
      await persistVault();
      updateMessageRowDom(target);
      updatePeerListItemDom();
      broadcastSyncOp({ op: "msg-edit", contactId: c.id, channelHash: c.channelHash, id: target.id, text: txt });
      try {
        await net.sendEncrypted(c, { kind: "msg-edit", id: target.id, text: txt });
      } catch {
        await queuePendingOp(c.id, { kind: "msg-edit", id: target.id, text: txt });
      }
    }
    appState.editingMsgId = null;
    appState.draftText = "";
    if (inp) {
      inp.value = "";
      autoSizeMsgInput(inp);
    }
    const row = document.getElementById("composer-row");
    if (row) row.classList.remove("has-text");
    if (!updateChatExtrasDom()) render();
    document.getElementById("msg-in")?.focus();
    return;
  }

  stopLocalTypingSignal();
  appState.draftText = "";
  if (inp) {
    inp.value = "";
    autoSizeMsgInput(inp);
  }
  const row = document.getElementById("composer-row");
  if (row) row.classList.remove("has-text");
  await sendChatPayload({ text: txt });
  document.getElementById("msg-in")?.focus();
}

let activeVoiceAudio = null;
let voiceTimerInterval = null;
let voiceHoldState = null; // { active, startX, startAt, locked, cancelled }
let inlineVoiceHold = null; // { active, startAt, locked, timer }
let suppressNextPillMorphClickUntil = 0;
let pendingInlineStopAfterStart = false;
let voiceActiveStream = null;
let voiceDiscardOnStop = false;
let audioAnalyserInterval = null;
let audioPreviewPlayer = null;
let drawBackupDataUrl = "";
const voicePlaybackById = {}; // { [msgId]: { currentTime, duration, rate } }
let activeVoiceRafId = null;
const transcribingVoiceIds = new Set();
const hydratedVoicePeakIds = new Set();

function formatSecClock(sec, padMin = true) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = String(s % 60).padStart(2, "0");
  return padMin ? `${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

function parseDurationSeconds(label) {
  const parts = String(label || "0:02").split(":").map(Number);
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return Math.max(1, parts[0] * 60 + parts[1]);
  }
  return 2;
}

function downsamplePeaks(samples, count = 32) {
  if (!Array.isArray(samples) || samples.length === 0) {
    return Array.from({ length: count }, (_, i) => 28 + Math.round(Math.abs(Math.sin(i * 0.7)) * 56));
  }
  const out = [];
  for (let i = 0; i < count; i++) {
    const start = Math.floor((i * samples.length) / count);
    const end = Math.max(start + 1, Math.floor(((i + 1) * samples.length) / count));
    let sum = 0;
    for (let j = start; j < end; j++) sum += samples[j] || 20;
    out.push(Math.max(18, Math.min(100, Math.round(sum / (end - start)))));
  }
  return out;
}

function openGalleryDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no idb"));
    const req = indexedDB.open("veil_gallery_v1", 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("items")) db.createObjectStore("items");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("idb failed"));
  });
}

async function loadSavedGalleryItems() {
  try {
    const db = await openGalleryDb();
    return await new Promise((resolve) => {
      const tx = db.transaction("items", "readonly");
      const req = tx.objectStore("items").get("device_media");
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function saveGalleryItemsToIdb(items) {
  try {
    const db = await openGalleryDb();
    const list = Array.isArray(items) ? items.slice(0, 40) : [];
    await new Promise((resolve) => {
      const tx = db.transaction("items", "readwrite");
      tx.objectStore("items").put(list, "device_media");
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {}
}

function buildQuickGalleryItems() {
  if (window.innerWidth < 768 && hasNativeGalleryBridge() && Array.isArray(appState.galleryNativeItems) && appState.galleryNativeItems.length > 0) {
    return appState.galleryNativeItems.map((it) => ({
      id: it.id,
      type: it.type || "photo",
      thumbUrl: it.thumbUrl,
      src: it.thumbUrl,
      durationSec: it.durationSec || 2,
      native: true,
      source: "native"
    }));
  }
  const seen = new Set();
  const list = [];
  const pushItem = (item) => {
    if (!item || (!item.src && !item.thumbUrl) || seen.has(item.src || item.thumbUrl)) return;
    seen.add(item.src || item.thumbUrl);
    list.push(item);
  };
  for (const d of appState.galleryDeviceItems || []) {
    pushItem(d);
  }
  for (const r of getRecentCameraMedia()) {
    pushItem({
      id: r.id || `cam_${list.length}`,
      type: r.type || "photo",
      src: r.src,
      durationSec: r.durationSec || 2,
      source: "camera"
    });
  }
  const c = getContact();
  const chatLists = c ? [getMsgs(c.id), ...Object.values(appState.vault?.chatsByPeer || {})] : Object.values(appState.vault?.chatsByPeer || {});
  for (const msgs of chatLists) {
    for (let i = msgs.length - 1; i >= 0; i--) {
      const m = msgs[i];
      if (!m || m.deleted || m.viewOnce) continue;
      if (m.photo) pushItem({ id: `m_${m.id}`, type: "photo", src: m.photo, source: "chat" });
      else if (m.video?.src) pushItem({ id: `m_${m.id}`, type: "video", src: ensurePlayableMediaUrl(m.video.src), durationSec: 5, source: "chat" });
    }
  }
  return list.slice(0, 50);
}

async function loadNativeGalleryItems({ albumId = "recents", append = false } = {}) {
  if (!hasNativeGalleryBridge()) return;
  const st = await requestNativeGalleryPermission();
  appState.galleryNativeStatus = st;
  if (st !== "granted" && st !== "limited") {
    if (!updateGallerySheetDom({ refreshBody: true })) renderOverlaysOnly();
    return;
  }
  const offset = append ? (appState.galleryNativeItems || []).length : 0;
  const [mediaRes, albumsRes] = await Promise.all([
    fetchNativeGalleryMedia({ albumId, offset, limit: 60 }),
    !append && (!appState.galleryAlbums || appState.galleryAlbums.length === 0)
      ? fetchNativeGalleryAlbums()
      : Promise.resolve(null)
  ]);
  if (albumsRes?.albums) {
    appState.galleryAlbums = albumsRes.albums;
  }
  const batch = Array.isArray(mediaRes?.items) ? mediaRes.items : [];
  appState.galleryNativeItems = append ? [...(appState.galleryNativeItems || []), ...batch] : batch;
  appState.galleryNativeHasMore = Boolean(mediaRes?.hasMore);
  if (!updateGallerySheetDom({ refreshBody: true })) renderOverlaysOnly();
}

async function openMobileNativeGallery({ singlePick = false, expanded = true } = {}) {
  appState.attachOpen = false;
  appState.gallerySheetOpen = true;
  appState.galleryExpanded = expanded;
  appState.galleryFromCamera = singlePick;
  appState.galleryTab = "photos";
  appState.galleryActiveAlbum = null;
  appState.galleryActiveAlbumTitle = "";
  appState.gallerySelectedIds = [];
  renderOverlaysOnly();
  await loadNativeGalleryItems({ albumId: "recents", append: false });
}

function syncAudioComposerDom() {
  const row = document.getElementById("composer-row");
  if (!row) {
    render();
    return;
  }
  const mode = appState.audioMode || "idle";
  row.dataset.mode = mode;
  row.dataset.playing = appState.audioPreviewData?.playing ? "1" : "0";
  row.classList.toggle("has-text", appState.draftText.length > 0);
  const timer = document.getElementById("voice-rec-timer");
  if (timer) {
    const sec = mode === "preview" ? (appState.audioPreviewData?.durSec || 0) : (appState.voiceElapsedSec || 0);
    timer.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  }
  if (mode === "recording") {
    const track = document.getElementById("audio-live-bars");
    if (track) {
      const bars = track.querySelectorAll(".m-audio-bar");
      for (let i = 0; i < bars.length; i++) {
        const pct = appState.audioLiveLevels[i] || 0;
        bars[i].style.height = `${pct > 0 ? Math.max(18, Math.min(100, pct)) : 12}%`;
        bars[i].classList.toggle("active", pct > 0);
      }
    }
  } else if (mode === "preview") {
    const track = document.getElementById("audio-preview-track");
    if (track && Array.isArray(appState.audioPreviewData?.peaks)) {
      const dots = track.querySelectorAll(".m-audio-preview-dot");
      const peaks = appState.audioPreviewData.peaks;
      for (let i = 0; i < dots.length; i++) {
        const pct = peaks[i] ?? 32;
        const px = Math.max(4, Math.round((Math.max(16, Math.min(100, pct)) / 100) * 20));
        dots[i].style.height = `${px}px`;
      }
    }
  } else if (mode === "idle") {
    const track = document.getElementById("audio-preview-track");
    if (track) {
      track.querySelectorAll(".m-audio-preview-dot").forEach((d) => d.classList.remove("filled"));
    }
  }
}

async function startInlineAudioRecording() {
  if (appState.audioMode === "recording") return;
  pendingInlineStopAfterStart = false;
  if (appState.attachOpen) {
    appState.attachOpen = false;
    renderOverlaysOnly();
  }
  try {
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: { ideal: true },
          noiseSuppression: { ideal: true },
          autoGainControl: { ideal: true },
          sampleRate: { ideal: 48000 },
          sampleSize: { ideal: 16 },
          channelCount: { ideal: 1 }
        }
      });
    } catch {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    }
    voiceActiveStream = stream;
    voiceDiscardOnStop = false;
    appState.recordedChunks = [];
    const devKind = getDevicePlatformKind();
    const audioCands = devKind === "ios" || devKind === "macos"
      ? ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm"]
      : ["audio/webm;codecs=opus", "audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm", "audio/wav"];
    const chosenMime = audioCands.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.(t)) || "";
    let rec;
    try {
      rec = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime, audioBitsPerSecond: 128000 })
        : new MediaRecorder(stream, { audioBitsPerSecond: 128000 });
    } catch {
      rec = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
    }
    appState.mediaRecorder = rec;
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) appState.recordedChunks.push(e.data);
    };

    const pushWaveSample = (pct) => {
      appState.audioLiveLevels.shift();
      appState.audioLiveLevels.push(pct);
      const track = document.getElementById("audio-live-bars");
      if (track) {
        const bars = track.querySelectorAll(".m-audio-bar");
        for (let i = 0; i < bars.length; i++) {
          const val = appState.audioLiveLevels[i] || 0;
          bars[i].style.height = `${val > 0 ? Math.max(18, Math.min(100, val)) : 12}%`;
          bars[i].classList.toggle("active", val > 0);
        }
      }
    };

    let audioCtx = null;
    appState.audioLiveLevels = Array(84).fill(0);
    const recordedRawSamples = [];
    const pushPeakAndWave = (pct) => {
      recordedRawSamples.push(pct);
      pushWaveSample(pct);
    };
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC({ sampleRate: 48000 });
      const src = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.45;
      src.connect(analyser);
      const dataArr = new Uint8Array(analyser.frequencyBinCount);
      clearInterval(audioAnalyserInterval);
      audioAnalyserInterval = setInterval(() => {
        if (appState.audioMode !== "recording") return;
        analyser.getByteTimeDomainData(dataArr);
        let sumSq = 0;
        for (let i = 0; i < dataArr.length; i++) {
          const norm = (dataArr[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / Math.max(1, dataArr.length));
        const lvl = rms > 0 ? Math.min(1, Math.pow(rms * 4.8, 0.68)) : 0;
        const pct = Math.max(10, Math.min(100, Math.round(10 + lvl * 90)));
        pushPeakAndWave(pct);
      }, 45);
    } catch {
      clearInterval(audioAnalyserInterval);
      audioAnalyserInterval = setInterval(() => {
        if (appState.audioMode !== "recording") return;
        pushPeakAndWave(20 + Math.round(Math.random() * 58));
      }, 75);
    }

    rec.onstop = async () => {
      clearInterval(audioAnalyserInterval);
      audioAnalyserInterval = null;
      audioCtx?.close?.().catch(() => {});
      stream.getTracks().forEach((t) => t.stop());
      voiceActiveStream = null;
      const shouldDiscard = voiceDiscardOnStop;
      voiceDiscardOnStop = false;
      const chunks = appState.recordedChunks;
      appState.recordedChunks = [];
      if (shouldDiscard || !chunks.length) {
        appState.audioMode = "idle";
        appState.audioPreviewData = null;
        syncAudioComposerDom();
        return;
      }
      const mimeType = rec.mimeType || chosenMime || chunks[0]?.type || "audio/mp4";
      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size < 200) {
        appState.audioMode = "idle";
        syncAudioComposerDom();
        return;
      }
      try {
        const dataUrl = await blobToPlayableAudioDataUrl(blob);
        const sec = Math.max(1, Math.round((Date.now() - appState.recordStartedAt) / 1000));
        appState.audioPreviewData = {
          dataUrl,
          durSec: sec,
          playing: false,
          peaks: downsamplePeaks(recordedRawSamples, 28),
          peaks32: downsamplePeaks(recordedRawSamples, 32)
        };
        appState.audioMode = "preview";
        syncAudioComposerDom();
      } catch {
        appState.audioMode = "idle";
        syncAudioComposerDom();
        showToast("Could not encode audio message");
      }
    };

    appState.recordStartedAt = Date.now();
    appState.voiceElapsedSec = 0;
    appState.recordingVoice = true;
    appState.audioMode = "recording";
    try {
      rec.start(150);
    } catch {
      rec.start();
    }
    clearInterval(voiceTimerInterval);
    voiceTimerInterval = setInterval(() => {
      if (appState.audioMode !== "recording") return;
      appState.voiceElapsedSec = Math.max(0, Math.floor((Date.now() - appState.recordStartedAt) / 1000));
      const el = document.getElementById("voice-rec-timer");
      if (el) {
        el.textContent = `${Math.floor(appState.voiceElapsedSec / 60)}:${String(appState.voiceElapsedSec % 60).padStart(2, "0")}`;
      }
    }, 250);
    syncAudioComposerDom();
    if (pendingInlineStopAfterStart) {
      pendingInlineStopAfterStart = false;
      setTimeout(() => {
        if (appState.audioMode === "recording") stopInlineAudioRecording(false);
      }, 220);
    }
  } catch (err) {
    clearInterval(audioAnalyserInterval);
    clearInterval(voiceTimerInterval);
    audioAnalyserInterval = null;
    voiceTimerInterval = null;
    if (voiceActiveStream) {
      voiceActiveStream.getTracks().forEach((t) => t.stop());
      voiceActiveStream = null;
    }
    appState.audioMode = "idle";
    appState.recordingVoice = false;
    syncAudioComposerDom();
    const msg = `${err?.name || ""} ${err?.message || ""}`;
    showToast(/NotAllowed|Permission|denied/i.test(msg) ? "Microphone permission required to record audio" : (err?.message || "Could not start recording"));
  }
}

function stopInlineAudioRecording(discard = false) {
  clearInterval(voiceTimerInterval);
  clearInterval(audioAnalyserInterval);
  voiceTimerInterval = null;
  audioAnalyserInterval = null;
  appState.recordingVoice = false;
  voiceDiscardOnStop = discard;
  if (appState.mediaRecorder && appState.mediaRecorder.state !== "inactive") {
    try {
      appState.mediaRecorder.stop();
    } catch {}
  } else {
    voiceActiveStream?.getTracks().forEach((t) => t.stop());
    voiceActiveStream = null;
    appState.audioMode = "idle";
    appState.audioPreviewData = null;
    syncAudioComposerDom();
  }
}

function togglePreviewAudioPlayback() {
  const prev = appState.audioPreviewData;
  if (!prev || !prev.dataUrl) return;
  if (audioPreviewPlayer && prev.playing) {
    audioPreviewPlayer.pause();
    prev.playing = false;
    syncAudioComposerDom();
    return;
  }
  if (audioPreviewPlayer) {
    try {
      audioPreviewPlayer.pause();
    } catch {}
  }
  const aud = new Audio(prev.dataUrl);
  aud.playsInline = true;
  audioPreviewPlayer = aud;
  prev.playing = true;
  syncAudioComposerDom();
  aud.ontimeupdate = () => {
    const track = document.getElementById("audio-preview-track");
    if (track && aud.duration > 0) {
      const ratio = Math.min(1, aud.currentTime / aud.duration);
      const dots = track.querySelectorAll(".m-audio-preview-dot");
      const lit = Math.round(ratio * dots.length);
      dots.forEach((d, idx) => d.classList.toggle("filled", idx < lit));
    }
  };
  aud.onended = () => {
    if (appState.audioPreviewData) appState.audioPreviewData.playing = false;
    audioPreviewPlayer = null;
    const track = document.getElementById("audio-preview-track");
    if (track) track.querySelectorAll(".m-audio-preview-dot").forEach((d) => d.classList.remove("filled"));
    syncAudioComposerDom();
  };
  aud.onerror = () => {
    if (appState.audioPreviewData) appState.audioPreviewData.playing = false;
    audioPreviewPlayer = null;
    syncAudioComposerDom();
    showToast("Could not play preview audio");
  };
  aud.play().catch(() => {
    if (appState.audioPreviewData) appState.audioPreviewData.playing = false;
    syncAudioComposerDom();
  });
}

function discardInlineAudioPreview() {
  if (audioPreviewPlayer) {
    try {
      audioPreviewPlayer.pause();
    } catch {}
    audioPreviewPlayer = null;
  }
  if (appState.audioMode === "recording") {
    stopInlineAudioRecording(true);
    return;
  }
  appState.audioMode = "idle";
  appState.audioPreviewData = null;
  syncAudioComposerDom();
}

async function sendInlineAudioPreview() {
  const prev = appState.audioPreviewData;
  if (!prev || !prev.dataUrl) return;
  if (audioPreviewPlayer) {
    try {
      audioPreviewPlayer.pause();
    } catch {}
    audioPreviewPlayer = null;
  }
  const sec = Math.max(1, prev.durSec || 1);
  const dur = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  const url = prev.dataUrl;
  const voicePeaks = Array.isArray(prev.peaks32) && prev.peaks32.length === 32 ? prev.peaks32 : downsamplePeaks(prev.peaks, 32);
  appState.audioMode = "idle";
  appState.audioPreviewData = null;
  syncAudioComposerDom();
  await sendChatPayload({ voice: dur, voicePeaks, audioUrl: url, text: "" });
}

function encodePcmWav(samples, sampleRate) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buf);
  const writeStr = (off, s) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([view], { type: "audio/wav" });
}

async function blobToPlayableAudioDataUrl(blob) {
  const mime = (blob.type || "").toLowerCase();
  if (mime.includes("mp4") || mime.includes("aac") || mime.includes("wav")) {
    return await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = reject;
      r.onload = (ev) => resolve(ev.target.result);
      r.readAsDataURL(blob);
    });
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const arr = await blob.arrayBuffer();
    const buf = await ctx.decodeAudioData(arr);
    ctx.close?.().catch(() => {});
    const targetRate = 16000;
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * targetRate)), targetRate);
    const src = offline.createBufferSource();
    src.buffer = buf;
    src.connect(offline.destination);
    src.start(0);
    const rendered = await offline.startRendering();
    const wavBlob = encodePcmWav(rendered.getChannelData(0), targetRate);
    return await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = reject;
      r.onload = (ev) => resolve(ev.target.result);
      r.readAsDataURL(wavBlob);
    });
  } catch {
    return await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onerror = reject;
      r.onload = (ev) => resolve(ev.target.result);
      r.readAsDataURL(blob);
    });
  }
}

function updateVoiceComposerDom() {
  const row = document.getElementById("composer-row");
  const lockedHost = document.getElementById("voice-locked-host");
  if (!row || !lockedHost) {
    render();
    return;
  }
  const orb = document.getElementById("voice-hold-orb");
  if (orb) orb.style.transform = "";
  const recLive = appState.recordingVoice && !appState.voiceLocked;
  const recLocked = appState.recordingVoice && appState.voiceLocked;
  row.classList.toggle("m-rec-live", recLive);
  row.classList.toggle("hidden", recLocked);
  lockedHost.classList.toggle("hidden", !recLocked);
  if (recLocked) {
    lockedHost.innerHTML = renderMobileVoiceBarHtml({
      locked: true,
      elapsedSec: appState.voiceElapsedSec,
      slideArmed: false,
      icons
    });
  } else {
    const timer = document.getElementById("voice-rec-timer");
    if (timer) {
      const m = Math.floor((appState.voiceElapsedSec || 0) / 60);
      const s = String((appState.voiceElapsedSec || 0) % 60).padStart(2, "0");
      timer.textContent = `${m}:${s}`;
    }
  }
}

async function startVoiceHoldRecording() {
  if (appState.recordingVoice) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (voiceHoldState && voiceHoldState.cancelled) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    voiceActiveStream = stream;
    voiceDiscardOnStop = false;
    appState.recordedChunks = [];
    const audioCands = ["audio/mp4", "audio/mp4;codecs=mp4a.40.2", "audio/aac", "audio/wav", "audio/webm;codecs=opus", "audio/webm"];
    const chosenMime = audioCands.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.(t)) || "";
    const rec = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
    appState.mediaRecorder = rec;
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) appState.recordedChunks.push(e.data);
    };
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      voiceActiveStream = null;
      const shouldDiscard = voiceDiscardOnStop;
      voiceDiscardOnStop = false;
      const chunks = appState.recordedChunks;
      appState.recordedChunks = [];
      if (shouldDiscard || !chunks.length) return;
      const mimeType = rec.mimeType || chosenMime || chunks[0]?.type || "audio/mp4";
      const blob = new Blob(chunks, { type: mimeType });
      if (blob.size < 256) return;
      try {
        const dataUrl = await blobToPlayableAudioDataUrl(blob);
        const sec = Math.max(1, Math.round((Date.now() - appState.recordStartedAt) / 1000));
        const dur = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
        await sendChatPayload({ voice: dur, audioUrl: dataUrl, text: "" });
      } catch {
        showToast("Could not encode voice note");
      }
    };
    appState.recordStartedAt = Date.now();
    appState.voiceElapsedSec = 0;
    appState.voiceLocked = Boolean(voiceHoldState?.locked);
    appState.voiceSlideArmed = false;
    appState.recordingVoice = true;
    rec.start(120);
    clearInterval(voiceTimerInterval);
    voiceTimerInterval = setInterval(() => {
      if (!appState.recordingVoice) return;
      appState.voiceElapsedSec = Math.max(0, Math.floor((Date.now() - appState.recordStartedAt) / 1000));
      document.querySelectorAll("#voice-rec-timer").forEach((el) => {
        const m = Math.floor(appState.voiceElapsedSec / 60);
        const s = String(appState.voiceElapsedSec % 60).padStart(2, "0");
        el.textContent = `${m}:${s}`;
      });
    }, 300);
    if (window.innerWidth < 768) updateVoiceComposerDom();
    else render();
  } catch {
    appState.recordingVoice = false;
    appState.voiceLocked = false;
    voiceHoldState = null;
    showToast("Microphone permission required for voice note");
  }
}

function finishVoiceHoldRecording(send = true) {
  clearInterval(voiceTimerInterval);
  voiceTimerInterval = null;
  if (voiceHoldState && !appState.recordingVoice) {
    voiceHoldState.cancelled = true;
  }
  const wasRecording = appState.recordingVoice;
  appState.recordingVoice = false;
  appState.voiceLocked = false;
  appState.voiceSlideArmed = false;
  voiceDiscardOnStop = !send;
  if (appState.mediaRecorder && appState.mediaRecorder.state !== "inactive") {
    try {
      appState.mediaRecorder.stop();
    } catch {}
  } else if (voiceActiveStream) {
    voiceActiveStream.getTracks().forEach((t) => t.stop());
    voiceActiveStream = null;
  }
  if (wasRecording) {
    if (window.innerWidth < 768) updateVoiceComposerDom();
    else render();
  }
}

async function toggleVoiceRecording() {
  if (!appState.recordingVoice) {
    await startVoiceHoldRecording();
    return;
  }
  finishVoiceHoldRecording(true);
}

function updateVoiceBubbleProgressDom(msgId) {
  const pill = document.querySelector(`.voice-player-pill[data-voice-msg-id="${CSS.escape(msgId)}"]`);
  const st = voicePlaybackById[msgId];
  if (!pill || !st) return;
  const dur = Math.max(0.25, st.duration || 1);
  const ratio = Math.max(0, Math.min(1, (st.currentTime || 0) / dur));
  const bars = pill.querySelectorAll(".voice-wave-bar");
  const litIdx = Math.floor(ratio * bars.length);
  bars.forEach((b, i) => b.classList.toggle("played", i <= litIdx));
  const head = pill.querySelector(".voice-playhead");
  if (head) head.style.left = `calc(${(ratio * 100).toFixed(2)}% - 1px)`;
  const clock = pill.querySelector(".voice-time-txt");
  if (clock) clock.textContent = formatSecClock(Math.floor(st.currentTime || 0), true);
  const spd = pill.querySelector(".voice-speed-pill");
  if (spd) spd.textContent = `${st.rate || 1}x`;
}

function stopVoiceRaf() {
  if (activeVoiceRafId) {
    cancelAnimationFrame(activeVoiceRafId);
    activeVoiceRafId = null;
  }
}

function startVoiceRaf(msgId) {
  stopVoiceRaf();
  const tick = () => {
    if (!activeVoiceAudio || appState.playingVoiceId !== msgId || activeVoiceAudio.paused) {
      activeVoiceRafId = null;
      return;
    }
    const st = voicePlaybackById[msgId] || (voicePlaybackById[msgId] = { currentTime: 0, duration: 1, rate: 1 });
    st.currentTime = activeVoiceAudio.currentTime || 0;
    if (Number.isFinite(activeVoiceAudio.duration) && activeVoiceAudio.duration > 0) {
      st.duration = activeVoiceAudio.duration;
    }
    updateVoiceBubbleProgressDom(msgId);
    activeVoiceRafId = requestAnimationFrame(tick);
  };
  activeVoiceRafId = requestAnimationFrame(tick);
}

function playVoiceMessage(msgId) {
  const m = getMsgs().find((x) => x.id === msgId);
  if (!m || !m.audioUrl) {
    showToast("Audio unavailable for this voice note");
    return;
  }
  const existing = voicePlaybackById[msgId] || {
    currentTime: 0,
    duration: parseDurationSeconds(m.voice),
    rate: 1
  };
  voicePlaybackById[msgId] = existing;

  if (activeVoiceAudio && appState.playingVoiceId === msgId) {
    if (!activeVoiceAudio.paused) {
      existing.currentTime = activeVoiceAudio.currentTime || existing.currentTime || 0;
      activeVoiceAudio.pause();
      stopVoiceRaf();
      appState.playingVoiceId = null;
      updateMessageRowDom(m);
      return;
    }
  }

  if (activeVoiceAudio) {
    try {
      const prevId = appState.playingVoiceId;
      if (prevId && voicePlaybackById[prevId]) {
        voicePlaybackById[prevId].currentTime = activeVoiceAudio.currentTime || 0;
      }
      activeVoiceAudio.pause();
      stopVoiceRaf();
      activeVoiceAudio = null;
      appState.playingVoiceId = null;
      if (prevId) {
        const prevM = getMsgs().find((x) => x.id === prevId);
        if (prevM) updateMessageRowDom(prevM);
      }
    } catch {}
  }

  try {
    const audio = new Audio(m.audioUrl);
    audio.playsInline = true;
    audio.playbackRate = existing.rate || 1;
    activeVoiceAudio = audio;
    appState.playingVoiceId = msgId;

    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        existing.duration = audio.duration;
      }
      if (existing.currentTime > 0 && existing.currentTime < (existing.duration - 0.1)) {
        try {
          audio.currentTime = existing.currentTime;
        } catch {}
      }
    };
    if (existing.currentTime > 0 && existing.currentTime < existing.duration) {
      try {
        audio.currentTime = existing.currentTime;
      } catch {}
    }

    updateMessageRowDom(m);

    audio.onended = () => {
      stopVoiceRaf();
      existing.currentTime = 0;
      if (appState.playingVoiceId === msgId) {
        appState.playingVoiceId = null;
        activeVoiceAudio = null;
        updateMessageRowDom(m);
      }
    };
    audio.onerror = () => {
      stopVoiceRaf();
      existing.currentTime = 0;
      if (appState.playingVoiceId === msgId) {
        appState.playingVoiceId = null;
        activeVoiceAudio = null;
        updateMessageRowDom(m);
      }
      showToast("Could not play this voice format on this device");
    };
    audio.play()
      .then(() => {
        startVoiceRaf(msgId);
      })
      .catch(() => {
        stopVoiceRaf();
        appState.playingVoiceId = null;
        activeVoiceAudio = null;
        updateMessageRowDom(m);
        showToast("Could not play voice note");
      });
  } catch {
    showToast("Could not play voice note");
  }
}

function scrubVoiceMessage(msgId, clientX, waveEl) {
  const m = getMsgs().find((x) => x.id === msgId);
  if (!m || !waveEl) return;
  const r = waveEl.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
  const st = voicePlaybackById[msgId] || (voicePlaybackById[msgId] = { currentTime: 0, duration: parseDurationSeconds(m.voice), rate: 1 });
  const targetTime = ratio * (st.duration || parseDurationSeconds(m.voice));
  st.currentTime = targetTime;
  if (activeVoiceAudio && appState.playingVoiceId === msgId) {
    try {
      activeVoiceAudio.currentTime = targetTime;
    } catch {}
    updateVoiceBubbleProgressDom(msgId);
  } else {
    updateMessageRowDom(m);
  }
}

function cycleVoiceSpeed(msgId) {
  const m = getMsgs().find((x) => x.id === msgId);
  if (!m) return;
  const st = voicePlaybackById[msgId] || (voicePlaybackById[msgId] = { currentTime: 0, duration: parseDurationSeconds(m.voice), rate: 1 });
  const rates = [1, 1.5, 2];
  st.rate = rates[(rates.indexOf(st.rate || 1) + 1) % rates.length];
  if (activeVoiceAudio && appState.playingVoiceId === msgId) {
    activeVoiceAudio.playbackRate = st.rate;
  }
  updateVoiceBubbleProgressDom(msgId);
}

async function decodeAudioUrlToBuffer(audioUrl) {
  const playable = ensurePlayableMediaUrl(audioUrl);
  const resp = await fetch(playable);
  const arr = await resp.arrayBuffer();
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  try {
    return await ctx.decodeAudioData(arr);
  } finally {
    ctx.close?.().catch(() => {});
  }
}

function hydrateVoicePeaksIfNeeded(m) {
  if (!m || !m.id || !m.audioUrl || hydratedVoicePeakIds.has(m.id)) return;
  hydratedVoicePeakIds.add(m.id);
  decodeAudioUrlToBuffer(m.audioUrl)
    .then((buf) => {
      const ch = buf.getChannelData(0);
      if (!ch || ch.length === 0) return;
      const bars = 32;
      const step = Math.max(1, Math.floor(ch.length / bars));
      const peaks = [];
      for (let i = 0; i < bars; i++) {
        const start = i * step;
        const end = Math.min(ch.length, (i + 1) * step);
        let sumSq = 0;
        for (let j = start; j < end; j++) {
          const s = ch[j] || 0;
          sumSq += s * s;
        }
        const rms = Math.sqrt(sumSq / Math.max(1, end - start));
        const lvl = rms > 0 ? Math.min(1, Math.pow(rms * 4.5, 0.7)) : 0;
        peaks.push(Math.max(14, Math.min(100, Math.round(14 + lvl * 86))));
      }
      m.voicePeaks = peaks;
      updateMessageRowDom(m);
    })
    .catch(() => {});
}

async function transcribeVoiceMessageToEnglish(msgId) {
  const m = getMsgs().find((x) => x.id === msgId);
  if (!m || !m.audioUrl) {
    showToast("Audio unavailable to transcribe");
    return;
  }
  if (transcribingVoiceIds.has(msgId)) return;
  transcribingVoiceIds.add(msgId);
  updateMessageRowDom(m);
  try {
    let payloadBody;
    let payloadType = "application/octet-stream";
    try {
      const buf = await decodeAudioUrlToBuffer(m.audioUrl);
      const targetRate = 16000;
      const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * targetRate)), targetRate);
      const src = offline.createBufferSource();
      src.buffer = buf;
      src.connect(offline.destination);
      src.start(0);
      const rendered = await offline.startRendering();
      const wavBlob = encodePcmWav(rendered.getChannelData(0), targetRate);
      payloadBody = await wavBlob.arrayBuffer();
      payloadType = "audio/wav";
    } catch {
      const resp = await fetch(ensurePlayableMediaUrl(m.audioUrl));
      payloadBody = await resp.arrayBuffer();
    }

    const originPrimary = getPublicWebOrigin();
    const urls = originPrimary === DEFAULT_RELAY_ORIGIN
      ? [`${originPrimary}/api/transcribe`]
      : [`${originPrimary}/api/transcribe`, `${DEFAULT_RELAY_ORIGIN}/api/transcribe`];

    let data = null;
    let lastErr = "Transcription unavailable right now";
    for (const url of urls) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": payloadType },
          body: payloadBody
        });
        const parsed = await res.json().catch(() => null);
        if (res.ok && parsed?.ok) {
          data = parsed;
          break;
        }
        if (parsed?.error) lastErr = parsed.error;
      } catch (e) {
        if (e?.message) lastErr = e.message;
      }
    }
    if (!data || !data.text) {
      throw new Error(lastErr || "No speech detected in audio");
    }
    m.voiceTranscript = data.text.trim();
    m.voiceTranscriptLang = data.language || "auto";
    await persistVault();
    showToast("Transcribed in English");
  } catch (err) {
    showToast(err?.message || "Could not transcribe voice note");
  } finally {
    transcribingVoiceIds.delete(msgId);
    updateMessageRowDom(m);
  }
}

function readFilesAsDataUrls(files, handler) {
  for (const f of files) {
    const reader = new FileReader();
    reader.onload = (ev) => handler(f, ev.target.result);
    reader.readAsDataURL(f);
  }
}

function syncChatBottomDockPadding() {
  const cs = document.getElementById("chat-stream");
  if (!cs) return;
  const scrollLocked = Date.now() < jumpScrollLockUntil || Boolean(appState.pendingScrollToMsgId);
  const wasAtBottom = !scrollLocked && (cs.scrollHeight - cs.scrollTop - cs.clientHeight <= 48);
  const typingEl = document.getElementById("m-typing-slot");
  const extrasEl = document.getElementById("chat-extras");
  const barEl = document.getElementById("chat-bottom-bar");
  const h = (typingEl?.offsetHeight || 0) + (extrasEl?.offsetHeight || 0) + (barEl?.offsetHeight || 0);
  const pad = Math.max(76, h + 12);
  cs.style.paddingBottom = `${pad}px`;
  if (wasAtBottom) cs.scrollTop = cs.scrollHeight;
  updateChatScrollFabs();
}

function autoSizeMsgInput(el) {
  if (!el) return;
  el.style.height = "auto";
  const next = Math.min(120, Math.max(24, el.scrollHeight || 24));
  el.style.height = `${next}px`;
  const pill = document.getElementById("msg-pill");
  if (pill) pill.classList.toggle("multiline", next > 34);
  syncChatBottomDockPadding();
}

let lastBottomNavKey = null;

function initBottomNavLiquidLens() {
  const nav = document.querySelector(".bottom-nav");
  if (!nav || nav.dataset.lensBound === "1") return;
  const lens = nav.querySelector(".nav-liquid-lens");
  const getItems = () => Array.from(nav.querySelectorAll(".nav-item[data-screen]"));
  if (!lens || !getItems().length) return;
  nav.dataset.lensBound = "1";

  const placeLensOn = (el, instant = false) => {
    if (!el) return;
    const navRect = nav.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (!r.width || !navRect.width) return;
    if (instant) {
      lens.style.transition = "none";
    }
    lens.style.setProperty("--lens-x", `${Math.round(r.left - navRect.left)}px`);
    lens.style.width = `${Math.round(r.width)}px`;
    lens.style.opacity = "1";
    if (instant) {
      void lens.offsetWidth;
      lens.style.transition = "";
    }
    if (el.dataset?.screen) lastBottomNavKey = el.dataset.screen;
  };

  nav._placeLensOnScreen = (key, instant = false) => {
    const items = getItems();
    const target = items.find((it) => it.dataset.screen === key) || nav.querySelector(".nav-item.active") || items[0];
    if (target) {
      lastBottomNavKey = target.dataset.screen || key;
      placeLensOn(target, instant);
    }
  };

  const items0 = getItems();
  const activeItem = nav.querySelector(".nav-item.active") || items0[0];
  const prevItem = lastBottomNavKey ? items0.find((it) => it.dataset.screen === lastBottomNavKey) : null;
  lastBottomNavKey = activeItem?.dataset?.screen || null;

  if (prevItem && prevItem !== activeItem) {
    placeLensOn(prevItem, true);
    requestAnimationFrame(() => placeLensOn(activeItem, false));
  } else {
    placeLensOn(activeItem, true);
  }

  let tracking = false;
  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let prevX = 0;
  let lastHoverIdx = -1;
  let suppressTrustedClickUntil = 0;
  let settleTimer = null;
  let moveRaf = 0;
  let pendingClientX = 0;

  const findClosestIdx = (clientX) => {
    const items = getItems();
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect();
      const d = Math.abs(clientX - (r.left + r.width / 2));
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  const engageGlass = () => {
    clearTimeout(settleTimer);
    nav.classList.add("glass-engaged");
    lens.classList.add("glass-active");
  };

  const releaseGlass = (delayMs = 110) => {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      lens.style.removeProperty("--lens-sx");
      lens.style.removeProperty("--lens-sy");
      lens.classList.remove("glass-active", "dragging");
      nav.classList.remove("glass-engaged");
      getItems().forEach((it) => it.classList.remove("hover-lift"));
    }, delayMs);
  };

  nav.addEventListener("click", (e) => {
    if (e.isTrusted && Date.now() < suppressTrustedClickUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  nav.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    tracking = true;
    dragging = false;
    pointerId = e.pointerId;
    startX = e.clientX;
    prevX = e.clientX;
    lastHoverIdx = findClosestIdx(e.clientX);
  }, { passive: true });

  const applySlideFrame = () => {
    moveRaf = 0;
    if (!tracking || !dragging) return;
    const items = getItems();
    const navRect = nav.getBoundingClientRect();
    const lensW = lens.offsetWidth || items[0]?.offsetWidth || 64;
    const rawLeft = pendingClientX - navRect.left - lensW / 2;
    const clampedLeft = Math.max(4, Math.min(navRect.width - lensW - 4, rawLeft));
    const vel = Math.min(14, Math.abs(pendingClientX - prevX));
    prevX = pendingClientX;
    const sx = (1.06 + vel * 0.003).toFixed(3);
    const sy = (1.09 - vel * 0.0015).toFixed(3);
    lens.style.setProperty("--lens-sx", sx);
    lens.style.setProperty("--lens-sy", sy);
    lens.style.setProperty("--lens-x", `${Math.round(clampedLeft)}px`);
    const idx = findClosestIdx(pendingClientX);
    items.forEach((it, i) => it.classList.toggle("hover-lift", i === idx));
    if (idx !== lastHoverIdx) {
      lastHoverIdx = idx;
      triggerHaptic("light");
    }
  };

  nav.addEventListener("pointermove", (e) => {
    if (!tracking || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    if (!dragging && Math.abs(dx) > 7) {
      dragging = true;
      cancelProfileHold();
      engageGlass();
      lens.classList.add("dragging");
      try { nav.setPointerCapture(e.pointerId); } catch {}
    }
    if (!dragging) return;
    pendingClientX = e.clientX;
    if (!moveRaf) moveRaf = requestAnimationFrame(applySlideFrame);
  }, { passive: true });

  const finishDrag = (e) => {
    if (!tracking || (pointerId !== null && e.pointerId !== pointerId)) return;
    const wasDragging = dragging;
    tracking = false;
    dragging = false;
    pointerId = null;
    if (moveRaf) {
      cancelAnimationFrame(moveRaf);
      moveRaf = 0;
    }
    lens.classList.remove("dragging");
    if (!wasDragging) return;
    suppressTrustedClickUntil = Date.now() + 180;
    const items = getItems();
    const targetEl = items[lastHoverIdx >= 0 ? lastHoverIdx : 0];
    placeLensOn(targetEl, false);
    releaseGlass(120);
    if (targetEl) {
      triggerHaptic("light");
      targetEl.click();
    }
  };

  nav.addEventListener("pointerup", finishDrag, { passive: true });
  nav.addEventListener("pointercancel", finishDrag, { passive: true });
}

function bindAppEvents() {
  const cs = document.getElementById("chat-stream");
  const dock = document.getElementById("chat-bottom-dock");
  if (cs) {
    let fabRaf = 0;
    cs.addEventListener("scroll", () => {
      bumpChatLockActivity();
      if (fabRaf) return;
      fabRaf = requestAnimationFrame(() => {
        fabRaf = 0;
        updateChatScrollFabs();
      });
    }, { passive: true });
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => {
        syncChatBottomDockPadding();
      });
      ro.observe(cs);
      if (dock) ro.observe(dock);
    }
    syncChatBottomDockPadding();
    requestAnimationFrame(() => syncChatBottomDockPadding());
  }
  const profScroll = document.getElementById("wa-profile-scroll");
  if (profScroll) {
    const syncProfTitle = () => {
      const ttl = document.getElementById("wa-profile-top-title");
      if (ttl) ttl.classList.toggle("visible", profScroll.scrollTop > 120);
    };
    let profRaf = 0;
    profScroll.addEventListener("scroll", () => {
      if (profRaf) return;
      profRaf = requestAnimationFrame(() => {
        profRaf = 0;
        syncProfTitle();
      });
    }, { passive: true });
    syncProfTitle();
  }
  const profSearch = document.getElementById("wa-profile-search-in");
  if (profSearch) {
    profSearch.oninput = () => {
      appState.profileSearchQuery = profSearch.value || "";
      const pos = profSearch.selectionStart ?? appState.profileSearchQuery.length;
      render();
      const next = document.getElementById("wa-profile-search-in");
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch {}
      }
    };
  }
  initBottomNavLiquidLens();

  const peerSearch = document.getElementById("peer-search");
  if (peerSearch) {
    peerSearch.oninput = (e) => {
      appState.search = e.target.value;
      updatePeerListItemDom();
    };
  }

  const msgIn = document.getElementById("msg-in");
  if (msgIn) {
    autoSizeMsgInput(msgIn);
    msgIn.oninput = (e) => {
      appState.draftText = e.target.value;
      autoSizeMsgInput(e.target);
      const row = document.getElementById("composer-row");
      if (row) row.classList.toggle("has-text", appState.draftText.length > 0);
      if (appState.draftText.trim().length > 0) notifyLocalTypingActivity();
      else stopLocalTypingSignal();
    };
    msgIn.onkeydown = (e) => {
      if (e.key === "Enter" && !e.shiftKey && window.innerWidth >= 768) {
        e.preventDefault();
        handleSendText();
      }
    };
  }

  const chatSearchIn = document.getElementById("in-chat-search-in");
  if (chatSearchIn) {
    chatSearchIn.oninput = (e) => {
      const pos = e.target.selectionStart;
      appState.chatSearchQuery = e.target.value;
      const matches = getChatSearchMatches(getMsgs(), appState.chatSearchQuery);
      appState.chatSearchIdx = matches.length ? matches.length - 1 : 0;
      render();
      const el = document.getElementById("in-chat-search-in");
      if (el) {
        el.focus();
        if (typeof pos === "number") el.setSelectionRange(pos, pos);
      }
      setTimeout(() => {
        document.querySelector(".bubble-row.search-current")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 20);
    };
  }

  const joinForm = document.getElementById("join-invite-form");
  if (joinForm) {
    joinForm.onsubmit = async (e) => {
      e.preventDefault();
      const tok = parseInviteInput(document.getElementById("join-invite-input").value);
      if (!tok) return;
      await net.openInviteChannel(tok, appState.vault.keys, appState.vault.profile);
      showToast("Connecting on 1-time invite...");
    };
  }

  const pickQrImage = document.getElementById("pick-qr-image");
  if (pickQrImage) {
    pickQrImage.onchange = () => {
      const f = pickQrImage.files?.[0];
      if (f) decodeQrFromImageFile(f);
    };
  }

  bindAttachInputEvents();
  bindCameraAndEditorEvents();
  bindProfileAndSettingsForms();
}

function updateGallerySheetDom({ refreshBody = false } = {}) {
  const sheet = document.getElementById("m-gallery-sheet");
  if (!sheet) return false;
  const sel = appState.gallerySelectedIds || [];
  sheet.classList.toggle("expanded", Boolean(appState.galleryExpanded));
  const expIco = document.getElementById("m-gallery-expand-ico");
  if (expIco) expIco.style.transform = `rotate(${appState.galleryExpanded ? "-90deg" : "90deg"})`;
  sheet.querySelectorAll(".m-seg-btn[data-tab]").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === appState.galleryTab);
  });
  const hdBtn = document.getElementById("m-gallery-hd-btn");
  if (hdBtn) hdBtn.classList.toggle("active", appState.galleryHd !== false);
  const doneBtn = document.getElementById("m-gallery-done-btn");
  if (doneBtn) doneBtn.classList.toggle("ready", sel.length > 0);
  const footLbl = document.getElementById("m-gallery-footer-label");
  if (footLbl) footLbl.textContent = sel.length > 0 ? `Selected (${sel.length}) · Send or Add More` : "Browse System Photos";
  const scroll = document.getElementById("m-gallery-scroll");
  if (scroll) {
    if (refreshBody) {
      scroll.innerHTML = renderQuickGalleryBodyHtml({
        items: buildQuickGalleryItems(),
        albums: appState.galleryAlbums || [],
        hasMore: Boolean(appState.galleryNativeHasMore),
        nativeStatus: appState.galleryNativeStatus || "default",
        tab: appState.galleryTab || "photos",
        selectedIds: sel,
        activeAlbum: appState.galleryActiveAlbum,
        activeAlbumTitle: appState.galleryActiveAlbumTitle || "",
        singlePick: Boolean(appState.galleryFromCamera),
        icons,
        esc
      });
      scroll.scrollTop = 0;
      bindAttachInputEvents();
    } else {
      scroll.querySelectorAll(".m-gallery-tile[data-id]").forEach((tile) => {
        const idx = sel.indexOf(tile.dataset.id);
        tile.classList.toggle("selected", idx >= 0);
        const badge = tile.querySelector(".m-gallery-num-badge");
        if (badge) badge.textContent = idx >= 0 ? String(idx + 1) : "";
      });
    }
  }
  return true;
}

function bindAttachInputEvents() {
  const handleDeviceGalleryFiles = (files) => {
    const arr = Array.from(files || []).slice(0, 50);
    if (!arr.length) return;
    let remaining = arr.length;
    for (const f of arr) {
      const isVid = f.type.startsWith("video/");
      const reader = new FileReader();
      reader.onload = (ev) => {
        const id = `dev_${randomToken(6)}`;
        appState.galleryDeviceItems.unshift({
          id,
          type: isVid ? "video" : "photo",
          src: ev.target.result,
          durationSec: 4,
          source: "device"
        });
        if (!appState.gallerySelectedIds.includes(id) && appState.gallerySelectedIds.length < 50) {
          appState.gallerySelectedIds.push(id);
        }
        remaining -= 1;
        if (remaining <= 0) {
          saveGalleryItemsToIdb(appState.galleryDeviceItems);
          if (!updateGallerySheetDom({ refreshBody: true })) renderOverlaysOnly();
        }
      };
      reader.readAsDataURL(f);
    }
  };
  for (const id of ["pick-gallery-device", "pick-gallery-device-2", "pick-gallery-device-empty", "pick-gallery-device-col"]) {
    const el = document.getElementById(id);
    if (el) el.onchange = () => handleDeviceGalleryFiles(el.files);
  }

  const pickPhotos = document.getElementById("pick-photos");
  if (pickPhotos) {
    pickPhotos.onchange = async () => {
      const files = Array.from(pickPhotos.files || []);
      pickPhotos.value = "";
      for (const f of files) {
        try {
          const dataUrl = await compressOutboundPhotoFile(f);
          if (dataUrl) {
            await sendChatPayload({ photo: dataUrl, text: "" });
          }
        } catch (err) {
          showToast(err?.message || "Could not send photo");
        }
      }
    };
  }

  const pickDocAny = document.getElementById("pick-doc-any");
  if (pickDocAny) {
    pickDocAny.onchange = () => {
      readFilesAsDataUrls(Array.from(pickDocAny.files || []), (f, dataUrl) => {
        sendChatPayload({
          doc: {
            name: f.name,
            size: formatBytes(f.size),
            ext: (f.name.split(".").pop() || "FILE").toUpperCase(),
            url: dataUrl,
            isImageDoc: f.type.startsWith("image/")
          },
          text: ""
        });
      });
    };
  }

  const pickDocImg = document.getElementById("pick-doc-img");
  if (pickDocImg) {
    pickDocImg.onchange = () => {
      readFilesAsDataUrls(Array.from(pickDocImg.files || []), (f, dataUrl) => {
        sendChatPayload({
          doc: {
            name: f.name,
            size: formatBytes(f.size),
            ext: (f.name.split(".").pop() || "IMG").toUpperCase(),
            url: dataUrl,
            isImageDoc: true
          },
          text: ""
        });
      });
    };
  }
}

function bindProfileAndSettingsForms() {
  const settingsSearchIn = document.getElementById("settings-search-in");
  if (settingsSearchIn) {
    settingsSearchIn.oninput = (e) => {
      const pos = e.target.selectionStart;
      appState.settingsSearch = e.target.value;
      renderOverlaysOnly();
      const el = document.getElementById("settings-search-in");
      if (el) {
        el.focus();
        if (typeof pos === "number") el.setSelectionRange(pos, pos);
      }
    };
  }

  const passcodeModalForm = document.getElementById("passcode-modal-form");
  if (passcodeModalForm) {
    passcodeModalForm.onsubmit = async (e) => {
      e.preventDefault();
      const modal = appState.passcodeModal;
      const pw = document.getElementById("passcode-modal-input")?.value || "";
      if (!modal || !pw) return;
      if (modal.kind === "export-vault") {
        try {
          const json = await exportEncryptedBackup(appState.vault, pw);
          const blob = new Blob([json], { type: "application/json" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = `veil-backup-${new Date().toISOString().slice(0, 10)}.veilvault`;
          a.click();
          appState.passcodeModal = null;
          renderOverlaysOnly();
          showToast("Encrypted backup exported");
        } catch (err) {
          showToast(err?.message || "Export failed");
        }
      } else if (modal.kind === "rename-contact") {
        const c = getContact(modal.contactId);
        const nextName = pw.trim();
        if (c && nextName) {
          c.name = nextName;
          appState.passcodeModal = null;
          await persistVault();
          broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
          render();
          showToast("Contact renamed");
        }
      } else if (modal.kind === "set-chat-lock" || modal.kind === "change-chat-lock-pass") {
        const c = getContact(modal.contactId);
        if (c && pw.length >= 4) {
          const isChange = modal.kind === "change-chat-lock-pass";
          c.locked = true;
          c.lockPassHash = await hashChatLockPasscode(c.id, pw);
          c.lockPassLen = pw.length;
          c.lockPassIsNum = /^\d+$/.test(pw);
          if (!isChange) delete appState.lockedChatUnlockedIds[c.id];
          appState.passcodeModal = null;
          const label = chatLockPlatformLabel();
          if (label && hasNativeBiometricBridge() && appState.biometricAvailable && appState.vault?.prefs?.chatLockBio !== false) {
            try {
              appState.suppressBgLock = true;
              await enrollNativeBiometric(`chat_lock_${c.id}`, pw);
              try { localStorage.setItem(`veil_chat_bio_${c.id}`, "1"); } catch {}
            } catch {}
            setTimeout(() => {
              appState.suppressBgLock = false;
            }, 500);
          }
          await persistVault();
          broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
          render();
          showToast(
            isChange
              ? "Chat passcode updated"
              : label
                ? `Chat locked (${label} + Passcode)`
                : "Chat locked with passcode"
          );
        }
      } else if (modal.kind === "disable-chat-lock") {
        const c = getContact(modal.contactId);
        if (c && (await verifyChatLockPasscode(c, pw))) {
          await completeChatUnlockSuccess(c.id, "disable");
        } else {
          showToast("Incorrect chat password");
        }
      } else if (modal.kind === "unlock-chat") {
        const c = getContact(modal.contactId);
        if (c && (await verifyChatLockPasscode(c, pw))) {
          await completeChatUnlockSuccess(c.id, "open");
        } else {
          showToast("Incorrect chat password");
        }
      } else if (modal.kind === "set-us-lock" || modal.kind === "change-us-lock-pass") {
        if (pw.length >= 4) {
          const isChange = modal.kind === "change-us-lock-pass";
          const us = ensureUsSectionVault();
          us.lockPassHash = await hashUsLockPasscode(pw);
          us.lockPassLen = pw.length;
          us.lockPassIsNum = /^\d+$/.test(pw);
          if (!isChange) us.bioEnabled = true;
          appState.passcodeModal = null;
          const label = chatLockPlatformLabel();
          const keyId = `us_lock_${appState.activeProfileId || "default"}`;
          if (label && hasNativeBiometricBridge() && appState.biometricAvailable && us.bioEnabled !== false) {
            try {
              appState.suppressBgLock = true;
              await enrollNativeBiometric(keyId, pw);
            } catch {}
            setTimeout(() => {
              appState.suppressBgLock = false;
            }, 500);
          }
          await persistVault();
          broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
          await completeUsUnlockSuccess("open");
          showToast(
            isChange
              ? "Us password updated"
              : label
                ? `Us protected (${label} + Password)`
                : "Us protected with password"
          );
        } else {
          showToast("Password must be at least 4 characters");
        }
      }
    };
  }

  const usNoteForm = document.getElementById("us-add-note-form");
  if (usNoteForm) {
    usNoteForm.onsubmit = async (e) => {
      e.preventDefault();
      const inp = document.getElementById("us-note-text-in");
      const text = String(inp?.value || "").trim();
      if (!text || !appState.vault || !appState.usUnlocked) return;
      const us = ensureUsSectionVault();
      const timeLabel = new Date().toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
      const item = { id: `un_${randomToken(6)}`, text, ts: Date.now(), timeLabel };
      us.notes.unshift(item);
      appState.usShowForm = "";
      await persistVault();
      broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
      const partner = getUsPartnerContact();
      if (partner) await sendUsPartnerSignal(partner, { action: "item-upsert", kindKey: "note", item });
      render();
      showToast("Note saved");
    };
  }

  const usDateForm = document.getElementById("us-add-date-form");
  if (usDateForm) {
    usDateForm.onsubmit = async (e) => {
      e.preventDefault();
      const title = String(document.getElementById("us-date-title-in")?.value || "").trim();
      const date = String(document.getElementById("us-date-val-in")?.value || "").trim();
      if (!title || !date || !appState.vault || !appState.usUnlocked) return;
      const us = ensureUsSectionVault();
      const item = { id: `ud_${randomToken(6)}`, title, date, ts: Date.now() };
      us.dates.unshift(item);
      appState.usShowForm = "";
      await persistVault();
      broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
      const partner = getUsPartnerContact();
      if (partner) await sendUsPartnerSignal(partner, { action: "item-upsert", kindKey: "date", item });
      render();
      showToast("Special date saved");
    };
  }

  const usPartnerForm = document.getElementById("us-partner-form");
  if (usPartnerForm) {
    usPartnerForm.onsubmit = async (e) => {
      e.preventDefault();
      if (!appState.vault || !appState.usUnlocked) return;
      const us = ensureUsSectionVault();
      us.partnerName = String(document.getElementById("us-partner-name-in")?.value || "").trim();
      us.togetherSince = String(document.getElementById("us-together-since-in")?.value || "").trim();
      appState.usSettingsOpen = false;
      await persistVault();
      broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
      const partner = getUsPartnerContact();
      if (partner) await sendUsPartnerSignal(partner, { action: "meta-update", togetherSince: us.togetherSince });
      render();
      showToast("Us details updated");
    };
  }

  const usPhotoPick = document.getElementById("us-photo-pick");
  if (usPhotoPick) {
    usPhotoPick.onchange = async () => {
      const files = Array.from(usPhotoPick.files || []);
      usPhotoPick.value = "";
      if (files.length === 0 || !appState.vault || !appState.usUnlocked) return;
      const us = ensureUsSectionVault();
      const added = [];
      for (const f of files.slice(0, 8)) {
        const src = await compressUsMemoryFile(f);
        if (src) {
          const item = { id: `um_${randomToken(6)}`, src, caption: "", ts: Date.now() };
          us.memories.unshift(item);
          added.push(item);
        }
      }
      await persistVault();
      broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
      const partner = getUsPartnerContact();
      if (partner) {
        for (const item of added) {
          await sendUsPartnerSignal(partner, { action: "item-upsert", kindKey: "memory", item });
        }
      }
      render();
      showToast(files.length > 1 ? "Memories added" : "Memory added");
    };
  }

  const drawCanvas = document.getElementById("hussh-draw-canvas");
  if (drawCanvas && drawCanvas.dataset.bound !== "1") {
    drawCanvas.dataset.bound = "1";
    const ctx = drawCanvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#0d0d12";
      ctx.fillRect(0, 0, drawCanvas.width, drawCanvas.height);
      if (drawBackupDataUrl) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0);
        img.src = drawBackupDataUrl;
      }
      let drawing = false;
      const getPt = (e) => {
        const r = drawCanvas.getBoundingClientRect();
        return {
          x: ((e.clientX - r.left) / Math.max(1, r.width)) * drawCanvas.width,
          y: ((e.clientY - r.top) / Math.max(1, r.height)) * drawCanvas.height
        };
      };
      drawCanvas.onpointerdown = (e) => {
        e.preventDefault();
        drawing = true;
        const p = getPt(e);
        ctx.strokeStyle = appState.drawColor || "#ffffff";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
      };
      drawCanvas.onpointermove = (e) => {
        if (!drawing) return;
        const p = getPt(e);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      };
      const endStroke = () => {
        if (!drawing) return;
        drawing = false;
        drawBackupDataUrl = drawCanvas.toDataURL("image/png");
      };
      drawCanvas.onpointerup = endStroke;
      drawCanvas.onpointercancel = endStroke;
    }
  }

  const linkDeviceForm = document.getElementById("link-device-form");
  if (linkDeviceForm) {
    linkDeviceForm.onsubmit = async (e) => {
      e.preventDefault();
      const raw = document.getElementById("link-device-input")?.value || "";
      const tok = parseDeviceLinkInput(raw);
      if (!tok) return showToast("Paste a valid veil://link/... code");
      await linkDeviceFromPrimary(tok);
    };
  }

  const editProfileForm = document.getElementById("edit-profile-form");
  if (editProfileForm) {
    editProfileForm.onsubmit = async (e) => {
      e.preventDefault();
      const p = appState.vault.profile;
      const n = document.getElementById("ep-name").value.trim();
      let u = document.getElementById("ep-user").value.trim();
      const s = document.getElementById("ep-status").value.trim();
      if (n) p.displayName = n;
      if (u) {
        if (!u.startsWith("@")) u = "@" + u;
        p.username = u;
      }
      p.statusNote = s;
      appState.editingProfile = false;
      saveAccountCardMeta(appState.activeProfileId, p);
      await persistVault();
      broadcastSyncOp({ op: "profile-update", profile: { ...p } });
      render();
      showToast("Profile updated");
    };
  }

  const pickAvatar = document.getElementById("pick-avatar");
  if (pickAvatar) {
    pickAvatar.onchange = () => {
      const f = pickAvatar.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = async (ev) => {
        appState.vault.profile.avatarUrl = ev.target.result;
        saveAccountCardMeta(appState.activeProfileId, appState.vault.profile);
        await persistVault();
        broadcastSyncOp({ op: "profile-update", profile: { ...appState.vault.profile } });
        render();
      };
      r.readAsDataURL(f);
    };
  }

  const pickWallpaper = document.getElementById("pick-wallpaper");
  if (pickWallpaper) {
    pickWallpaper.onchange = async () => {
      const f = pickWallpaper.files?.[0];
      if (!f || !appState.vault) return;
      try {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error("Could not read image"));
          reader.onload = () => {
            const rawUrl = reader.result;
            const img = new Image();
            img.onerror = () => resolve(rawUrl);
            img.onload = () => {
              const maxSide = 1440;
              const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
              const w = Math.max(1, Math.round((img.width || 800) * scale));
              const h = Math.max(1, Math.round((img.height || 800) * scale));
              const canvas = document.createElement("canvas");
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext("2d");
              if (!ctx) return resolve(rawUrl);
              ctx.drawImage(img, 0, 0, w, h);
              resolve(canvas.toDataURL("image/jpeg", 0.84));
            };
            img.src = rawUrl;
          };
          reader.readAsDataURL(f);
        });
        const c = getContact(appState.contactInfoId || appState.selectedContactId);
        appState.vault.prefs.customWallpaper = dataUrl;
        if ((appState.mobileSubView === "chat-theme" || appState.desktopInfoView === "chat-theme") && c) {
          c.localCustomWallpaper = dataUrl;
          await persistVault();
          if (typeof dataUrl === "string" && dataUrl.length < 900000) {
            broadcastSyncOp({ op: "local-custom-wallpaper", contactId: c.id, channelHash: c.channelHash, dataUrl });
          }
        } else {
          appState.vault.prefs.chatWallpaper = "custom";
          await persistVault();
          if (typeof dataUrl === "string" && dataUrl.length < 900000) {
            broadcastSyncOp({ op: "wallpaper-update", chatWallpaper: "custom", customWallpaper: dataUrl });
          }
        }
        render();
        showToast("Private gallery wallpaper applied (only visible to you)");
      } catch (err) {
        showToast(err?.message || "Could not load wallpaper image");
      }
    };
  }

  const transSlider = document.getElementById("ui-transparency-range");
  if (transSlider && transSlider.dataset.bound !== "1") {
    transSlider.dataset.bound = "1";
    transSlider.oninput = (e) => {
      const v = Math.max(0, Math.min(100, Number(e.target.value) || 0));
      if (appState.vault?.prefs) appState.vault.prefs.uiTransparency = v;
      try {
        localStorage.setItem("veil_ui_transparency", String(v));
      } catch {}
      const valBadge = document.getElementById("ui-transparency-val");
      if (valBadge) valBadge.textContent = `${Math.round(v)}%`;
      applyRootTheme();
    };
    transSlider.onchange = async () => {
      await persistVault().catch(() => {});
    };
  }
}

function openChatContextMenu(contactId, clientX, clientY) {
  if (!contactId || !appState.vault) return;
  const menuW = 224;
  const menuH = 340;
  const x = Math.max(8, Math.min(clientX, window.innerWidth - menuW - 8));
  const y = Math.max(8, Math.min(clientY, window.innerHeight - menuH - 8));
  appState.chatContextMenu = { contactId, x, y };
  document.querySelectorAll(".peer-row.ctx-open").forEach((el) => el.classList.remove("ctx-open"));
  const row = document.querySelector(`.peer-row[data-id="${CSS.escape(contactId)}"]`);
  if (row) row.classList.add("ctx-open");
  renderOverlaysOnly();
}

function closeChatContextMenu() {
  if (!appState.chatContextMenu) return;
  appState.chatContextMenu = null;
  document.querySelectorAll(".peer-row.ctx-open").forEach((el) => el.classList.remove("ctx-open"));
  renderOverlaysOnly();
}

document.addEventListener("contextmenu", (e) => {
  if (!appState.vault) return;
  const row = e.target.closest(".peer-row[data-id]");
  if (row) {
    e.preventDefault();
    openChatContextMenu(row.dataset.id, e.clientX, e.clientY);
    return;
  }
  const bubble = e.target.closest(".bubble[data-msg-id]");
  if (bubble && !appState.msgSelectMode) {
    if (bubble.classList.contains("is-text-selecting") || appState.selectingMsgTextId === bubble.dataset.msgId) {
      return;
    }
    e.preventDefault();
    const rect = bubble.getBoundingClientRect();
    appState.msgActionModalId = bubble.dataset.msgId;
    appState.msgActionMoreOpen = false;
    appState.msgActionAnchor = {
      top: rect.top,
      left: rect.left,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
      me: bubble.classList.contains("me")
    };
    appState.activeMsgId = null;
    renderOverlaysOnly();
  }
});

function canNavigateBack() {
  if (appState.otaModal && (appState.otaModal.stage === "available" || appState.otaModal.stage === "updating")) {
    return false;
  }
  if (appState.lockScreen) return true;
  if (!appState.vault) {
    return Boolean(appState.linkSetup || (appState.authMode !== "unlock" && (appState.authMode !== "welcome" || appState.profiles.length > 0)));
  }
  return Boolean(
    appState.passcodeModal ||
      appState.selectingMsgTextId ||
      appState.mediaLightbox ||
      appState.photoPreviewSrc ||
      appState.videoPreviewData ||
      appState.mediaEditor ||
      appState.camUi.open ||
      appState.qrScannerOpen ||
      appState.contactPickerOpen ||
      appState.forwardMsgId ||
      appState.deleteSheetOpen ||
      appState.mediaTileMenu ||
      appState.msgActionModalId ||
      appState.callRowActionLogId ||
      appState.callRowMoreSheetLogId ||
      appState.chatRowMoreSheetId ||
      appState.callsPickerKind ||
      appState.chatsMoreMenuOpen ||
      appState.callsMoreMenuOpen ||
      appState.chatListSelectMode ||
      appState.callInfoContactId ||
      appState.muteSheetOpen ||
      appState.chatHeaderMenuOpen ||
      appState.contactInfoId ||
      appState.chatContextMenu ||
      appState.editSidebarOpen ||
      appState.sidebarFooterMenuOpen ||
      appState.desktopMenuOpen ||
      appState.settingsPopupOpen ||
      appState.usSettingsOpen ||
      Boolean(appState.usShowForm) ||
      appState.mobileSubView ||
      appState.chatSearchOpen ||
      appState.msgSelectMode ||
      appState.stickersOpen ||
      appState.drawingOpen ||
      appState.gallerySheetOpen ||
      appState.audioMode !== "idle" ||
      appState.attachOpen ||
      appState.replyTo ||
      appState.editingMsgId ||
      appState.activeMsgId ||
      appState.screen !== "home" ||
      appState.railTab !== "home" ||
      appState.chatFilter !== "all"
  );
}

function navigateBack() {
  if (appState.otaModal && (appState.otaModal.stage === "available" || appState.otaModal.stage === "updating")) {
    return true;
  }
  if (appState.lockScreen) {
    const ls = appState.lockScreen;
    appState.lockScreen = null;
    if (ls.target === "vault" || !appState.vault) appState.skipAutoBioPrompt = true;
    renderOverlaysOnly();
    return true;
  }
  if (!appState.vault) {
    if (appState.linkSetup) {
      net.disconnectAll();
      appState.linkSetup = null;
      render();
      return true;
    }
    if (appState.authMode !== "unlock" && (appState.authMode !== "welcome" || appState.profiles.length > 0)) {
      appState.authMode = appState.profiles.length > 0 ? "unlock" : "welcome";
      appState.skipAutoBioPrompt = false;
      render();
      return true;
    }
    return false;
  }

  if (appState.passcodeModal) {
    appState.passcodeModal = null;
    renderOverlaysOnly();
    return true;
  }
  if (appState.selectingMsgTextId) {
    clearSelectingMsgText();
    return true;
  }
  if (appState.mediaTileMenu) {
    appState.mediaTileMenu = null;
    renderOverlaysOnly();
    return true;
  }
  if (appState.mediaLightbox) {
    resetLbZoom(false);
    appState.mediaLightbox = null;
    clearLightboxVisualEffects();
    renderOverlaysOnly();
    return true;
  }
  if (appState.photoPreviewSrc) {
    appState.photoPreviewSrc = "";
    appState.photoPreviewViewOnceId = null;
    renderOverlaysOnly();
    return true;
  }
  if (appState.videoPreviewData) {
    appState.videoPreviewData = null;
    renderOverlaysOnly();
    return true;
  }
  if (appState.mediaEditor) {
    appState.mediaEditor = null;
    renderOverlaysOnly();
    return true;
  }
  if (appState.camUi.open) {
    stopCameraModalStream();
    appState.camUi.open = false;
    renderOverlaysOnly();
    return true;
  }
  if (appState.qrScannerOpen) {
    stopQrScanner();
    appState.qrScannerOpen = false;
    render();
    return true;
  }
  if (appState.contactPickerOpen) {
    appState.contactPickerOpen = false;
    renderOverlaysOnly();
    return true;
  }
  if (appState.deleteSheetOpen) {
    appState.deleteSheetOpen = false;
    renderOverlaysOnly();
    return true;
  }
  if (appState.msgActionModalId) {
    appState.msgActionModalId = null;
    appState.msgActionMoreOpen = false;
    renderOverlaysOnly();
    return true;
  }
  if (appState.callRowActionLogId) {
    appState.callRowActionLogId = null;
    appState.callRowActionMoreOpen = false;
    renderOverlaysOnly();
    return true;
  }
  if (appState.callRowMoreSheetLogId) {
    appState.callRowMoreSheetLogId = null;
    renderOverlaysOnly();
    return true;
  }
  if (appState.chatRowMoreSheetId) {
    appState.chatRowMoreSheetId = null;
    renderOverlaysOnly();
    return true;
  }
  if (appState.usUnlocked && appState.usSettingsOpen) {
    appState.usSettingsOpen = false;
    renderOverlaysOnly();
    return true;
  }
  if (appState.callsPickerKind) {
    appState.callsPickerKind = null;
    renderOverlaysOnly();
    return true;
  }
  if (appState.chatsMoreMenuOpen) {
    appState.chatsMoreMenuOpen = false;
    render();
    return true;
  }
  if (appState.callsMoreMenuOpen) {
    appState.callsMoreMenuOpen = false;
    render();
    return true;
  }
  if (appState.chatListSelectMode) {
    appState.chatListSelectMode = false;
    appState.selectedChatIds = [];
    render();
    return true;
  }
  if (appState.callInfoContactId && appState.screen === "calls") {
    appState.callInfoContactId = null;
    appState.callInfoName = "";
    render();
    return true;
  }
  if (appState.muteSheetOpen) {
    appState.muteSheetOpen = false;
    renderOverlaysOnly();
    return true;
  }
  if (appState.chatHeaderMenuOpen) {
    appState.chatHeaderMenuOpen = false;
    renderOverlaysOnly();
    return true;
  }
  if (appState.forwardMsgId) {
    appState.forwardMsgId = null;
    renderOverlaysOnly();
    return true;
  }
  if (appState.chatSearchOpen) {
    appState.chatSearchOpen = false;
    appState.chatSearchQuery = "";
    render();
    return true;
  }
  if (appState.msgSelectMode) {
    appState.msgSelectMode = false;
    appState.selectedMsgIds = [];
    render();
    return true;
  }
  if (appState.mobileSubView) {
    if (appState.bubblePickerOpen) {
      appState.bubblePickerOpen = false;
      render();
      return true;
    }
    if (appState.themeResetMenuOpen) {
      appState.themeResetMenuOpen = false;
      render();
      return true;
    }
    appState.mobileSubView = null;
    render();
    return true;
  }
  if (appState.contactInfoId) {
    appState.contactInfoId = null;
    renderOverlaysOnly();
    return true;
  }
  if (appState.chatContextMenu) {
    closeChatContextMenu();
    return true;
  }
  if (appState.editSidebarOpen) {
    appState.editSidebarOpen = false;
    renderOverlaysOnly();
    return true;
  }
  if (appState.sidebarFooterMenuOpen) {
    appState.sidebarFooterMenuOpen = false;
    render();
    return true;
  }
  if (appState.desktopMenuOpen) {
    appState.desktopMenuOpen = false;
    render();
    return true;
  }
  if (appState.settingsPopupOpen) {
    if (appState.editingProfile) {
      appState.editingProfile = false;
    } else if (appState.sharingProfile) {
      appState.sharingProfile = false;
    } else if (appState.settingsCat === "linked" && appState.linkedDeviceDetailId) {
      appState.linkedDeviceDetailId = null;
    } else if (appState.settingsCat) {
      appState.settingsCat = null;
    } else {
      appState.settingsPopupOpen = false;
      appState.settingsSearch = "";
    }
    render();
    return true;
  }
  if (appState.gallerySheetOpen) {
    appState.gallerySheetOpen = false;
    appState.gallerySelectedIds = [];
    renderOverlaysOnly();
    return true;
  }
  if (appState.stickersOpen) {
    appState.stickersOpen = false;
    renderOverlaysOnly();
    return true;
  }
  if (appState.drawingOpen) {
    appState.drawingOpen = false;
    drawBackupDataUrl = "";
    renderOverlaysOnly();
    return true;
  }
  if (appState.audioMode !== "idle") {
    discardInlineAudioPreview();
    return true;
  }
  if (appState.attachOpen || appState.replyTo || appState.editingMsgId || appState.activeMsgId) {
    appState.attachOpen = false;
    appState.docSubmenu = false;
    appState.replyTo = null;
    appState.editingMsgId = null;
    appState.activeMsgId = null;
    updateChatExtrasDom();
    renderOverlaysOnly();
    return true;
  }
  if (appState.screen === "settings") {
    if (appState.editingProfile) {
      appState.editingProfile = false;
      render();
      return true;
    }
    if (appState.sharingProfile) {
      appState.sharingProfile = false;
      render();
      return true;
    }
    if (appState.settingsCat === "linked" && appState.linkedDeviceDetailId) {
      appState.linkedDeviceDetailId = null;
      render();
      return true;
    }
    if (appState.settingsCat) {
      appState.settingsCat = null;
      render();
      return true;
    }
    if (appState.profileTab === "settings") {
      appState.profileTab = "overview";
      render();
      return true;
    }
    appState.screen = "home";
    appState.railTab = "home";
    render();
    return true;
  }
  if (appState.screen === "us") {
    if (appState.usSettingsOpen) {
      appState.usSettingsOpen = false;
      renderOverlaysOnly();
      return true;
    }
    if (gamesCtrl.uiState.open) {
      if (gamesCtrl.uiState.view === "play" || gamesCtrl.uiState.view === "lobby" || gamesCtrl.uiState.view === "history") {
        gamesCtrl.uiState.view = "home";
        render();
        return true;
      }
      gamesCtrl.uiState.open = false;
      render();
      return true;
    }
    if (appState.usShowForm) {
      appState.usShowForm = "";
      render();
      return true;
    }
    appState.usUnlocked = false;
    clearChatLockIdleTimer();
    appState.screen = "home";
    appState.railTab = "home";
    render();
    return true;
  }
  if (appState.screen === "chat" || appState.screen === "invite" || appState.screen === "calls") {
    if (appState.screen === "chat") appState.lockedChatUnlockedIds = {};
    appState.screen = "home";
    appState.railTab = "home";
    render();
    return true;
  }
  if (appState.railTab !== "home" || appState.chatFilter !== "all") {
    appState.railTab = "home";
    appState.chatFilter = "all";
    render();
    return true;
  }
  return false;
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    navigateBack();
  } else if (appState.mediaLightbox && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
    e.preventDefault();
    stepLightboxCarousel(e.key === "ArrowLeft" ? -1 : 1);
  }
});

let msgSelectionChangedAt = 0;

document.addEventListener("selectionchange", () => {
  if (appState.selectingMsgTextId) {
    msgSelectionChangedAt = Date.now();
  }
});

function clearSelectingMsgText() {
  appState.selectingMsgTextId = null;
  document.querySelectorAll("#chat-stream .bubble.is-text-selecting").forEach((el) => {
    el.classList.remove("is-text-selecting");
  });
  try {
    const sel = window.getSelection?.();
    if (sel && sel.rangeCount > 0) sel.removeAllRanges();
  } catch {}
}

function enableInPlaceMessageSelection(msgId) {
  clearSelectingMsgText();
  if (!msgId) return;
  appState.selectingMsgTextId = msgId;
  setTimeout(() => {
    if (appState.selectingMsgTextId !== msgId) return;
    const bubble = document.querySelector(`#chat-stream .bubble[data-msg-id="${CSS.escape(msgId)}"]`);
    if (!bubble) return;
    bubble.classList.add("is-text-selecting");
    const targetEl =
      bubble.querySelector(".bubble-text-body") ||
      bubble.querySelector(".voice-transcript-text") ||
      bubble;
    try {
      const sel = window.getSelection?.();
      if (sel && targetEl) {
        sel.removeAllRanges();
        const range = document.createRange();
        range.selectNodeContents(targetEl);
        sel.addRange(range);
        msgSelectionChangedAt = Date.now();
      }
    } catch {}
    showToast("Drag handles to select & tap Copy");
  }, 90);
}

function triggerReplyToMessageId(msgId) {
  const m = getMsgs().find((x) => x.id === msgId);
  const c = getContact();
  if (!m || !c || m.deleted || m.system) return;
  appState.replyTo = { id: m.id, sender: m.me ? "You" : c.name, preview: msgPreview(m) };
  appState.editingMsgId = null;
  appState.activeMsgId = null;
  appState.msgActionModalId = null;
  appState.msgActionMoreOpen = false;
  if (!updateChatExtrasDom()) render();
  else renderOverlaysOnly();
  document.getElementById("msg-in")?.focus();
}

async function emitChatSettingChange(c, setting, data = {}) {
  if (!c || !appState.vault) return;
  let sysText = "";
  if (setting === "theme") {
    sysText = data.chatTheme
      ? `You changed the chat theme to ${data.label || "Custom"}`
      : "You reset the chat theme to default";
  } else if (setting === "disappearing") {
    const val = data.disappearing || "Off";
    sysText = val === "Off" ? "You turned off disappearing messages." : `You turned on disappearing messages (${val}).`;
  }
  const sysMsg = {
    id: `m_${randomToken(8)}`,
    system: true,
    systemKind: setting,
    text: sysText,
    time: nowTime(),
    ts: Date.now()
  };
  getMsgs(c.id).push(sysMsg);
  await persistVault();
  broadcastSyncOp({ op: "msg-upsert", contactId: c.id, contactSnapshot: stripContactForSync(c), msg: sysMsg });
  broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
  if (setting === "theme") {
    broadcastSyncOp({
      op: "contact-theme",
      contactId: c.id,
      channelHash: c.channelHash,
      chatTheme: data.chatTheme ? { ...data.chatTheme } : null
    });
  }
  const evPayload = {
    kind: "chat-setting-sync",
    setting,
    ...data,
    msgId: sysMsg.id,
    senderDeviceId: appState.vault.deviceId,
    senderFingerprint: appState.vault.keys.fingerprint
  };
  try {
    await net.sendEncrypted(c, evPayload);
  } catch {
    await queuePendingOp(c.id, evPayload);
  }
}

let replyJumpHighlightTimer = null;
let replyJumpStartTimer = null;
let jumpScrollLockUntil = 0;

function clearLightboxVisualEffects() {
  const appEl = document.getElementById("app");
  if (appEl) {
    appEl.style.transition = "";
    appEl.style.filter = "";
  }
}

function highlightRepliedRow1s(row, durationMs = 2000) {
  if (!row) return;
  clearTimeout(replyJumpHighlightTimer);
  document.querySelectorAll("#chat-stream .bubble-row.msg-jump-highlight").forEach((el) => {
    el.classList.remove("msg-jump-highlight");
    el.style.animationDuration = "";
  });
  void row.offsetWidth;
  row.style.animationDuration = `${durationMs}ms`;
  row.classList.add("msg-jump-highlight");
  replyJumpHighlightTimer = setTimeout(() => {
    row.classList.remove("msg-jump-highlight");
    row.style.animationDuration = "";
    replyJumpHighlightTimer = null;
  }, durationMs + 50);
}

function shouldCloseSheetOnAct(target, btn, cardSelector) {
  return !target.closest(cardSelector) || Boolean(btn?.closest(cardSelector));
}

function jumpToRepliedMessage(targetId, { durationMs = 2000 } = {}) {
  if (!targetId) return;
  if (appState.starredFilterContactId) {
    const existsInFull = getMsgs().some((x) => x.id === targetId);
    if (existsInFull) {
      appState.starredFilterContactId = null;
      appState.pendingScrollToMsgId = targetId;
      render();
      return;
    }
  }
  const cs = document.getElementById("chat-stream");
  const row = document.querySelector(`#chat-stream .bubble-row[data-row-id="${CSS.escape(targetId)}"]`);
  if (!row || !cs) {
    showToast("Original message not found");
    return;
  }
  clearTimeout(replyJumpStartTimer);
  jumpScrollLockUntil = Date.now() + Math.max(2400, durationMs + 700);
  const csRect = cs.getBoundingClientRect();
  const rowRect = row.getBoundingClientRect();
  const bottomPad = parseFloat(cs.style.paddingBottom || "76") || 76;
  const visibleHeight = Math.max(120, cs.clientHeight - bottomPad - 56);
  const desiredTopInStream = 56 + Math.max(8, (visibleHeight - rowRect.height) / 2);
  const inView = rowRect.top >= csRect.top + 60 && rowRect.bottom <= csRect.bottom - bottomPad + 12;
  triggerHaptic("light");
  if (inView) {
    highlightRepliedRow1s(row, durationMs);
    updateChatScrollFabs();
    return;
  }
  const deltaY = rowRect.top - (csRect.top + desiredTopInStream);
  const maxTop = Math.max(0, cs.scrollHeight - cs.clientHeight);
  const targetTop = Math.max(0, Math.min(maxTop, cs.scrollTop + deltaY));
  cs.scrollTo({ top: targetTop, behavior: "smooth" });
  const dist = Math.abs(deltaY);
  const waitMs = Math.min(420, Math.max(180, Math.round(dist * 0.24)));
  replyJumpStartTimer = setTimeout(() => {
    const freshCs = document.getElementById("chat-stream");
    const freshRow = document.querySelector(`#chat-stream .bubble-row[data-row-id="${CSS.escape(targetId)}"]`);
    if (freshCs && freshRow) {
      const fCsRect = freshCs.getBoundingClientRect();
      const fRowRect = freshRow.getBoundingClientRect();
      const bPad = parseFloat(freshCs.style.paddingBottom || "76") || 76;
      if (fRowRect.top < fCsRect.top + 48 || fRowRect.bottom > fCsRect.bottom - bPad + 18) {
        const adj = fRowRect.top - (fCsRect.top + Math.max(56, (freshCs.clientHeight - bPad - fRowRect.height) / 2));
        const mTop = Math.max(0, freshCs.scrollHeight - freshCs.clientHeight);
        freshCs.scrollTo({ top: Math.max(0, Math.min(mTop, freshCs.scrollTop + adj)), behavior: "smooth" });
      }
      highlightRepliedRow1s(freshRow, durationMs);
      updateChatScrollFabs();
    } else {
      highlightRepliedRow1s(row, durationMs);
    }
  }, waitMs);
}

function goToChatMessage(targetId, contactId) {
  const cid = contactId || appState.selectedContactId;
  clearLightboxVisualEffects();
  appState.mediaLightbox = null;
  appState.mediaTileMenu = null;
  appState.chatHeaderMenuOpen = false;
  const targetContactChanged = Boolean(cid && appState.selectedContactId !== cid);
  const needsMainRender =
    appState.screen !== "chat" ||
    Boolean(appState.mobileSubView) ||
    targetContactChanged ||
    !document.getElementById("chat-stream");
  appState.mobileSubView = null;
  appState.contactInfoId = null;
  appState.desktopInfoView = null;
  if (cid) appState.selectedContactId = cid;
  appState.screen = "chat";
  if (targetId && appState.starredFilterContactId) {
    const existsInFull = getMsgs(cid).some((x) => x.id === targetId);
    if (existsInFull) appState.starredFilterContactId = null;
  }
  if (!needsMainRender) {
    renderOverlaysOnly();
    if (targetId) jumpToRepliedMessage(targetId, { durationMs: 2000 });
    return;
  }
  appState.pendingScrollToMsgId = targetId || null;
  render();
}

document.addEventListener("click", async (e) => {
  resetIdleTimer();
  bumpChatLockActivity();
  if (appState.msgSelectMode && !e.target.closest("[data-act], .m-select-bar")) {
    const row = e.target.closest(".bubble-row[data-row-id]");
    if (row) {
      const mid = row.dataset.rowId;
      if (appState.selectedMsgIds.includes(mid)) {
        appState.selectedMsgIds = appState.selectedMsgIds.filter((x) => x !== mid);
      } else {
        appState.selectedMsgIds.push(mid);
      }
      updateMsgSelectDom();
      return;
    }
  }
  const btn = e.target.closest("[data-act]");
  if (!btn) {
    if (appState.chatContextMenu && !e.target.closest(".chat-ctx-menu")) {
      closeChatContextMenu();
    }
    if (appState.chatsMoreMenuOpen && !e.target.closest(".m-top-dots-menu")) {
      appState.chatsMoreMenuOpen = false;
      render();
    }
    if (appState.callsMoreMenuOpen && !e.target.closest(".m-top-dots-menu")) {
      appState.callsMoreMenuOpen = false;
      render();
    }
    if (openSwipeRowEl && !e.target.closest(".m-chat-swipe-left, .m-chat-swipe-right, .m-call-swipe-right")) {
      closeOpenSwipeRow();
    }
    if (appState.sidebarFooterMenuOpen && !e.target.closest(".sidebar-footer-popover")) {
      appState.sidebarFooterMenuOpen = false;
      render();
    }
    if (appState.desktopMenuOpen && !e.target.closest(".desktop-popover")) {
      appState.desktopMenuOpen = false;
      render();
    }
    return;
  }
  const act = btn.dataset.act;

  if (act !== "toggle-desktop-menu" && appState.desktopMenuOpen) {
    appState.desktopMenuOpen = false;
  }
  if (act !== "toggle-chats-menu" && appState.chatsMoreMenuOpen) {
    appState.chatsMoreMenuOpen = false;
  }
  if (act !== "toggle-calls-menu" && appState.callsMoreMenuOpen) {
    appState.callsMoreMenuOpen = false;
  }
  if (act !== "toggle-sidebar-footer-menu" && appState.sidebarFooterMenuOpen) {
    appState.sidebarFooterMenuOpen = false;
  }

  if (act === "toggle-more") {
    appState.sidebarMoreOpen = !appState.sidebarMoreOpen;
    render();
    return;
  } else if (act === "toggle-desktop-menu") {
    appState.desktopMenuOpen = !appState.desktopMenuOpen;
    render();
    return;
  } else if (act === "toggle-sidebar-footer-menu") {
    appState.sidebarFooterMenuOpen = !appState.sidebarFooterMenuOpen;
    render();
    return;
  } else if (act === "open-edit-sidebar") {
    appState.editSidebarOpen = true;
    renderOverlaysOnly();
    return;
  } else if (act === "close-edit-sidebar") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".settings-modal-card")) return;
    appState.editSidebarOpen = false;
    renderOverlaysOnly();
    return;
  } else if (act === "toggle-sidebar-item") {
    const k = btn.dataset.key;
    if (k && appState.vault) {
      if (!appState.vault.prefs.sidebarHidden) appState.vault.prefs.sidebarHidden = {};
      appState.vault.prefs.sidebarHidden[k] = !appState.vault.prefs.sidebarHidden[k];
      await persistVault();
      render();
    }
    return;
  } else if (act === "toggle-minimize-sidebar") {
    if (appState.vault) {
      appState.vault.prefs.sidebarCollapsed = !appState.vault.prefs.sidebarCollapsed;
      await persistVault();
      render();
    }
    return;
  } else if (act === "open-settings-popup") {
    appState.settingsPopupOpen = true;
    appState.settingsCat = null;
    appState.linkedDeviceDetailId = null;
    appState.settingsSearch = "";
    appState.editingProfile = false;
    appState.sharingProfile = false;
    render();
    return;
  } else if (act === "close-settings-popup") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".settings-modal-card")) return;
    appState.settingsPopupOpen = false;
    appState.settingsCat = null;
    appState.linkedDeviceDetailId = null;
    appState.editingProfile = false;
    appState.sharingProfile = false;
    render();
    return;
  } else if (act === "open-linked-devices") {
    appState.settingsPopupOpen = true;
    appState.settingsCat = "linked";
    appState.linkedDeviceDetailId = null;
    appState.editingProfile = false;
    appState.sharingProfile = false;
    render();
    return;
  } else if (act === "open-linked-device-detail") {
    appState.linkedDeviceDetailId = btn.dataset.id || null;
    render();
    return;
  } else if (act === "toggle-ld-learn-more") {
    appState.linkedLearnMoreOpen = !appState.linkedLearnMoreOpen;
    render();
    return;
  } else if (act === "open-link-device-qr") {
    appState.qrScannerForLink = true;
    appState.qrLinkCodeInputOpen = false;
    await openQrScanner();
    return;
  } else if (act === "toggle-qr-paste-code") {
    appState.qrLinkCodeInputOpen = !appState.qrLinkCodeInputOpen;
    renderOverlaysOnly();
    return;
  } else if (act === "sync-now" || act === "sync-device-now") {
    if (appState.vault) {
      await net.connectDeviceSync(appState.vault);
      net.sendSyncEvent(
        {
          kind: "sync-hello",
          deviceId: appState.vault.deviceId,
          deviceName: appState.vault.deviceName || getFriendlyDeviceLabel(),
          platform: appState.vault.devicePlatform || getPlatformChannel()
        },
        { queue: false }
      ).catch(() => {});
      for (const peer of appState.syncOnlinePeers || []) {
        await sendSyncSnapshotToPeer(peer);
      }
      showToast("Syncing encrypted chats with linked devices...");
    }
    return;
  } else if (act === "unlink-device") {
    const targetId = btn.dataset.id;
    if (targetId && appState.vault && confirm("Log out and unlink this device from your Hussh account?")) {
      await net.sendSyncEvent(
        { kind: "sync-op", op: "unlink-self", targetDeviceId: targetId },
        { toPeerId: `sync_${targetId}`, queue: true }
      ).catch(() => {});
      appState.vault.linkedDevices = (appState.vault.linkedDevices || []).filter((d) => d.id !== targetId);
      if (appState.linkedDeviceDetailId === targetId) appState.linkedDeviceDetailId = null;
      await persistVault();
      broadcastSyncOp({ op: "devices-update", linkedDevices: appState.vault.linkedDevices });
      render();
      showToast("Device logged out");
    }
    return;
  } else if (act === "copy-link-code") {
    const code = btn.dataset.code || "";
    try {
      await navigator.clipboard.writeText(code);
      showToast("Linking code copied");
    } catch {
      showToast("Copy code shown on screen");
    }
    return;
  } else if (act === "cancel-link-setup") {
    net.disconnectAll();
    appState.linkSetup = null;
    appState.authMode = appState.profiles.length > 0 ? "unlock" : "welcome";
    render();
    return;
  } else if (act === "set-chat-filter") {
    if (btn.dataset.closeSettings) {
      appState.settingsPopupOpen = false;
    }
    appState.usUnlocked = false;
    appState.usSettingsOpen = false;
    appState.usShowForm = "";
    const f = btn.dataset.filter || "all";
    if (f === "starred") {
      appState.railTab = "starred";
      appState.chatFilter = "starred";
    } else {
      appState.railTab = "home";
      appState.chatFilter = f;
    }
    if (appState.screen === "invite" || appState.screen === "settings" || appState.screen === "calls" || appState.screen === "us") {
      appState.screen = "home";
    }
    render();
    return;
  } else if (act === "lock-vault-now") {
    lockVaultNow(true);
    return;
  } else if (act === "open-chat-ctx") {
    e.stopPropagation();
    const rect = btn.getBoundingClientRect();
    openChatContextMenu(btn.dataset.id, rect.left - 180, rect.bottom + 6);
    return;
  } else if (act === "close-chat-ctx") {
    closeChatContextMenu();
    return;
  } else if (act === "ctx-close-chat") {
    closeChatContextMenu();
    if (appState.selectedContactId === btn.dataset.id && appState.screen === "chat") {
      appState.screen = "home";
      appState.selectedContactId = null;
      render();
    }
    return;
  } else if (act === "ctx-toggle-unread") {
    const cid = btn.dataset.id;
    closeChatContextMenu();
    if (cid) {
      const c = getContact(cid);
      const cur = appState.unreadByContact[cid] || 0;
      const nextUnread = cur > 0 ? 0 : 1;
      appState.unreadByContact[cid] = nextUnread;
      syncAppBadge();
      if (c) {
        broadcastSyncOp({ op: "chat-unread-set", contactId: c.id, channelHash: c.channelHash, unread: nextUnread });
      }
      render();
    }
    return;
  } else if (act === "ctx-toggle-archive") {
    const c = getContact(btn.dataset.id);
    closeChatContextMenu();
    if (c) {
      c.archived = !c.archived;
      await persistVault();
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
      if (c.archived && appState.selectedContactId === c.id && appState.chatFilter === "all") {
        appState.screen = "home";
      }
      render();
      showToast(c.archived ? "Chat archived" : "Chat unarchived");
    }
    return;
  } else if (act === "ctx-toggle-pin") {
    const c = getContact(btn.dataset.id);
    closeChatContextMenu();
    if (c) {
      c.pinned = !c.pinned;
      await persistVault();
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
      render();
      showToast(c.pinned ? "Chat pinned" : "Chat unpinned");
    }
    return;
  } else if (act === "ctx-toggle-mute") {
    const c = getContact(btn.dataset.id);
    closeChatContextMenu();
    appState.chatRowMoreSheetId = null;
    if (c) {
      c.muted = !c.muted;
      await persistVault();
      syncNativeBgWatchers().catch(() => {});
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
      render();
      showToast(c.muted ? `${c.name} muted` : `${c.name} unmuted`);
    }
    return;
  } else if (act === "ctx-toggle-block") {
    const c = getContact(btn.dataset.id);
    closeChatContextMenu();
    appState.chatRowMoreSheetId = null;
    appState.callRowMoreSheetLogId = null;
    appState.callRowActionLogId = null;
    if (c) {
      c.blocked = !c.blocked;
      await persistVault();
      syncNativeBgWatchers().catch(() => {});
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
      render();
      showToast(c.blocked ? `Blocked ${c.name}` : `Unblocked ${c.name}`);
    }
    return;
  } else if (act === "ctx-contact-info") {
    const cid = btn.dataset.id || null;
    closeChatContextMenu();
    appState.chatRowMoreSheetId = null;
    if (window.innerWidth < 768 && cid) {
      resetChatSubState();
      appState.selectedContactId = cid;
      appState.screen = "chat";
      appState.mobileSubView = "contact-info";
      render();
    } else {
      appState.contactInfoId = cid;
      appState.desktopInfoView = null;
      renderOverlaysOnly();
    }
    return;
  } else if (act === "open-desktop-contact-info") {
    const cid = btn.dataset.id || appState.selectedContactId;
    if (cid) {
      appState.contactInfoId = cid;
      appState.desktopInfoView = null;
      renderOverlaysOnly();
    }
    return;
  } else if (act === "close-contact-info") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".desktop-contact-info-card, .modal-card")) return;
    dismissSheetAnimated(".desktop-contact-info-card, .modal-card", () => {
      appState.contactInfoId = null;
      appState.desktopInfoView = null;
      appState.themeResetMenuOpen = false;
      appState.bubblePickerOpen = false;
    });
    return;
  } else if (act === "ctx-export-chat") {
    const c = getContact(btn.dataset.id);
    closeChatContextMenu();
    if (c) {
      const lines = getMsgs(c.id).map((m) => `[${m.time || ""}] ${m.me ? "You" : c.name}: ${msgPreview(m)}`);
      const blob = new Blob([lines.join("\n") || "No messages yet."], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `veil-chat-${c.name.replace(/[^a-z0-9_-]/gi, "_")}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Exported chat transcript");
    }
    return;
  } else if (act === "ctx-clear-chat") {
    const c = getContact(btn.dataset.id);
    closeChatContextMenu();
    appState.chatRowMoreSheetId = null;
    if (c && confirm(`Clear all messages with ${c.name} on this device?`)) {
      appState.vault.chatsByPeer[c.id] = [];
      appState.unreadByContact[c.id] = 0;
      await persistVault();
      broadcastSyncOp({ op: "contact-clear", contactId: c.id, channelHash: c.channelHash });
      render();
      showToast("Chat cleared");
    }
    return;
  } else if (act === "ctx-delete-chat") {
    const c = getContact(btn.dataset.id);
    closeChatContextMenu();
    appState.chatRowMoreSheetId = null;
    if (c && confirm(`Delete chat and remove ${c.name} from this device?`)) {
      net.disconnectContact(c);
      appState.vault.contacts = appState.vault.contacts.filter((x) => x.id !== c.id);
      delete appState.vault.chatsByPeer[c.id];
      delete appState.unreadByContact[c.id];
      if (appState.selectedContactId === c.id) {
        appState.selectedContactId = null;
        appState.screen = "home";
      }
      await persistVault();
      syncNativeBgWatchers().catch(() => {});
      broadcastSyncOp({ op: "contact-delete", contactId: c.id, channelHash: c.channelHash });
      render();
      showToast("Chat deleted");
    }
    return;
  } else if (act === "check-ota-now") {
    await maybeCheckAndApplyOta(true);
    return;
  } else if (act === "dismiss-whats-new") {
    appState.otaModal = null;
    renderOverlaysOnly();
    return;
  } else if (act === "dismiss-ota-modal") {
    if (appState.otaModal && appState.otaModal.stage === "whats-new") {
      appState.otaModal = null;
      renderOverlaysOnly();
    }
    return;
  } else if (act === "start-ota-update") {
    performInteractiveOtaUpdate().catch(() => {});
    return;
  } else if (act === "lock-retry-bio") {
    const ls = appState.lockScreen;
    if (ls?.target === "us") {
      appState.lockScreen = null;
      await runDirectBiometricForUs(ls.mode || "open");
      return;
    }
    const c = ls?.contactId ? getContact(ls.contactId) : null;
    if (c) {
      appState.lockScreen = null;
      await runDirectBiometricForChat(c, ls.mode || "open");
    }
    return;
  } else if (act === "lock-overlay-cancel") {
    const wasUs = appState.lockScreen?.target === "us";
    appState.lockScreen = null;
    if (wasUs) render();
    else renderOverlaysOnly();
    return;
  } else if (act === "lock-toggle-fullkb") {
    if (appState.lockScreen) {
      appState.lockScreen.fullKeyboard = !appState.lockScreen.fullKeyboard;
      appState.lockScreen.digits = "";
      renderOverlaysOnly();
    }
    return;
  } else if (act === "lock-key-digit") {
    const ls = appState.lockScreen;
    const d = btn.dataset.digit;
    if (!ls || d === undefined) return;
    const targetLen = ls.dotCount || 6;
    if ((ls.digits || "").length < Math.max(targetLen, 12)) {
      ls.digits = (ls.digits || "") + String(d);
    }
    const dotsWrap = document.getElementById("m-pin-dots");
    if (dotsWrap) {
      while (dotsWrap.children.length < Math.min(12, ls.digits.length)) {
        const sp = document.createElement("span");
        sp.className = "m-pin-dot";
        dotsWrap.appendChild(sp);
      }
      dotsWrap.querySelectorAll(".m-pin-dot").forEach((el, idx) => el.classList.toggle("filled", idx < ls.digits.length));
      const delBtn = document.querySelector('[data-act="lock-key-backspace"]');
      if (delBtn) delBtn.textContent = ls.digits.length > 0 ? "⌫" : "";
    } else {
      renderOverlaysOnly();
    }
    const curDigits = ls.digits;
    if (ls.dotCountKnown && curDigits.length === targetLen) {
      setTimeout(() => {
        if (appState.lockScreen === ls && ls.digits === curDigits) {
          verifyLockScreenPasscode(curDigits, { silent: false });
        }
      }, 90);
    } else if (!ls.dotCountKnown && curDigits.length >= 4 && curDigits.length < targetLen) {
      setTimeout(() => {
        if (appState.lockScreen === ls && ls.digits === curDigits) {
          verifyLockScreenPasscode(curDigits, { silent: true });
        }
      }, 70);
    } else if (!ls.dotCountKnown && curDigits.length >= targetLen) {
      setTimeout(() => {
        if (appState.lockScreen === ls && ls.digits === curDigits) {
          verifyLockScreenPasscode(curDigits, { silent: false });
        }
      }, 90);
    }
    return;
  } else if (act === "lock-key-backspace") {
    const ls = appState.lockScreen;
    if (!ls) return;
    ls.digits = (ls.digits || "").slice(0, -1);
    const dotsWrap = document.getElementById("m-pin-dots");
    if (dotsWrap) {
      dotsWrap.querySelectorAll(".m-pin-dot").forEach((el, idx) => el.classList.toggle("filled", idx < ls.digits.length));
      const delBtn = document.querySelector('[data-act="lock-key-backspace"]');
      if (delBtn) delBtn.textContent = ls.digits.length > 0 ? "⌫" : "";
    } else {
      renderOverlaysOnly();
    }
    return;
  } else if (act === "open-account-switcher") {
    appState.settingsPopupOpen = false;
    appState.accountSwitcherOpen = true;
    renderOverlaysOnly();
    return;
  } else if (act === "close-passcode-modal") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".settings-modal-card")) return;
    const wasSetUsLock = appState.passcodeModal?.kind === "set-us-lock";
    appState.passcodeModal = null;
    if (wasSetUsLock) render();
    else renderOverlaysOnly();
  } else if (act === "req-notif-perm") {
    appState.nativeNotifPerm = await requestNativeNotificationPermission();
    render();
    if (appState.nativeNotifPerm === "granted") {
      showSystemNotification({
        id: "hussh_perm_test",
        title: "Hussh",
        body: "System notifications are active!",
        contactId: appState.selectedContactId || "",
        isCall: false
      });
    } else if (appState.nativeNotifPerm === "denied") {
      showToast("Enable notifications for Hussh in your phone Settings");
    }
  } else if (act === "add-new-account") {
    if (appState.activeProfileId && appState.vault && appState.vaultKey) {
      appState.sessionVaults[appState.activeProfileId] = {
        id: appState.activeProfileId,
        vaultKey: appState.vaultKey,
        data: appState.vault
      };
      appState.returnProfileId = appState.activeProfileId;
    }
    appState.accountSwitcherOpen = false;
    stopRingtone();
    net.disconnectAll();
    appState.activeProfileId = null;
    appState.vaultKey = null;
    appState.vault = null;
    appState.authMode = "create";
    render();
    return;
  } else if (act === "return-to-session") {
    const retId = appState.returnProfileId;
    appState.returnProfileId = null;
    if (retId && appState.sessionVaults[retId]) {
      await onVaultUnlocked(appState.sessionVaults[retId]);
    } else {
      appState.authMode = "unlock";
      render();
    }
    return;
  } else if (act === "close-account-switcher") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".m-bottom-sheet")) return;
    appState.accountSwitcherOpen = false;
    renderOverlaysOnly();
    return;
  } else if (act === "switch-account") {
    const targetId = btn.dataset.id;
    triggerHaptic("medium");
    await switchToAccount(targetId);
    return;
  } else if (act === "close-notif-banner") {
    e.stopPropagation();
    clearTimeout(appState.bannerTimer);
    appState.bannerNotif = null;
    renderOverlaysOnly();
  } else if (act === "open-notif-banner") {
    const cid = btn.dataset.id;
    clearTimeout(appState.bannerTimer);
    appState.bannerNotif = null;
    const c = cid ? getContact(cid) : null;
    if (c && c.locked && !appState.lockedChatUnlockedIds[c.id]) {
      renderOverlaysOnly();
      openLockOverlayForChat(c, "open");
      return;
    }
    if (cid) {
      appState.selectedContactId = cid;
      appState.unreadByContact[cid] = 0;
      appState.screen = "chat";
      await sendSeenAcksForContact(cid);
      resetChatLockIdleTimer();
    }
    render();
  } else if (act === "select-profile") {
    appState.selectedProfileId = btn.dataset.id;
    appState.skipAutoBioPrompt = false;
    appState.autoBioPromptedProfileId = null;
    render();
  } else if (act === "auth-mode") {
    appState.authMode = btn.dataset.mode;
    if (btn.dataset.mode === "unlock") {
      appState.skipAutoBioPrompt = false;
    }
    render();
  } else if (act === "wipe-all") {
    if (confirm("Erase ALL local profiles, keys, and chats permanently?")) {
      await clearBackgroundWatchers();
      await panicWipeAll();
      appState.profiles = [];
      appState.authMode = "create";
      render();
    }
  } else if (act === "nav") {
    if (btn.dataset.profileNav === "1") {
      if (suppressNextProfileClick) {
        suppressNextProfileClick = false;
        return;
      }
      const now = Date.now();
      if (now - lastProfileNavTapAt < 340 && (appState.profiles || []).length > 1) {
        lastProfileNavTapAt = 0;
        triggerHaptic("medium");
        const curIdx = appState.profiles.findIndex((p) => p.id === appState.activeProfileId);
        const nextProf = appState.profiles[(Math.max(0, curIdx) + 1) % appState.profiles.length];
        if (nextProf) await switchToAccount(nextProf.id);
        return;
      }
      lastProfileNavTapAt = now;
    }
    const s = btn.dataset.screen;
    if (s === "us") {
      if (appState.screen === "us" && appState.usUnlocked) {
        return;
      }
      openUsSectionWithAuth("open");
      return;
    }
    if (appState.usUnlocked || appState.screen === "us") {
      appState.usUnlocked = false;
      appState.usSettingsOpen = false;
      appState.usShowForm = "";
      clearChatLockIdleTimer();
    }
    if (s === "home" && appState.screen === "chat" && window.innerWidth < 768) {
      slideOutMobileChatAndGo(() => {
        appState.lockedChatUnlockedIds = {};
        clearChatLockIdleTimer();
        appState.chatsMoreMenuOpen = false;
        appState.callsMoreMenuOpen = false;
        appState.chatListSelectMode = false;
        appState.selectedChatIds = [];
        appState.callInfoContactId = null;
        appState.callInfoName = "";
        appState.screen = "home";
        appState.railTab = "home";
        appState.activeMsgId = null;
        render();
      });
      return;
    }
    if (s === "home" && appState.screen === "chat") {
      appState.lockedChatUnlockedIds = {};
      clearChatLockIdleTimer();
    }
    appState.chatsMoreMenuOpen = false;
    appState.callsMoreMenuOpen = false;
    appState.chatListSelectMode = false;
    appState.selectedChatIds = [];
    appState.callInfoContactId = null;
    appState.callInfoName = "";
    appState.screen = s;
    if (s === "home" || s === "calls" || s === "settings") appState.railTab = s;
    appState.activeMsgId = null;
    render();
  } else if (act === "us-set-tab") {
    if (!appState.usUnlocked) return;
    appState.usActiveTab = btn.dataset.tab || "notes";
    appState.usShowForm = "";
    resetChatLockIdleTimer();
    render();
  } else if (act === "us-toggle-form") {
    if (!appState.usUnlocked) return;
    const nextForm = btn.dataset.form || "";
    appState.usShowForm = appState.usShowForm === nextForm ? "" : nextForm;
    resetChatLockIdleTimer();
    render();
  } else if (act === "us-open-settings") {
    if (!appState.usUnlocked) return;
    appState.usSettingsOpen = true;
    resetChatLockIdleTimer();
    renderOverlaysOnly();
  } else if (act === "close-us-settings") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".m-bottom-sheet")) return;
    dismissSheetAnimated(".m-bottom-sheet", () => {
      appState.usSettingsOpen = false;
    });
  } else if (act === "us-send-partner-invite") {
    if (!appState.usUnlocked || !appState.vault) return;
    const targetC = getContact(btn.dataset.id);
    if (!targetC) return;
    const us = ensureUsSectionVault();
    const quote = LOVE_QUOTES[Math.floor(Math.random() * LOVE_QUOTES.length)];
    us.sentPartnerInviteContactId = targetC.id;
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    await sendUsPartnerSignal(targetC, {
      action: "partner-invite",
      fromName: appState.vault.profile?.displayName || "Partner",
      fromUsername: appState.vault.profile?.username || "",
      quote
    });
    renderOverlaysOnly();
    showToast(`Love invite sent to ${targetC.name} ❤️`);
  } else if (act === "us-accept-partner-invite") {
    if (!appState.usUnlocked || !appState.vault) return;
    const us = ensureUsSectionVault();
    const inv = us.pendingPartnerInvite;
    if (!inv?.contactId) return;
    const partnerC = getContact(inv.contactId);
    if (!partnerC) {
      us.pendingPartnerInvite = null;
      await persistVault();
      render();
      return;
    }
    us.partnerContactId = partnerC.id;
    us.partnerName = partnerC.name || inv.fromName || us.partnerName;
    if (!us.togetherSince) {
      us.togetherSince = new Date().toISOString().slice(0, 10);
    }
    us.pendingPartnerInvite = null;
    us.hasUnseenActivity = false;
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    const quote = LOVE_QUOTES[Math.floor(Math.random() * LOVE_QUOTES.length)];
    await sendUsPartnerSignal(partnerC, {
      action: "partner-accept",
      name: appState.vault.profile?.displayName || "Partner",
      username: appState.vault.profile?.username || "",
      quote,
      togetherSince: us.togetherSince,
      snapshot: {
        notes: us.notes.slice(0, 60),
        memories: us.memories.slice(0, 24),
        dates: us.dates.slice(0, 40)
      }
    });
    render();
    triggerUsFlyingHearts();
    showToast(`❤️ You and ${partnerC.name} are now connected in Us!`);
  } else if (act === "us-decline-partner-invite") {
    if (!appState.usUnlocked || !appState.vault) return;
    const us = ensureUsSectionVault();
    us.pendingPartnerInvite = null;
    us.hasUnseenActivity = false;
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    render();
  } else if (act === "us-dismiss-accepted-love") {
    if (!appState.usUnlocked || !appState.vault) return;
    const us = ensureUsSectionVault();
    us.acceptedLoveNotice = null;
    us.hasUnseenActivity = false;
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    render();
  } else if (act === "us-lock-now") {
    lockOpenLockedChatsAndReturnHome("Us locked");
  } else if (act === "us-change-pass") {
    if (!appState.usUnlocked) return;
    appState.usSettingsOpen = false;
    openUsSectionWithAuth("change-pass");
  } else if (act === "us-toggle-bio") {
    if (!appState.usUnlocked || !appState.vault) return;
    const us = ensureUsSectionVault();
    us.bioEnabled = us.bioEnabled === false;
    const keyId = `us_lock_${appState.activeProfileId || "default"}`;
    if (!us.bioEnabled) {
      disableNativeBiometric(keyId).catch(() => {});
    }
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    renderOverlaysOnly();
    showToast(us.bioEnabled ? `${chatLockPlatformLabel() || "Biometrics"} enabled for Us` : "Biometrics disabled for Us");
  } else if (act === "us-del-note") {
    if (!appState.usUnlocked || !appState.vault) return;
    const us = ensureUsSectionVault();
    const id = btn.dataset.id;
    us.notes = us.notes.filter((x) => x.id !== id);
    if (id && !us.deletedIds.includes(id)) us.deletedIds.push(id);
    us.deletedIds = us.deletedIds.slice(-250);
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    const partner = getUsPartnerContact();
    if (partner && id) await sendUsPartnerSignal(partner, { action: "item-delete", id });
    render();
    showToast("Note removed");
  } else if (act === "us-del-memory") {
    if (!appState.usUnlocked || !appState.vault) return;
    const us = ensureUsSectionVault();
    const id = btn.dataset.id;
    us.memories = us.memories.filter((x) => x.id !== id);
    if (id && !us.deletedIds.includes(id)) us.deletedIds.push(id);
    us.deletedIds = us.deletedIds.slice(-250);
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    const partner = getUsPartnerContact();
    if (partner && id) await sendUsPartnerSignal(partner, { action: "item-delete", id });
    render();
    showToast("Memory removed");
  } else if (act === "us-del-date") {
    if (!appState.usUnlocked || !appState.vault) return;
    const us = ensureUsSectionVault();
    const id = btn.dataset.id;
    us.dates = us.dates.filter((x) => x.id !== id);
    if (id && !us.deletedIds.includes(id)) us.deletedIds.push(id);
    us.deletedIds = us.deletedIds.slice(-250);
    await persistVault();
    broadcastSyncOp({ op: "us-sync", usSection: sanitizeUsForSync(us) });
    const partner = getUsPartnerContact();
    if (partner && id) await sendUsPartnerSignal(partner, { action: "item-delete", id });
    render();
    showToast("Date removed");
  } else if (act === "us-open-games") {
    if (!appState.usUnlocked) return;
    gamesCtrl.uiState.open = true;
    const actSess = gamesCtrl.serverState.activeSession;
    gamesCtrl.uiState.view = actSess && actSess.status === "active" ? "play" : "home";
    await syncGamesPartnerContext();
    gamesCtrl.connect().catch(() => {});
    resetChatLockIdleTimer();
    render();
  } else if (act === "game-exit-to-us") {
    gamesCtrl.uiState.open = false;
    gamesCtrl.uiState.view = "home";
    render();
  } else if (act === "game-back-home") {
    gamesCtrl.uiState.open = true;
    gamesCtrl.uiState.view = "home";
    render();
  } else if (act === "game-open-history") {
    gamesCtrl.uiState.open = true;
    gamesCtrl.uiState.view = "history";
    render();
  } else if (act === "game-set-cat") {
    gamesCtrl.uiState.category = btn.dataset.cat || "romantic";
    render();
  } else if (act === "game-pick-partner") {
    const c = getContact(btn.dataset.id);
    if (c) {
      await syncGamesPartnerContext(c);
      gamesCtrl.connect().catch(() => {});
      render();
    }
  } else if (act === "game-toggle-fav") {
    const gid = btn.dataset.id;
    if (gid) gamesCtrl.toggleFavourite(gid);
  } else if (act === "game-open-lobby") {
    const gid = btn.dataset.id;
    if (!gid) return;
    gamesCtrl.uiState.selectedGameId = gid;
    gamesCtrl.uiState.pack = "Default";
    gamesCtrl.uiState.customRaw = "";
    gamesCtrl.uiState.view = "lobby";
    await syncGamesPartnerContext();
    gamesCtrl.connect().catch(() => {});
    render();
  } else if (act === "game-set-intensity") {
    gamesCtrl.uiState.intensity = btn.dataset.val || "cute";
    render();
  } else if (act === "game-set-pack") {
    gamesCtrl.uiState.pack = btn.dataset.val || "Default";
    render();
  } else if (act === "game-set-diff") {
    gamesCtrl.uiState.difficulty = btn.dataset.val || "mixed";
    render();
  } else if (act === "game-set-bestof") {
    gamesCtrl.uiState.bestOf = Number(btn.dataset.val || 3);
    render();
  } else if (act === "game-start-invite") {
    triggerHaptic("medium");
    gamesCtrl.startInviteForSelectedGame();
    render();
  } else if (act === "game-cancel-invite") {
    gamesCtrl.cancelActiveInvite();
    render();
  } else if (act === "game-accept-invite") {
    triggerHaptic("medium");
    if (!appState.usUnlocked) {
      appState.pendingAcceptGameInvite = true;
      openUsSectionWithAuth("open");
      return;
    }
    appState.screen = "us";
    gamesCtrl.acceptPendingInvite();
    resetChatLockIdleTimer();
    render();
  } else if (act === "game-decline-invite") {
    gamesCtrl.declinePendingInvite();
    render();
  } else if (act === "game-resume-active") {
    const actSess = gamesCtrl.serverState.activeSession;
    if (actSess) {
      gamesCtrl.uiState.open = true;
      gamesCtrl.uiState.selectedGameId = actSess.gameType;
      gamesCtrl.uiState.view = actSess.status === "active" ? "play" : "lobby";
      render();
    }
  } else if (act === "game-end-active") {
    gamesCtrl.sendGameAction("end-session");
  } else if (act === "game-rematch") {
    gamesCtrl.requestRematch();
  } else if (act === "game-act") {
    const t = btn.dataset.type;
    let payload = {};
    if (btn.dataset.payload) {
      try {
        payload = JSON.parse(btn.dataset.payload);
      } catch {}
    }
    resetChatLockIdleTimer();
    gamesCtrl.sendGameAction(t, payload);
  } else if (act === "game-km-fill") {
    const target = btn.dataset.target === "guess" ? "km-guess-in" : "km-self-in";
    const inp = document.getElementById(target);
    if (inp) inp.value = btn.dataset.val || "";
  } else if (act === "game-emoji-add") {
    const hidden = document.getElementById("emoji-story-val");
    const prev = document.getElementById("emoji-story-preview");
    if (hidden && prev) {
      hidden.value = `${hidden.value}${btn.dataset.em || ""}`;
      prev.textContent = hidden.value || "Tap emojis below...";
    }
  } else if (act === "game-emoji-bs") {
    const hidden = document.getElementById("emoji-story-val");
    const prev = document.getElementById("emoji-story-preview");
    if (hidden && prev) {
      const chars = Array.from(hidden.value);
      chars.pop();
      hidden.value = chars.join("");
      prev.textContent = hidden.value || "Tap emojis below...";
    }
  } else if (act === "game-emoji-clr") {
    const hidden = document.getElementById("emoji-story-val");
    const prev = document.getElementById("emoji-story-preview");
    if (hidden && prev) {
      hidden.value = "";
      prev.textContent = "Tap emojis below...";
    }
  } else if (act === "game-cs-consent") {
    const st = gamesCtrl.serverState.activeSession?.state;
    const myId = gamesCtrl.getPlayerContext()?.playerId;
    const cur = Boolean(st?.memorySaveConsent?.[st?.round]?.[myId]);
    gamesCtrl.sendGameAction("consent-memory", { agree: !cur });
  } else if (act === "game-save-round-memory") {
    const st = gamesCtrl.serverState.activeSession?.state;
    const prompt = st?.prompts?.[st.round - 1]?.stem || "";
    const myId = gamesCtrl.getPlayerContext()?.playerId;
    const otherId = myId === gamesCtrl.serverState.activeSession?.hostId ? gamesCtrl.serverState.activeSession?.guestId : gamesCtrl.serverState.activeSession?.hostId;
    const s1 = st?.submissions?.[myId] || "";
    const s2 = st?.submissions?.[otherId] || "";
    await gamesCtrl.bridge.saveApprovedMemory(`${prompt}\nYou: ${s1}\nPartner: ${s2}`);
    showToast("Saved mutually approved memory to Us Notes ❤️");
  } else if (act === "game-save-summary-us") {
    const hist = gamesCtrl.serverState.activeSession?.state?.history || [];
    const lines = hist.filter((h) => !h.skipped).map((h) => `${h.question}\n— ${h.answer}`);
    if (lines.length > 0) {
      await gamesCtrl.bridge.saveApprovedMemory(`Truth Time Summary:\n${lines.join("\n\n")}`);
      showToast("Saved Truth Time summary to Us Notes ❤️");
    }
  } else if (act === "game-desire-consent") {
    const st = gamesCtrl.serverState.activeSession?.state;
    const myId = gamesCtrl.getPlayerContext()?.playerId;
    const cur = Boolean(st?.bucketConsent?.[myId]);
    gamesCtrl.sendGameAction("consent-bucket", { agree: !cur });
  } else if (act === "game-save-desires-bucket") {
    const st = gamesCtrl.serverState.activeSession?.state;
    const items = (st?.mutualMatches || []).map((i) => st.prompts?.[i]).filter(Boolean);
    if (items.length > 0) {
      await gamesCtrl.bridge.saveApprovedMemory(`Shared Secret Desires Bucket List:\n• ${items.join("\n• ")}`);
      showToast("Mutual matches saved to Us Notes ❤️");
    }
  } else if (act === "game-draw-color") {
    if (!gamesCtrl.drawTool) gamesCtrl.drawTool = { color: "#ffffff", width: 5, erase: false };
    gamesCtrl.drawTool.color = btn.dataset.col || "#ffffff";
    gamesCtrl.drawTool.erase = false;
    render();
  } else if (act === "game-draw-size") {
    if (!gamesCtrl.drawTool) gamesCtrl.drawTool = { color: "#ffffff", width: 5, erase: false };
    gamesCtrl.drawTool.width = Number(btn.dataset.size || 5);
    render();
  } else if (act === "game-draw-eraser") {
    if (!gamesCtrl.drawTool) gamesCtrl.drawTool = { color: "#ffffff", width: 5, erase: false };
    gamesCtrl.drawTool.erase = !gamesCtrl.drawTool.erase;
    render();
  } else if (act === "game-cycle-intensity") {
    const st = gamesCtrl.serverState.activeSession?.state;
    const cur = st?.intensity || "cute";
    const order = ["cute", "romantic", "spicy"];
    const next = order[(order.indexOf(cur) + 1) % order.length];
    gamesCtrl.sendGameAction("change-intensity", { intensity: next });
  } else if (act === "toggle-chats-menu") {
    appState.chatsMoreMenuOpen = !appState.chatsMoreMenuOpen;
    render();
  } else if (act === "enter-chat-select") {
    appState.chatsMoreMenuOpen = false;
    appState.chatListSelectMode = true;
    appState.selectedChatIds = [];
    closeOpenSwipeRow(false);
    render();
  } else if (act === "exit-chat-select") {
    appState.chatListSelectMode = false;
    appState.selectedChatIds = [];
    render();
  } else if (act === "toggle-chat-list-select") {
    const cid = btn.dataset.id;
    if (!cid) return;
    if (appState.selectedChatIds.includes(cid)) {
      appState.selectedChatIds = appState.selectedChatIds.filter((x) => x !== cid);
    } else {
      appState.selectedChatIds.push(cid);
    }
    render();
  } else if (act === "chat-select-toggle-all") {
    const visibleIds = (appState.vault?.contacts || []).filter((c) => !c.archived).map((c) => c.id);
    if (visibleIds.length > 0 && appState.selectedChatIds.length === visibleIds.length) {
      appState.selectedChatIds = [];
    } else {
      appState.selectedChatIds = [...visibleIds];
    }
    render();
  } else if (act === "mark-all-chats-read") {
    appState.chatsMoreMenuOpen = false;
    appState.desktopMenuOpen = false;
    if (appState.vault) {
      const contactRefs = [];
      for (const c of appState.vault.contacts || []) {
        if (!c.locked || appState.lockedChatUnlockedIds[c.id]) {
          appState.unreadByContact[c.id] = 0;
          contactRefs.push({ id: c.id, channelHash: c.channelHash });
        }
      }
      syncAppBadge();
      if (contactRefs.length > 0) {
        broadcastSyncOp({ op: "chats-mark-all-read", contactRefs });
      }
      render();
      showToast("All unlocked chats marked as read");
    }
  } else if (act === "chat-select-mark-read") {
    const ids = [...appState.selectedChatIds];
    const contactRefs = [];
    for (const cid of ids) {
      const c = getContact(cid);
      if (c && (!c.locked || appState.lockedChatUnlockedIds[cid])) {
        appState.unreadByContact[cid] = 0;
        contactRefs.push({ id: c.id, channelHash: c.channelHash });
      }
    }
    appState.chatListSelectMode = false;
    appState.selectedChatIds = [];
    syncAppBadge();
    if (contactRefs.length > 0) {
      broadcastSyncOp({ op: "chats-mark-all-read", contactRefs });
    }
    render();
    showToast("Marked selected chats as read");
  } else if (act === "chat-select-delete") {
    const ids = [...appState.selectedChatIds];
    if (ids.length === 0) return;
    if (!confirm(`Delete ${ids.length} selected ${ids.length === 1 ? "chat" : "chats"} and remove from this device?`)) return;
    for (const cid of ids) {
      const c = getContact(cid);
      if (c) {
        net.disconnectContact(c);
        appState.vault.contacts = appState.vault.contacts.filter((x) => x.id !== cid);
        delete appState.vault.chatsByPeer[cid];
        delete appState.unreadByContact[cid];
        delete appState.onlineByContact[cid];
        delete appState.typingByContact[cid];
        if (appState.selectedContactId === cid) appState.selectedContactId = null;
        broadcastSyncOp({ op: "contact-delete", contactId: cid, channelHash: c.channelHash });
      }
    }
    appState.chatListSelectMode = false;
    appState.selectedChatIds = [];
    await persistVault();
    syncNativeBgWatchers().catch(() => {});
    render();
    showToast(`Deleted ${ids.length} ${ids.length === 1 ? "chat" : "chats"}`);
  } else if (act === "swipe-toggle-unread") {
    const cid = btn.dataset.id;
    closeOpenSwipeRow(true);
    if (cid) {
      const c = getContact(cid);
      const cur = appState.unreadByContact[cid] || 0;
      const nextUnread = cur > 0 ? 0 : 1;
      appState.unreadByContact[cid] = nextUnread;
      syncAppBadge();
      if (c) broadcastSyncOp({ op: "chat-unread-set", contactId: c.id, channelHash: c.channelHash, unread: nextUnread });
      render();
    }
  } else if (act === "swipe-toggle-pin") {
    const c = getContact(btn.dataset.id);
    closeOpenSwipeRow(true);
    if (c) {
      c.pinned = !c.pinned;
      await persistVault();
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
      render();
      showToast(c.pinned ? "Chat pinned" : "Chat unpinned");
    }
  } else if (act === "swipe-toggle-archive") {
    const c = getContact(btn.dataset.id);
    closeOpenSwipeRow(true);
    if (c) {
      c.archived = !c.archived;
      await persistVault();
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
      render();
      showToast(c.archived ? "Chat archived" : "Chat unarchived");
    }
  } else if (act === "swipe-open-more") {
    const cid = btn.dataset.id;
    closeOpenSwipeRow(true);
    if (cid) {
      appState.chatRowMoreSheetId = cid;
      renderOverlaysOnly();
    }
  } else if (act === "close-chat-row-more") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".m-bottom-sheet")) return;
    dismissSheetAnimated(".m-chat-row-bounce, .m-bottom-sheet", () => {
      appState.chatRowMoreSheetId = null;
    });
  } else if (act === "toggle-calls-menu") {
    appState.callsMoreMenuOpen = !appState.callsMoreMenuOpen;
    render();
  } else if (act === "toggle-calls-fav-filter") {
    appState.callsMoreMenuOpen = false;
    appState.callsFilter = appState.callsFilter === "favorites" ? "all" : "favorites";
    render();
  } else if (act === "clear-all-call-logs") {
    appState.callsMoreMenuOpen = false;
    appState.desktopMenuOpen = false;
    if (appState.vault && confirm("Clear entire call log on all linked devices?")) {
      const ids = getNormalizedCallLogs().map((l) => l.id).filter(Boolean);
      if (!Array.isArray(appState.vault.deletedCallLogIds)) appState.vault.deletedCallLogIds = [];
      appState.vault.deletedCallLogIds = Array.from(new Set([...appState.vault.deletedCallLogIds, ...ids])).slice(-250);
      appState.vault.callLogs = [];
      appState.callInfoContactId = null;
      appState.callInfoName = "";
      await persistVault();
      broadcastSyncOp({ op: "call-logs-clear", ids });
      render();
      showToast("Call log cleared");
    }
  } else if (act === "open-call-contact-picker") {
    appState.callsMoreMenuOpen = false;
    appState.callsPickerKind = btn.dataset.kind || "voice";
    renderOverlaysOnly();
  } else if (act === "close-call-contact-picker") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".m-bottom-sheet")) return;
    appState.callsPickerKind = null;
    renderOverlaysOnly();
  } else if (act === "open-call-info") {
    e.stopPropagation();
    closeOpenSwipeRow(false);
    if (appState.usUnlocked || appState.screen === "us") {
      appState.usUnlocked = false;
      appState.usSettingsOpen = false;
      appState.usShowForm = "";
      appState.screen = "calls";
    }
    appState.callInfoContactId = btn.dataset.contactId || "";
    appState.callInfoName = btn.dataset.name || "Peer";
    appState.mobileAnimPush = "call-info";
    render();
  } else if (act === "close-call-info") {
    appState.callInfoContactId = null;
    appState.callInfoName = "";
    render();
  } else if (act === "open-call-contact-info") {
    const cid = btn.dataset.id;
    const c = getContact(cid);
    if (c) {
      if (window.innerWidth >= 768) {
        appState.contactInfoId = c.id;
        appState.desktopInfoView = null;
        renderOverlaysOnly();
      } else {
        resetChatSubState();
        appState.callInfoContactId = null;
        appState.selectedContactId = c.id;
        appState.screen = "chat";
        appState.mobileSubView = "contact-info";
        appState.mobileAnimPush = "sub";
        render();
      }
    }
  } else if (act === "call-row-tap") {
    if (suppressNextCallTap) {
      suppressNextCallTap = false;
      return;
    }
    if (openSwipeRowEl) {
      closeOpenSwipeRow(true);
      return;
    }
    const cid = btn.dataset.contactId;
    const kind = btn.dataset.kind || "voice";
    const c = getContact(cid);
    if (c) {
      const startBtn = document.createElement("button");
      startBtn.dataset.act = "start-call";
      startBtn.dataset.id = c.id;
      startBtn.dataset.kind = kind;
      btn.parentElement?.appendChild(startBtn);
      startBtn.click();
      startBtn.remove();
    } else {
      appState.callInfoContactId = cid || "";
      appState.callInfoName = "Peer";
      render();
    }
  } else if (act === "open-call-row-more-sheet") {
    e.stopPropagation();
    const lid = btn.dataset.id;
    closeOpenSwipeRow(true);
    if (lid) {
      appState.callRowMoreSheetLogId = lid;
      renderOverlaysOnly();
    }
  } else if (act === "close-call-row-more") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".m-bottom-sheet")) return;
    appState.callRowMoreSheetLogId = null;
    renderOverlaysOnly();
  } else if (act === "close-call-action-menu") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".m-focus-center-card")) return;
    appState.callRowActionLogId = null;
    appState.callRowActionMoreOpen = false;
    renderOverlaysOnly();
  } else if (act === "toggle-call-action-more") {
    appState.callRowActionMoreOpen = !appState.callRowActionMoreOpen;
    renderOverlaysOnly();
  } else if (act === "delete-call-entry") {
    e.stopPropagation();
    const lid = btn.dataset.id;
    appState.callRowMoreSheetLogId = null;
    appState.callRowActionLogId = null;
    appState.callRowActionMoreOpen = false;
    closeOpenSwipeRow(false);
    if (lid && appState.vault?.callLogs) {
      if (!Array.isArray(appState.vault.deletedCallLogIds)) appState.vault.deletedCallLogIds = [];
      if (!appState.vault.deletedCallLogIds.includes(lid)) {
        appState.vault.deletedCallLogIds.push(lid);
        appState.vault.deletedCallLogIds = appState.vault.deletedCallLogIds.slice(-250);
      }
      appState.vault.callLogs = getNormalizedCallLogs().filter((l) => l.id !== lid);
      await persistVault();
      broadcastSyncOp({ op: "call-log-delete", id: lid });
      render();
      showToast("Call deleted");
    }
  } else if (act === "toggle-contact-favorite") {
    const c = getContact(btn.dataset.id);
    appState.chatRowMoreSheetId = null;
    appState.callRowMoreSheetLogId = null;
    appState.callRowActionLogId = null;
    appState.callRowActionMoreOpen = false;
    if (c) {
      c.favorite = !c.favorite;
      await persistVault();
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
      render();
      showToast(c.favorite ? `Added ${c.name} to Favorites` : `Removed ${c.name} from Favorites`);
    }
  } else if (act === "open-chat") {
    if (suppressNextChatOpenClick) {
      suppressNextChatOpenClick = false;
      return;
    }
    if (openSwipeRowEl) {
      closeOpenSwipeRow(true);
      return;
    }
    if (appState.chatContextMenu) {
      closeChatContextMenu();
      return;
    }
    appState.callRowActionLogId = null;
    appState.callRowActionMoreOpen = false;
    appState.callRowMoreSheetLogId = null;
    appState.callInfoContactId = null;
    appState.callsPickerKind = null;
    const c = getContact(btn.dataset.id);
    if (c?.locked && !appState.lockedChatUnlockedIds[c.id]) {
      openLockOverlayForChat(c, "open");
      return;
    }
    if (appState.selectedContactId !== btn.dataset.id) {
      appState.lockedChatUnlockedIds = {};
      clearChatLockIdleTimer();
    }
    appState.usUnlocked = false;
    appState.usSettingsOpen = false;
    appState.usShowForm = "";
    resetChatSubState();
    appState.selectedContactId = btn.dataset.id;
    appState.unreadByContact[btn.dataset.id] = 0;
    appState.screen = "chat";
    appState.mobileAnimPush = "chat";
    appState.activeMsgId = null;
    appState.replyTo = null;
    appState.editingMsgId = null;
    const homeQuery = (appState.search || "").trim();
    const homeMatches = homeQuery ? getChatSearchMatches(getMsgs(btn.dataset.id), homeQuery) : [];
    if (homeMatches.length > 0) {
      appState.chatSearchOpen = true;
      appState.chatSearchQuery = homeQuery;
      appState.chatSearchIdx = homeMatches.length - 1;
    }
    await sendSeenAcksForContact(btn.dataset.id);
    resetChatLockIdleTimer();
    render();
    refreshVisibleChatMediaStatus(btn.dataset.id).catch(() => {});
    if (homeMatches.length > 0) {
      requestAnimationFrame(() => {
        document.querySelector(".bubble-row.search-current")?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  } else if (act === "unlock-locked-chat-btn") {
    const c = getContact(btn.dataset.id);
    if (c) openLockOverlayForChat(c, "open");
  } else if (act === "lock-chat-now") {
    appState.chatHeaderMenuOpen = false;
    const cid = btn.dataset.id || appState.selectedContactId;
    if (cid) delete appState.lockedChatUnlockedIds[cid];
    lockOpenLockedChatsAndReturnHome("Chat locked");
  } else if (act === "lock-all-chats-now") {
    appState.settingsPopupOpen = false;
    lockOpenLockedChatsAndReturnHome("All locked chats locked");
  } else if (act === "jump-reply-msg") {
    if (appState.msgSelectMode) {
      const row = btn.closest(".bubble-row[data-row-id]");
      if (row) {
        const mid = row.dataset.rowId;
        if (appState.selectedMsgIds.includes(mid)) {
          appState.selectedMsgIds = appState.selectedMsgIds.filter((x) => x !== mid);
        } else {
          appState.selectedMsgIds.push(mid);
        }
        updateMsgSelectDom();
      }
      return;
    }
    jumpToRepliedMessage(btn.dataset.targetId);
  } else if (act === "open-invite") {
    appState.usUnlocked = false;
    appState.usSettingsOpen = false;
    appState.usShowForm = "";
    appState.screen = "invite";
    await generateInviteLinkAndOpen();
    render();
  } else if (act === "open-qr-scanner") {
    appState.qrScannerForLink = false;
    appState.qrLinkCodeInputOpen = false;
    await openQrScanner();
  } else if (act === "close-qr-scanner") {
    stopQrScanner();
    appState.qrScannerOpen = false;
    appState.qrScannerForLink = false;
    appState.qrLinkCodeInputOpen = false;
    render();
  } else if (act === "flip-qr-scanner") {
    appState.qrScanFacing = appState.qrScanFacing === "environment" ? "user" : "environment";
    await openQrScanner();
  } else if (act === "regen-invite") {
    await generateInviteLinkAndOpen();
    render();
  } else if (act === "copy-invite") {
    try {
      await navigator.clipboard.writeText(appState.activeInviteLink);
      showToast("1-time invite link copied");
    } catch {
      showToast("Copy link from screen");
    }
  } else if (act === "copy-invite-code") {
    try {
      await navigator.clipboard.writeText(appState.activeInviteShortCode || "");
      showToast(`Code ${appState.activeInviteShortCode} copied`);
    } catch {
      showToast("Copy code from screen");
    }
  } else if (act === "open-safety") {
    appState.screen = "settings";
    appState.profileTab = "settings";
    appState.settingsCat = "privacy";
    render();
  } else if (act === "send-msg") {
    await handleSendText();
  } else if (act === "composer-left") {
    if (suppressNextPlusClick) {
      suppressNextPlusClick = false;
      return;
    }
    if (appState.audioMode === "preview") {
      discardInlineAudioPreview();
    } else {
      appState.attachOpen = !appState.attachOpen;
      appState.docSubmenu = false;
      renderOverlaysOnly();
    }
  } else if (act === "open-mobile-gallery") {
    await openMobileNativeGallery({ singlePick: false, expanded: true });
  } else if (act === "close-gallery-sheet") {
    if (!shouldCloseSheetOnAct(e.target, btn, "#m-gallery-sheet")) return;
    appState.gallerySheetOpen = false;
    appState.galleryFromCamera = false;
    appState.gallerySelectedIds = [];
    appState.galleryActiveAlbum = null;
    renderOverlaysOnly();
  } else if (act === "toggle-gallery-expand") {
    appState.galleryExpanded = !appState.galleryExpanded;
    if (!updateGallerySheetDom({ refreshBody: false })) renderOverlaysOnly();
  } else if (act === "toggle-gallery-hd") {
    appState.galleryHd = appState.galleryHd === false;
    if (!updateGallerySheetDom({ refreshBody: false })) renderOverlaysOnly();
  } else if (act === "grant-native-gallery") {
    await loadNativeGalleryItems({ albumId: appState.galleryActiveAlbum || "recents", append: false });
  } else if (act === "load-more-gallery") {
    await loadNativeGalleryItems({ albumId: appState.galleryActiveAlbum || "recents", append: true });
  } else if (act === "set-gallery-tab") {
    const nextTab = btn.dataset.tab || "photos";
    if (appState.galleryTab !== nextTab || appState.galleryActiveAlbum) {
      appState.galleryTab = nextTab;
      appState.galleryActiveAlbum = null;
      appState.galleryActiveAlbumTitle = "";
      if (nextTab === "photos" && hasNativeGalleryBridge()) {
        if (!updateGallerySheetDom({ refreshBody: true })) renderOverlaysOnly();
        await loadNativeGalleryItems({ albumId: "recents", append: false });
      } else if (nextTab === "albums" && hasNativeGalleryBridge() && (!appState.galleryAlbums || appState.galleryAlbums.length === 0)) {
        if (!updateGallerySheetDom({ refreshBody: true })) renderOverlaysOnly();
        const res = await fetchNativeGalleryAlbums();
        if (res?.albums) {
          appState.galleryAlbums = res.albums;
          if (!updateGallerySheetDom({ refreshBody: true })) renderOverlaysOnly();
        }
      } else {
        if (!updateGallerySheetDom({ refreshBody: true })) renderOverlaysOnly();
      }
    }
  } else if (act === "open-gallery-album") {
    const aid = btn.dataset.album || "recents";
    const title = btn.dataset.title || "Album";
    appState.galleryActiveAlbum = aid;
    appState.galleryActiveAlbumTitle = title;
    if (hasNativeGalleryBridge()) {
      await loadNativeGalleryItems({ albumId: aid, append: false });
    } else {
      if (!updateGallerySheetDom({ refreshBody: true })) renderOverlaysOnly();
    }
  } else if (act === "back-gallery-albums") {
    appState.galleryActiveAlbum = null;
    appState.galleryActiveAlbumTitle = "";
    if (!updateGallerySheetDom({ refreshBody: true })) renderOverlaysOnly();
  } else if (act === "pick-gallery-single") {
    const gid = btn.dataset.id;
    const all = buildQuickGalleryItems();
    const item = all.find((x) => x.id === gid);
    if (!item) return;
    if (item.native) {
      try {
        showToast("Opening media...");
        const fileRes = await readNativeGalleryMediaFile(item.id, appState.galleryHd !== false);
        appState.gallerySheetOpen = false;
        appState.galleryFromCamera = false;
        openMediaEditor({
          type: fileRes.type || item.type,
          rawSrc: fileRes.dataUrl,
          videoDurationSec: fileRes.durationSec || item.durationSec || 2,
          sizeLabel: fileRes.sizeLabel
        });
      } catch (err) {
        showToast(err?.message || "Could not load selected media");
      }
    } else {
      appState.gallerySheetOpen = false;
      appState.galleryFromCamera = false;
      openMediaEditor({
        type: item.type,
        rawSrc: item.src,
        videoDurationSec: item.durationSec || 2
      });
    }
  } else if (act === "toggle-gallery-item") {
    const gid = btn.dataset.id;
    if (gid) {
      if (appState.gallerySelectedIds.includes(gid)) {
        appState.gallerySelectedIds = appState.gallerySelectedIds.filter((x) => x !== gid);
      } else if (appState.gallerySelectedIds.length < 50) {
        appState.gallerySelectedIds.push(gid);
      } else {
        showToast("Up to 50 items can be selected");
      }
      if (!updateGallerySheetDom({ refreshBody: false })) renderOverlaysOnly();
    }
  } else if (act === "send-gallery-selected") {
    const all = buildQuickGalleryItems();
    const chosen = appState.gallerySelectedIds.map((id) => all.find((x) => x.id === id)).filter(Boolean);
    if (!chosen.length) {
      showToast("Select at least 1 photo or tap Browse System Photos");
      return;
    }
    appState.gallerySheetOpen = false;
    appState.gallerySelectedIds = [];
    renderOverlaysOnly();
    for (const item of chosen) {
      try {
        let src = item.src;
        let type = item.type;
        let dur = item.durationSec;
        if (item.native) {
          const loaded = await readNativeGalleryMediaFile(item.id, appState.galleryHd !== false);
          src = loaded.dataUrl;
          type = loaded.type || type;
          dur = loaded.durationSec || dur;
        }
        if (type === "video" && !(typeof src === "string" && src.startsWith("data:image/"))) {
          const poster = await captureVideoPosterDataUrl(src);
          await sendChatPayload({ video: { src, filter: "none", durationSec: dur, poster }, text: "" });
        } else {
          await sendChatPayload({ photo: src, text: "" });
        }
      } catch (err) {
        showToast(err?.message || "Could not send item");
      }
    }
  } else if (act === "pill-morph-action") {
    if (Date.now() < suppressNextPillMorphClickUntil) return;
    if (appState.audioMode === "recording") {
      stopInlineAudioRecording(false);
    } else if (appState.audioMode === "preview") {
      await sendInlineAudioPreview();
    } else if (appState.draftText.trim().length > 0) {
      await handleSendText();
    } else {
      await startInlineAudioRecording();
    }
  } else if (act === "toggle-attach") {
    appState.attachOpen = !appState.attachOpen;
    appState.docSubmenu = false;
    renderOverlaysOnly();
  } else if (act === "close-plus-menu") {
    if (e.target.closest(".m-plus-card")) return;
    appState.attachOpen = false;
    renderOverlaysOnly();
  } else if (act === "plus-camera") {
    appState.attachOpen = false;
    renderOverlaysOnly();
    await openLiveCamera();
  } else if (act === "plus-stickers") {
    appState.attachOpen = false;
    appState.stickersOpen = true;
    renderOverlaysOnly();
  } else if (act === "close-stickers-sheet") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".m-bottom-sheet")) return;
    appState.stickersOpen = false;
    renderOverlaysOnly();
  } else if (act === "send-sticker") {
    const st = btn.dataset.sticker;
    appState.stickersOpen = false;
    renderOverlaysOnly();
    if (st) await sendChatPayload({ text: st });
  } else if (act === "plus-audio" || act === "start-audio-rec") {
    appState.attachOpen = false;
    renderOverlaysOnly();
    await startInlineAudioRecording();
  } else if (act === "stop-audio-rec") {
    stopInlineAudioRecording(false);
  } else if (act === "discard-audio-preview") {
    discardInlineAudioPreview();
  } else if (act === "toggle-preview-audio") {
    togglePreviewAudioPlayback();
  } else if (act === "send-audio-preview") {
    await sendInlineAudioPreview();
  } else if (act === "plus-location") {
    appState.attachOpen = false;
    renderOverlaysOnly();
    const locBtn = document.createElement("button");
    locBtn.dataset.act = "send-location";
    document.body.appendChild(locBtn);
    locBtn.click();
    locBtn.remove();
  } else if (act === "plus-contact") {
    appState.attachOpen = false;
    appState.contactPickerOpen = true;
    renderOverlaysOnly();
  } else if (act === "plus-drawing") {
    appState.attachOpen = false;
    appState.drawingOpen = true;
    drawBackupDataUrl = "";
    renderOverlaysOnly();
  } else if (act === "close-drawing-modal") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".m-bottom-sheet")) return;
    appState.drawingOpen = false;
    drawBackupDataUrl = "";
    renderOverlaysOnly();
  } else if (act === "set-draw-color") {
    const cv = document.getElementById("hussh-draw-canvas");
    if (cv) drawBackupDataUrl = cv.toDataURL("image/png");
    appState.drawColor = btn.dataset.color || "#ffffff";
    renderOverlaysOnly();
  } else if (act === "clear-drawing-canvas") {
    drawBackupDataUrl = "";
    const cv = document.getElementById("hussh-draw-canvas");
    const ctx = cv?.getContext("2d");
    if (ctx && cv) {
      ctx.fillStyle = "#0d0d12";
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
  } else if (act === "send-drawing-canvas") {
    const cv = document.getElementById("hussh-draw-canvas");
    if (cv) {
      const dataUrl = cv.toDataURL("image/jpeg", 0.9);
      appState.drawingOpen = false;
      drawBackupDataUrl = "";
      renderOverlaysOnly();
      await sendChatPayload({ photo: dataUrl, text: "" });
    }
  } else if (act === "toggle-doc-sub") {
    appState.docSubmenu = !appState.docSubmenu;
    if (!updateChatExtrasDom()) render();
  } else if (act === "open-camera") {
    await openLiveCamera();
  } else if (act === "cam-close") {
    stopCameraModalStream();
    appState.camUi.open = false;
    renderOverlaysOnly();
  } else if (act === "cam-flash") {
    if (window.innerWidth < 768) {
      const order = ["off", "auto", "on"];
      const cur = appState.camUi.flashMode || "off";
      const next = order[(order.indexOf(cur) + 1) % order.length];
      appState.camUi.flashMode = next;
      appState.camUi.flashOn = next === "on";
    } else {
      appState.camUi.flashOn = !appState.camUi.flashOn;
      appState.camUi.flashMode = appState.camUi.flashOn ? "on" : "off";
    }
    if (isUsingNativeCam()) {
      await nativeCamSetFlashMode(appState.camUi.flashMode).catch(() => {});
    } else {
      await applyCamHardwareConstraints();
    }
    renderOverlaysOnly();
  } else if (act === "cam-open-gallery") {
    stopCameraModalStream();
    appState.camUi.open = false;
    await openMobileNativeGallery({ singlePick: true, expanded: true });
  } else if (act === "cam-flip") {
    appState.camUi.facing = appState.camUi.facing === "environment" ? "user" : "environment";
    appState.camUi.zoom = 1;
    if (isUsingNativeCam()) {
      renderOverlaysOnly();
      const res = await nativeCamFlip(appState.camUi.facing).catch(() => null);
      if (res) {
        appState.camUi.hasUltraWide = !!res.hasUltraWide;
        appState.camUi.zoomMin = res.hasUltraWide ? 0.5 : 1;
        appState.camUi.zoomMax = res.maxZoom || 4;
      }
      renderOverlaysOnly();
    } else {
      renderOverlaysOnly();
      await startCameraStream();
    }
  } else if (act === "cam-zoom") {
    const steps = (appState.camUi.hasUltraWide || (appState.camUi.zoomMin || 1) <= 0.6) ? [0.5, 1, 2] : [1, 1.5, 2];
    const next = steps[(steps.indexOf(appState.camUi.zoom) + 1) % steps.length];
    appState.camUi.zoom = next;
    if (isUsingNativeCam()) {
      await nativeCamSetZoom(next).catch(() => {});
    } else {
      await applyCamHardwareConstraints();
    }
    renderOverlaysOnly();
  } else if (act === "cam-toggle-filters") {
    appState.camUi.filterMenuOpen = !appState.camUi.filterMenuOpen;
    renderOverlaysOnly();
  } else if (act === "cam-set-filter") {
    appState.camUi.filter = btn.dataset.filter || "none";
    renderOverlaysOnly();
  } else if (act === "cam-mode") {
    if (!appState.camUi.recording) {
      appState.camUi.mode = btn.dataset.mode || "PHOTO";
      renderOverlaysOnly();
      if (isUsingNativeCam()) {
        await nativeCamSetMode(appState.camUi.mode).catch(() => {});
        requestAnimationFrame(() => {
          const rect = measureNativeCamFrame();
          if (rect) nativeCamUpdateFrame(rect).catch(() => {});
        });
      }
    }
  } else if (act === "cam-pick-recent") {
    const recent = getRecentCameraMedia();
    const item = recent[Number(btn.dataset.idx)];
    if (item) {
      if (item.native) {
        try {
          showToast("Opening media...");
          const loaded = await readNativeGalleryMediaFile(item.id, appState.galleryHd !== false);
          stopCameraModalStream();
          openMediaEditor({
            type: loaded.type || item.type,
            rawSrc: loaded.dataUrl,
            videoDurationSec: loaded.durationSec || item.durationSec || 2,
            sizeLabel: loaded.sizeLabel
          });
        } catch (err) {
          showToast(err?.message || "Could not load selected media");
        }
      } else {
        stopCameraModalStream();
        openMediaEditor({
          type: item.type,
          rawSrc: item.src,
          videoDurationSec: item.durationSec || 2,
          sizeLabel: item.sizeLabel
        });
      }
    }
  } else if (act === "editor-close") {
    appState.mediaEditor = null;
    renderOverlaysOnly();
  } else if (act === "editor-retake") {
    appState.mediaEditor = null;
    await openLiveCamera();
  } else if (act === "editor-hd") {
    if (appState.mediaEditor) {
      appState.mediaEditor.hd = !appState.mediaEditor.hd;
      showToast(appState.mediaEditor.hd ? "HD quality selected" : "Standard quality selected");
      renderOverlaysOnly();
    }
  } else if (act === "editor-tool") {
    if (appState.mediaEditor) {
      const t = btn.dataset.tool;
      appState.mediaEditor.activeTool = appState.mediaEditor.activeTool === t ? null : t;
      renderOverlaysOnly();
    }
  } else if (act === "editor-rotate") {
    if (appState.mediaEditor) {
      appState.mediaEditor.rotation = (appState.mediaEditor.rotation + 90) % 360;
      renderOverlaysOnly();
    }
  } else if (act === "editor-aspect") {
    if (appState.mediaEditor) {
      appState.mediaEditor.cropAspect = btn.dataset.aspect || "free";
      renderOverlaysOnly();
    }
  } else if (act === "editor-add-sticker") {
    if (appState.mediaEditor && btn.dataset.emoji) {
      const idx = appState.mediaEditor.stickers.length;
      appState.mediaEditor.stickers.push({ emoji: btn.dataset.emoji, x: 0.35 + (idx % 3) * 0.15, y: 0.42 + (idx % 2) * 0.14 });
      appState.mediaEditor.activeTool = null;
      renderOverlaysOnly();
    }
  } else if (act === "editor-rm-sticker") {
    if (appState.mediaEditor) {
      appState.mediaEditor.stickers.splice(Number(btn.dataset.idx), 1);
      renderOverlaysOnly();
    }
  } else if (act === "editor-rm-text") {
    if (appState.mediaEditor) {
      appState.mediaEditor.texts.splice(Number(btn.dataset.idx), 1);
      renderOverlaysOnly();
    }
  } else if (act === "editor-draw-color") {
    if (appState.mediaEditor) {
      appState.mediaEditor.drawColor = btn.dataset.color || "#ef4444";
      renderOverlaysOnly();
    }
  } else if (act === "editor-draw-undo") {
    if (appState.mediaEditor) {
      appState.mediaEditor.strokes.pop();
      redrawEditorCanvas();
    }
  } else if (act === "editor-draw-clear") {
    if (appState.mediaEditor) {
      appState.mediaEditor.strokes = [];
      redrawEditorCanvas();
    }
  } else if (act === "editor-set-filter") {
    if (appState.mediaEditor) {
      appState.mediaEditor.filter = btn.dataset.filter || "none";
      renderOverlaysOnly();
    }
  } else if (act === "editor-vid-mute") {
    if (appState.mediaEditor) {
      appState.mediaEditor.videoMuted = !appState.mediaEditor.videoMuted;
      renderOverlaysOnly();
    }
  } else if (act === "editor-vid-gif") {
    if (appState.mediaEditor) {
      appState.mediaEditor.asGif = !appState.mediaEditor.asGif;
      renderOverlaysOnly();
    }
  } else if (act === "editor-toggle-play") {
    const v = document.getElementById("editor-video-el");
    if (v && appState.mediaEditor) {
      const ed = appState.mediaEditor;
      if (v.paused) {
        const tStart = Number(ed.trimStart || 0);
        const tEnd = Math.max(tStart + 0.3, Number(ed.trimEnd || ed.videoDurationSec || 999));
        if (v.currentTime < tStart || v.currentTime >= tEnd - 0.05) {
          try { v.currentTime = tStart; } catch {}
        }
        v.muted = Boolean(ed.videoMuted || ed.asGif);
        try {
          await v.play();
          ed.playing = true;
        } catch {
          ed.playing = false;
          showToast("Video codec unsupported for inline preview");
        }
      } else {
        v.pause();
        ed.playing = false;
      }
      const pbtn = document.getElementById("editor-play-btn");
      if (pbtn) pbtn.innerHTML = ed.playing ? icons.pause : icons.play;
    }
  } else if (act === "editor-view-once") {
    if (appState.mediaEditor) {
      appState.mediaEditor.viewOnce = !appState.mediaEditor.viewOnce;
      showToast(appState.mediaEditor.viewOnce ? "View once enabled" : "View once disabled");
      renderOverlaysOnly();
    }
  } else if (act === "editor-save") {
    const ed = appState.mediaEditor;
    if (!ed) return;
    let href = "";
    if (ed.type !== "video") {
      href = await bakeEditedPhoto();
    } else {
      const trimmed = await bakeTrimmedVideoIfNeeded(ed);
      href = ensurePlayableMediaUrl(trimmed.src);
    }
    const ext = ed.type !== "video" ? "jpg" : (ed.rawSrc?.includes("video/webm") ? "webm" : "mp4");
    const a = document.createElement("a");
    a.href = href;
    a.download = `veil-${ed.type}.${ext}`;
    a.click();
    showToast("Saved to device");
  } else if (act === "editor-send") {
    const ed = appState.mediaEditor;
    if (!ed) return;
    const caption = (document.getElementById("editor-caption-in")?.value ?? ed.caption ?? "").trim();
    if (ed.type !== "video") {
      const finalPhoto = await bakeEditedPhoto();
      const viewOnce = ed.viewOnce;
      appState.mediaEditor = null;
      renderOverlaysOnly();
      await sendChatPayload({ photo: finalPhoto, text: caption, viewOnce });
    } else {
      const trimmed = await bakeTrimmedVideoIfNeeded(ed);
      if (typeof trimmed.src === "string" && trimmed.src.length > 3500000) {
        return showToast("Clip exceeds 3.5 MB relay limit — crop it shorter");
      }
      const poster = await captureVideoPosterDataUrl(trimmed.src);
      const payload = {
        video: {
          src: trimmed.src,
          poster,
          durationSec: trimmed.durationSec,
          size: trimmed.size,
          muted: Boolean(ed.videoMuted || ed.asGif),
          asGif: Boolean(ed.asGif),
          isVideoNote: Boolean(ed.isVideoNote),
          filter: ed.filter
        },
        text: caption,
        viewOnce: Boolean(ed.viewOnce)
      };
      appState.mediaEditor = null;
      renderOverlaysOnly();
      await sendChatPayload(payload);
    }
  } else if (act === "open-view-once") {
    const c = getContact();
    const m = getMsgs(c?.id).find((x) => x.id === btn.dataset.id);
    if (m && m.viewOnce && !m.viewOnceOpened) {
      if (m.video?.src) {
        appState.videoPreviewData = { src: m.video.src, asGif: m.video.asGif, viewOnce: true, msgId: m.id };
      } else if (m.photo) {
        appState.photoPreviewSrc = m.photo;
        appState.photoPreviewViewOnceId = m.id;
      }
      renderOverlaysOnly();
    }
  } else if (act === "toggle-voice") {
    await toggleVoiceRecording();
  } else if (act === "send-location") {
    appState.attachOpen = false;
    if (!navigator.geolocation) return showToast("Geolocation unavailable");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        sendChatPayload({ location: { label: "Current Location", coords: `${lat}, ${lng}`, lat, lng }, text: "" });
      },
      () => showToast("Location permission denied")
    );
  } else if (act === "open-contact-picker") {
    appState.attachOpen = false;
    appState.contactPickerOpen = true;
    render();
  } else if (act === "close-contact-picker") {
    appState.contactPickerOpen = false;
    render();
  } else if (act === "send-contact-card") {
    const target = getContact(btn.dataset.id);
    appState.contactPickerOpen = false;
    if (target) await sendChatPayload({ contactCard: { name: target.name, handle: target.username }, text: "" });
  } else if (act === "view-photo") {
    if (suppressNextPhotoClick) {
      suppressNextPhotoClick = false;
      return;
    }
    e.stopPropagation();
    const mid = btn.dataset.id;
    const m = mid ? getMsgs().find((x) => x.id === mid) : null;
    if (m) {
      await openUnifiedMediaLightbox(m.id);
      return;
    }
    const rawSrc = btn.dataset.src || "";
    const us = appState.screen === "us" ? ensureUsSectionVault() : null;
    if (us && Array.isArray(us.memories) && us.memories.some((mem) => mem.src === rawSrc)) {
      const memItems = us.memories.map((mem, i) => ({
        id: mem.id || `mem_${i}`,
        src: mem.src,
        thumb: mem.src,
        isVideo: false,
        sender: "Us Memory",
        tsLabel: mem.caption || ""
      }));
      await openUnifiedMediaLightbox(null, { standaloneSrc: rawSrc, standaloneItems: memItems });
    } else {
      await openUnifiedMediaLightbox(null, { standaloneSrc: rawSrc });
    }
  } else if (act === "download-deferred-media") {
    e.stopPropagation();
    const mid = btn.dataset.id;
    const c = getContact();
    const m = mid && c ? getMsgs(c.id).find((x) => x.id === mid) : null;
    if (!m || !m.deferredMedia) return;
    const payload = await idbGetDeferredMedia(m.id);
    if (!payload) {
      delete m.deferredMedia;
      await persistVault();
      updateMessageRowDom(m);
      showToast("Media payload no longer available");
      return;
    }
    if (payload.photo) m.photo = payload.photo;
    if (payload.video) m.video = payload.video;
    if (payload.doc) m.doc = payload.doc;
    delete m.deferredMedia;
    await idbDeleteDeferredMedia(m.id);
    if (!m.viewOnce && (m.photo || m.video?.src)) {
      await saveMessageMediaToDevice(m);
    }
    await persistVault();
    updateMessageRowDom(m);
    updatePeerListItemDom(c.id);
  } else if (act === "close-media-lightbox") {
    resetLbZoom(false);
    clearLightboxVisualEffects();
    appState.mediaLightbox = null;
    renderOverlaysOnly();
  } else if (act === "toggle-lightbox-menu") {
    e.stopPropagation();
    const lb = appState.mediaLightbox;
    if (!lb) return;
    lb.menuOpen = !lb.menuOpen;
    const wrap = document.querySelector(".wa-lightbox");
    const existing = document.getElementById("wa-lb-menu-slot");
    if (!lb.menuOpen) {
      existing?.remove();
    } else if (wrap && lb.isChatMedia && !existing) {
      const cur = lb.items?.[lb.index || 0];
      const div = document.createElement("div");
      div.className = "wa-lb-menu";
      div.id = "wa-lb-menu-slot";
      div.setAttribute("role", "menu");
      div.innerHTML = `
        <button type="button" data-act="lightbox-all-media" class="wa-lb-menu-row">${icons.image}<span>All media</span></button>
        <button type="button" data-act="lightbox-go-to-msg" data-id="${esc(cur?.id || "")}" class="wa-lb-menu-row">${icons.chatsOutline}<span>Go to message</span></button>
      `;
      wrap.appendChild(div);
    } else {
      renderOverlaysOnly();
    }
  } else if (act === "lightbox-prev" || act === "lightbox-next" || act === "lightbox-jump-idx") {
    e.stopPropagation();
    const lb = appState.mediaLightbox;
    if (!lb || !Array.isArray(lb.items) || !lb.items.length) return;
    if (act === "lightbox-prev") {
      stepLightboxCarousel(-1);
    } else if (act === "lightbox-next") {
      stepLightboxCarousel(1);
    } else {
      const nextIdx = Number(btn.dataset.idx || 0);
      if (nextIdx < 0 || nextIdx >= lb.items.length || nextIdx === lb.index) return;
      stepLightboxCarousel(nextIdx, { isAbs: true });
    }
  } else if (act === "lightbox-all-media") {
    e.stopPropagation();
    clearLightboxVisualEffects();
    const lb = appState.mediaLightbox;
    const cid = lb?.contactId || appState.selectedContactId;
    appState.mediaLightbox = null;
    appState.chatHeaderMenuOpen = false;
    appState.mediaVaultTab = "media";
    if (cid) appState.selectedContactId = cid;
    if (appState.contactInfoId || window.innerWidth >= 768) {
      appState.contactInfoId = cid;
      appState.desktopInfoView = "media-vault";
      renderOverlaysOnly();
    } else {
      appState.mobileSubView = "media-vault";
      appState.mobileAnimPush = "sub";
      render();
    }
    if (cid) preloadMediaVaultThumbs(cid);
  } else if (act === "lightbox-go-to-msg") {
    e.stopPropagation();
    const targetId = btn.dataset.id;
    const cid = appState.mediaLightbox?.contactId || appState.selectedContactId;
    goToChatMessage(targetId, cid);
  } else if (act === "lightbox-forward") {
    e.stopPropagation();
    clearLightboxVisualEffects();
    const mid = btn.dataset.id;
    appState.mediaLightbox = null;
    appState.forwardMsgId = mid;
    renderOverlaysOnly();
  } else if (act === "lightbox-star") {
    e.stopPropagation();
    const mid = btn.dataset.id;
    const cid = appState.mediaLightbox?.contactId || appState.selectedContactId;
    const c = getContact(cid);
    const m = c ? getMsgs(c.id).find((x) => x.id === mid) : null;
    if (m && !m.deleted) {
      m.starred = !m.starred;
      const curItem = appState.mediaLightbox?.items?.find((it) => it.id === mid);
      if (curItem) curItem.starred = m.starred;
      await persistVault();
      updateMessageRowDom(m);
      if (c) broadcastSyncOp({ op: "msg-star", contactId: c.id, channelHash: c.channelHash, id: m.id, starred: m.starred });
      renderOverlaysOnly();
    }
  } else if (act === "lightbox-delete") {
    e.stopPropagation();
    clearLightboxVisualEffects();
    const mid = btn.dataset.id;
    if (!mid) return;
    appState.mediaLightbox = null;
    appState.selectedMsgIds = [mid];
    appState.deleteSheetOpen = true;
    renderOverlaysOnly();
  } else if (act === "close-media-tile-menu") {
    if (e.target.closest(".m-media-ctx-preview, .m-media-ctx-menu")) return;
    dismissSheetAnimated(".m-media-ctx-wrap", () => {
      appState.mediaTileMenu = null;
    }, 165);
  } else if (act === "media-tile-go-to-msg") {
    e.stopPropagation();
    const targetId = btn.dataset.id;
    const cid = appState.mediaTileMenu?.contactId || appState.contactInfoId || appState.selectedContactId;
    goToChatMessage(targetId, cid);
  } else if (act === "media-tile-share") {
    e.stopPropagation();
    const mid = btn.dataset.id;
    const cid = appState.mediaTileMenu?.contactId || appState.contactInfoId || appState.selectedContactId;
    const c = getContact(cid);
    const m = c ? getMsgs(c.id).find((x) => x.id === mid) : null;
    appState.mediaTileMenu = null;
    renderOverlaysOnly();
    if (m) {
      const isVid = Boolean((m.video && !String(m.video.src || "").startsWith("data:image/")) || m.localMediaRef?.type === "video");
      const rawSrc = resolvedMediaCache.get(m.id) || (isVid ? m.video?.src : m.photo) || m.video?.poster || m.mediaPreview || "";
      let shared = false;
      if (rawSrc && typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
          const resp = await fetch(ensurePlayableMediaUrl(rawSrc));
          const blob = await resp.blob();
          const ext = isVid ? "mp4" : blob.type?.includes("png") ? "png" : "jpg";
          const file = new File([blob], `hussh-media.${ext}`, { type: blob.type || (isVid ? "video/mp4" : "image/jpeg") });
          if (!navigator.canShare || navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file] });
            shared = true;
          }
        } catch (err) {
          if (err && err.name === "AbortError") shared = true;
        }
      }
      if (!shared) {
        if (rawSrc) {
          const a = document.createElement("a");
          a.href = ensurePlayableMediaUrl(rawSrc);
          a.download = isVid ? "hussh-video.mp4" : "hussh-photo.jpg";
          document.body.appendChild(a);
          a.click();
          a.remove();
          showToast("Media saved to downloads");
        } else {
          appState.forwardMsgId = mid;
          renderOverlaysOnly();
        }
      }
    }
  } else if (act === "media-tile-star") {
    e.stopPropagation();
    const mid = btn.dataset.id;
    const cid = appState.mediaTileMenu?.contactId || appState.contactInfoId || appState.selectedContactId;
    const c = getContact(cid);
    const m = c ? getMsgs(c.id).find((x) => x.id === mid) : null;
    appState.mediaTileMenu = null;
    if (m && !m.deleted) {
      m.starred = !m.starred;
      await persistVault();
      updateMessageRowDom(m);
      if (c) broadcastSyncOp({ op: "msg-star", contactId: c.id, channelHash: c.channelHash, id: m.id, starred: m.starred });
      showToast(m.starred ? "Message starred" : "Removed from Starred");
    }
    renderOverlaysOnly();
  } else if (act === "media-tile-delete") {
    e.stopPropagation();
    const mid = btn.dataset.id;
    appState.mediaTileMenu = null;
    if (mid) {
      appState.selectedMsgIds = [mid];
      appState.deleteSheetOpen = true;
    }
    renderOverlaysOnly();
  } else if (act === "close-photo-view") {
    if (e.target.closest("a")) return;
    let openedId = null;
    if (appState.photoPreviewViewOnceId) {
      openedId = appState.photoPreviewViewOnceId;
      const c = getContact();
      const m = getMsgs(c?.id).find((x) => x.id === openedId);
      if (m) {
        m.viewOnceOpened = true;
        delete m.photo;
        await persistVault();
        updateMessageRowDom(m);
      }
      appState.photoPreviewViewOnceId = null;
    }
    appState.photoPreviewSrc = "";
    renderOverlaysOnly();
  } else if (act === "close-video-view") {
    if (!shouldCloseSheetOnAct(e.target, btn, "#view-once-video-el, .video-fs-controls, a")) return;
    if (appState.videoPreviewData?.viewOnce && appState.videoPreviewData?.msgId) {
      const c = getContact();
      const m = getMsgs(c?.id).find((x) => x.id === appState.videoPreviewData.msgId);
      if (m) {
        m.viewOnceOpened = true;
        delete m.video;
        await persistVault();
        updateMessageRowDom(m);
      }
    }
    appState.videoPreviewData = null;
    renderOverlaysOnly();
  } else if (act === "clear-msg-sel") {
    if (appState.activeMsgId && e.target.id === "chat-stream") {
      appState.activeMsgId = null;
      if (!updateChatExtrasDom()) render();
    }
  } else if (act === "star-msg") {
    const c = getContact();
    const m = getMsgs().find((x) => x.id === btn.dataset.id);
    if (m && !m.deleted) {
      m.starred = !m.starred;
      appState.activeMsgId = null;
      appState.msgActionModalId = null;
      appState.msgActionMoreOpen = false;
      await persistVault();
      if (c) broadcastSyncOp({ op: "msg-star", contactId: c.id, channelHash: c.channelHash, id: m.id, starred: m.starred });
      if (!updateChatExtrasDom()) render();
      else renderOverlaysOnly();
      updateMessageRowDom(m);
      showToast(m.starred ? "Message starred" : "Removed from Starred");
    }
  } else if (act === "toggle-pin-chat") {
    const c = getContact(btn.dataset.id);
    if (c) {
      c.pinned = !c.pinned;
      await persistVault();
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
      render();
      showToast(c.pinned ? "Chat pinned" : "Chat unpinned");
    }
  } else if (act === "toggle-archive-chat") {
    const c = getContact(btn.dataset.id);
    if (c) {
      c.archived = !c.archived;
      await persistVault();
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
      if (c.archived && window.innerWidth >= 768 && appState.chatFilter === "all") {
        appState.screen = "home";
      }
      render();
      showToast(c.archived ? "Chat archived" : "Chat unarchived");
    }
  } else if (act === "reply-msg") {
    triggerReplyToMessageId(btn.dataset.id);
  } else if (act === "scroll-chat-top") {
    const cs = document.getElementById("chat-stream");
    if (cs) cs.scrollTo({ top: 0, behavior: "smooth" });
  } else if (act === "scroll-chat-bottom") {
    const cs = document.getElementById("chat-stream");
    if (cs) cs.scrollTo({ top: cs.scrollHeight, behavior: "smooth" });
  } else if (act === "edit-msg") {
    const m = getMsgs().find((x) => x.id === btn.dataset.id);
    if (m && m.me && !m.deleted && m.text) {
      appState.editingMsgId = m.id;
      appState.replyTo = null;
      appState.draftText = m.text;
      appState.activeMsgId = null;
      appState.msgActionModalId = null;
      appState.msgActionMoreOpen = false;
      if (!updateChatExtrasDom()) render();
      else renderOverlaysOnly();
      const inp = document.getElementById("msg-in");
      if (inp) {
        inp.value = m.text;
        autoSizeMsgInput(inp);
        inp.focus();
      }
      document.getElementById("composer-row")?.classList.add("has-text");
    }
  } else if (act === "cancel-compose-mode") {
    appState.replyTo = null;
    appState.editingMsgId = null;
    appState.draftText = "";
    const inp = document.getElementById("msg-in");
    if (inp) {
      inp.value = "";
      autoSizeMsgInput(inp);
    }
    document.getElementById("composer-row")?.classList.remove("has-text");
    if (!updateChatExtrasDom()) render();
  } else if (act === "del-me") {
    const c = getContact();
    if (c) {
      const targetId = btn.dataset.id;
      appState.vault.chatsByPeer[c.id] = getMsgs(c.id).filter((x) => x.id !== targetId);
      appState.activeMsgId = null;
      appState.msgActionModalId = null;
      appState.msgActionMoreOpen = false;
      await persistVault();
      removeMessageRowDom(targetId);
      updatePeerListItemDom();
      if (!updateChatExtrasDom()) render();
      else renderOverlaysOnly();
    }
  } else if (act === "del-all") {
    const c = getContact();
    const m = getMsgs(c?.id).find((x) => x.id === btn.dataset.id);
    if (c && m && m.me) {
      m.deleted = true;
      m.text = "You deleted this message";
      delete m.photo;
      delete m.video;
      delete m.viewOnce;
      delete m.voice;
      delete m.doc;
      delete m.location;
      delete m.contactCard;
      delete m.replyTo;
      appState.activeMsgId = null;
      appState.msgActionModalId = null;
      appState.msgActionMoreOpen = false;
      await persistVault();
      updateMessageRowDom(m);
      updatePeerListItemDom();
      if (!updateChatExtrasDom()) render();
      else renderOverlaysOnly();
      broadcastSyncOp({ op: "msg-delete", contactId: c.id, channelHash: c.channelHash, id: m.id, text: "This message was deleted" });
      try {
        await net.sendEncrypted(c, { kind: "msg-delete", id: m.id });
      } catch {
        await queuePendingOp(c.id, { kind: "msg-delete", id: m.id });
      }
    }
  } else if (act === "fwd-msg") {
    appState.forwardMsgId = btn.dataset.id;
    appState.activeMsgId = null;
    appState.msgActionModalId = null;
    appState.msgActionMoreOpen = false;
    if (!updateChatExtrasDom()) render();
    renderOverlaysOnly();
  } else if (act === "close-forward") {
    appState.forwardMsgId = null;
    renderOverlaysOnly();
  } else if (act === "forward-to") {
    const srcIds = appState.forwardMsgId === "__MULTI__" ? [...appState.selectedMsgIds] : [appState.forwardMsgId];
    const origMsgs = getMsgs().filter((x) => srcIds.includes(x.id) && !x.deleted);
    const dest = getContact(btn.dataset.id);
    appState.forwardMsgId = null;
    appState.msgSelectMode = false;
    appState.selectedMsgIds = [];
    if (origMsgs.length > 0 && dest) {
      let offlineWarned = false;
      for (const orig of origMsgs) {
        const copy = { ...orig, id: `m_${randomToken(8)}`, me: true, forwarded: true, time: nowTime(), ts: Date.now() };
        delete copy.replyTo;
        delete copy.edited;
        delete copy.reactions;
        getMsgs(dest.id).push(copy);
        broadcastSyncOp({ op: "msg-upsert", contactId: dest.id, contactSnapshot: stripContactForSync(dest), msg: cloneMsgForSync(copy) });
        try {
          const wire = cloneMsgForSync(copy);
          delete wire.me;
          await net.sendEncrypted(dest, {
            kind: "chat-msg",
            msg: wire,
            senderDeviceId: appState.vault.deviceId,
            senderFingerprint: appState.vault.keys.fingerprint
          });
        } catch {
          offlineWarned = true;
        }
      }
      await persistVault();
      appState.selectedContactId = dest.id;
      appState.screen = "chat";
      render();
      if (offlineWarned) showToast("Forwarded locally (peer offline)");
    }
  } else if (act === "profile-tab") {
    appState.profileTab = btn.dataset.tab;
    appState.settingsCat = null;
    appState.editingProfile = false;
    appState.sharingProfile = false;
    render();
  } else if (act === "open-edit-profile") {
    if (!appState.settingsPopupOpen) {
      appState.screen = "settings";
      appState.profileTab = "overview";
    }
    appState.editingProfile = true;
    appState.sharingProfile = false;
    render();
  } else if (act === "cancel-edit-profile") {
    appState.editingProfile = false;
    render();
  } else if (act === "open-share-qr") {
    await generateInviteLinkAndOpen();
    appState.sharingProfile = true;
    appState.editingProfile = false;
    render();
  } else if (act === "close-share") {
    appState.sharingProfile = false;
    render();
  } else if (act === "open-settings-cat") {
    appState.settingsCat = btn.dataset.cat;
    render();
  } else if (act === "settings-back") {
    if (appState.settingsCat === "linked" && appState.linkedDeviceDetailId) {
      appState.linkedDeviceDetailId = null;
    } else {
      appState.settingsCat = null;
    }
    render();
  } else if (act === "toggle-profile-search") {
    appState.profileSearchOpen = !appState.profileSearchOpen;
    if (!appState.profileSearchOpen) appState.profileSearchQuery = "";
    render();
    if (appState.profileSearchOpen) {
      requestAnimationFrame(() => document.getElementById("wa-profile-search-in")?.focus());
    }
  } else if (act === "profile-sub-back") {
    if (appState.settingsCat === "linked" && appState.linkedDeviceDetailId) {
      appState.linkedDeviceDetailId = null;
      render();
      return;
    }
    appState.editingProfile = false;
    appState.sharingProfile = false;
    appState.settingsCat = null;
    render();
  } else if (act === "open-starred-profile") {
    appState.railTab = "starred";
    appState.chatFilter = "starred";
    appState.screen = "home";
    render();
  } else if (act === "invite-friend-profile") {
    await generateInviteLinkAndOpen();
    appState.sharingProfile = true;
    appState.editingProfile = false;
    render();
  } else if (act === "set-wp-cat") {
    appState.wpCategory = btn.dataset.cat || "all";
    render();
  } else if (act === "toggle-pref") {
    const k = btn.dataset.key;
    appState.vault.prefs[k] = !appState.vault.prefs[k];
    if (k === "pushAlerts" && appState.vault.prefs[k]) {
      appState.nativeNotifPerm = await requestNativeNotificationPermission().catch(() => appState.nativeNotifPerm);
    }
    await persistVault();
    if (k === "pushAlerts") syncNativeBgWatchers().catch(() => {});
    render();
  } else if (act === "cycle-pref") {
    const k = btn.dataset.key;
    const opts = btn.dataset.opts.split(",");
    const cur = appState.vault.prefs[k];
    appState.vault.prefs[k] = opts[(opts.indexOf(cur) + 1) % opts.length];
    await persistVault();
    if (k === "previews") syncNativeBgWatchers().catch(() => {});
    resetIdleTimer();
    render();
  } else if (act === "set-theme") {
    const nextTheme = btn.dataset.theme;
    if (nextTheme === "system" || nextTheme === "dark" || nextTheme === "light") {
      appState.vault.prefs.theme = nextTheme;
      await persistVault();
      render();
    }
  } else if (act === "toggle-theme") {
    const order = ["system", "dark", "light"];
    const cur = appState.vault.prefs.theme || "system";
    appState.vault.prefs.theme = order[(order.indexOf(cur) + 1) % order.length];
    await persistVault();
    render();
  } else if (act === "set-wallpaper") {
    const wpId = btn.dataset.id;
    if (wpId && appState.vault?.prefs) {
      appState.vault.prefs.chatWallpaper = wpId;
      await persistVault();
      broadcastSyncOp({
        op: "wallpaper-update",
        chatWallpaper: wpId,
        customWallpaper: wpId === "custom" ? appState.vault.prefs.customWallpaper || "" : undefined
      });
      render();
    }
  } else if (act === "reset-wallpaper") {
    if (appState.vault?.prefs) {
      appState.vault.prefs.chatWallpaper = DEFAULT_CHAT_WALLPAPER_ID;
      await persistVault();
      broadcastSyncOp({ op: "wallpaper-update", chatWallpaper: DEFAULT_CHAT_WALLPAPER_ID });
      render();
      showToast("Reset to Hussh Privacy wallpaper");
    }
  } else if (act === "toggle-verify") {
    const c = getContact(btn.dataset.id);
    if (c) {
      c.verified = !c.verified;
      await persistVault();
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
      render();
    }
  } else if (act === "save-turn") {
    appState.vault.prefs.turnUrl = document.getElementById("turn-url").value.trim();
    appState.vault.prefs.turnUser = document.getElementById("turn-user").value.trim();
    appState.vault.prefs.turnPass = document.getElementById("turn-pass").value;
    await persistVault();
    showToast("TURN relay saved");
  } else if (act === "export-vault") {
    appState.passcodeModal = {
      kind: "export-vault",
      title: "Export Encrypted Backup",
      subtitle: "Enter a password (min 6 chars) to encrypt your .veilvault backup file.",
      placeholder: "Backup password (min 6 chars)",
      minLength: 6,
      confirmLabel: "Export"
    };
    renderOverlaysOnly();
  } else if (act === "clear-media") {
    for (const list of Object.values(appState.vault.chatsByPeer)) {
      for (const m of list) {
        delete m.photo;
        delete m.video;
        delete m.audioUrl;
        if (m.doc) m.doc.url = "#";
      }
    }
    await persistVault();
    showToast("Cached media cleared");
    render();
  } else if (act === "lock-now") {
    lockVaultNow(true);
  } else if (act === "delete-this-profile") {
    if (confirm("Delete this profile and all its local encrypted chats?")) {
      const id = appState.activeProfileId;
      lockVaultNow();
      await deleteProfile(id);
      appState.profiles = await listProfiles();
      render();
    }
  } else if (act === "toggle-chat-menu") {
    appState.chatHeaderMenuOpen = !appState.chatHeaderMenuOpen;
    renderOverlaysOnly();
  } else if (act === "close-chat-menu") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".m-top-dropdown-sheet")) return;
    dismissSheetAnimated(".m-top-dropdown-sheet", () => {
      appState.chatHeaderMenuOpen = false;
    });
  } else if (act === "open-chat-search" || act === "open-chat-search-from-info") {
    const cid = appState.contactInfoId || appState.selectedContactId;
    if (cid) appState.selectedContactId = cid;
    appState.contactInfoId = null;
    appState.desktopInfoView = null;
    appState.chatHeaderMenuOpen = false;
    appState.mobileSubView = null;
    appState.chatSearchOpen = true;
    appState.chatSearchQuery = "";
    appState.chatSearchIdx = 0;
    render();
    setTimeout(() => document.getElementById("in-chat-search-in")?.focus(), 40);
  } else if (act === "close-chat-search") {
    appState.chatSearchOpen = false;
    appState.chatSearchQuery = "";
    appState.chatSearchIdx = 0;
    render();
  } else if (act === "search-prev" || act === "search-next") {
    const matches = getChatSearchMatches(getMsgs(), appState.chatSearchQuery);
    if (matches.length > 0) {
      const delta = act === "search-prev" ? -1 : 1;
      appState.chatSearchIdx = (appState.chatSearchIdx + delta + matches.length) % matches.length;
      render();
      setTimeout(() => {
        document.querySelector(".bubble-row.search-current")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 20);
    }
  } else if (act === "open-contact-info-view") {
    appState.chatHeaderMenuOpen = false;
    if (window.innerWidth >= 768) {
      appState.contactInfoId = appState.selectedContactId;
      appState.desktopInfoView = null;
      renderOverlaysOnly();
    } else {
      appState.mobileSubView = "contact-info";
      appState.mobileAnimPush = "sub";
      render();
    }
  } else if (act === "open-media-vault") {
    appState.chatHeaderMenuOpen = false;
    appState.mediaVaultTab = "media";
    const cid = appState.contactInfoId || appState.selectedContactId;
    if (appState.contactInfoId || window.innerWidth >= 768) {
      appState.contactInfoId = cid;
      appState.desktopInfoView = "media-vault";
      renderOverlaysOnly();
    } else {
      appState.mobileSubView = "media-vault";
      appState.mobileAnimPush = "sub";
      render();
    }
    if (cid) preloadMediaVaultThumbs(cid);
  } else if (act === "set-media-vault-tab") {
    appState.mediaVaultTab = btn.dataset.tab || "media";
    if (window.innerWidth >= 768 && appState.desktopInfoView === "media-vault") {
      renderOverlaysOnly();
    } else {
      render();
    }
  } else if (act === "open-media-video") {
    if (suppressNextPhotoClick) {
      suppressNextPhotoClick = false;
      return;
    }
    e.stopPropagation();
    const mid = btn.dataset.id;
    const m = getMsgs().find((x) => x.id === mid);
    if (m && (m.video || m.localMediaRef?.type === "video")) {
      await openUnifiedMediaLightbox(m.id);
    }
  } else if (act === "pick-media-save-dir") {
    const res = await pickDesktopMediaSaveDir().catch(() => null);
    if (res && !res.canceled && res.dirPath) {
      appState.mediaSaveDir = res.dirPath;
      render();
      showToast(`Media folder set to ${res.dirPath}`);
    }
  } else if (act === "open-chat-theme-view") {
    appState.chatHeaderMenuOpen = false;
    appState.themeResetMenuOpen = false;
    appState.bubblePickerOpen = false;
    if (appState.contactInfoId || window.innerWidth >= 768) {
      appState.contactInfoId = appState.contactInfoId || appState.selectedContactId;
      appState.desktopInfoView = "chat-theme";
      renderOverlaysOnly();
    } else {
      appState.mobileSubView = "chat-theme";
      appState.mobileAnimPush = "sub";
      render();
    }
  } else if (act === "toggle-theme-reset-menu") {
    appState.themeResetMenuOpen = !appState.themeResetMenuOpen;
    render();
  } else if (act === "reset-chat-theme") {
    const c = getContact(appState.contactInfoId || appState.selectedContactId);
    appState.themeResetMenuOpen = false;
    appState.bubblePickerOpen = false;
    if (c) {
      delete c.chatTheme;
      await emitChatSettingChange(c, "theme", { chatTheme: null, label: "Default" });
    }
    if (appState.vault?.prefs) {
      appState.vault.prefs.chatWallpaper = DEFAULT_CHAT_WALLPAPER_ID;
      appState.vault.prefs.chatBubble = "forest";
      await persistVault();
    }
    render();
    showToast("Chat theme reset to default");
  } else if (act === "toggle-bubble-picker") {
    appState.bubblePickerOpen = !appState.bubblePickerOpen;
    render();
  } else if (act === "set-bubble-color") {
    const c = getContact(appState.contactInfoId || appState.selectedContactId);
    const bid = btn.dataset.id || "forest";
    if (c) {
      c.chatTheme = { ...(c.chatTheme || {}), bubbleId: bid };
      const bName = BUBBLE_COLOR_THEMES.find((b) => b.id === bid)?.name || bid;
      await emitChatSettingChange(c, "theme", { chatTheme: c.chatTheme, label: bName });
    } else if (appState.vault?.prefs) {
      appState.vault.prefs.chatBubble = bid;
      await persistVault();
    }
    render();
  } else if (act === "apply-chat-theme-card") {
    const c = getContact(appState.contactInfoId || appState.selectedContactId);
    const wpId = btn.dataset.wp || DEFAULT_CHAT_WALLPAPER_ID;
    const bubbleId = btn.dataset.bubble || "forest";
    if (c) {
      if (wpId === "custom" && appState.vault?.prefs?.customWallpaper) {
        c.localCustomWallpaper = appState.vault.prefs.customWallpaper;
        c.chatTheme = { ...(c.chatTheme || {}), bubbleId };
        await persistVault();
        broadcastSyncOp({ op: "local-custom-wallpaper", contactId: c.id, channelHash: c.channelHash, dataUrl: c.localCustomWallpaper });
      } else {
        delete c.localCustomWallpaper;
        c.chatTheme = { wallpaperId: wpId, chatWallpaper: wpId, bubbleId };
        const themeItem = CHAT_THEME_GROUPS.flatMap((g) => g.items).find((x) => x.wallpaperId === wpId && x.bubbleId === bubbleId);
        const label = themeItem?.label || findWallpaperPreset(wpId)?.name || "Custom";
        await emitChatSettingChange(c, "theme", { chatTheme: c.chatTheme, label });
      }
    } else if (appState.vault?.prefs) {
      appState.vault.prefs.chatWallpaper = wpId;
      appState.vault.prefs.chatBubble = bubbleId;
      await persistVault();
    }
    render();
    showToast("Chat theme applied");
  } else if (act === "open-disappearing-view") {
    appState.chatHeaderMenuOpen = false;
    if (appState.contactInfoId || window.innerWidth >= 768) {
      appState.contactInfoId = appState.contactInfoId || appState.selectedContactId;
      appState.desktopInfoView = "disappearing";
      renderOverlaysOnly();
    } else {
      appState.mobileSubView = "disappearing";
      appState.mobileAnimPush = "sub";
      render();
    }
  } else if (act === "set-disappearing-timer") {
    const c = getContact(appState.contactInfoId || appState.selectedContactId);
    const val = btn.dataset.val || "Off";
    if (c) {
      c.disappearing = val;
      await emitChatSettingChange(c, "disappearing", { disappearing: val });
      render();
      showToast(val === "Off" ? "Disappearing messages turned off" : `Timer set to ${val}`);
    }
  } else if (act === "open-mute-sheet") {
    appState.chatHeaderMenuOpen = false;
    appState.muteSheetOpen = true;
    renderOverlaysOnly();
  } else if (act === "close-mute-sheet") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".m-bottom-sheet")) return;
    appState.muteSheetOpen = false;
    renderOverlaysOnly();
  } else if (act === "apply-mute-duration") {
    const c = getContact(appState.contactInfoId || appState.selectedContactId);
    const dur = btn.dataset.dur;
    appState.muteSheetOpen = false;
    if (c) {
      if (dur === "off") {
        c.muted = false;
        c.mutedUntil = 0;
        showToast(`${c.name} unmuted`);
      } else {
        c.muted = true;
        c.mutedUntil = dur === "always" ? 0 : Date.now() + (dur === "8h" ? 28800000 : 604800000);
        showToast(`${c.name} muted`);
      }
      await persistVault();
      syncNativeBgWatchers().catch(() => {});
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
    }
    render();
  } else if (act === "mobile-sub-back") {
    if (appState.desktopInfoView) {
      appState.desktopInfoView = null;
      appState.themeResetMenuOpen = false;
      appState.bubblePickerOpen = false;
      renderOverlaysOnly();
    } else {
      appState.mobileSubView = null;
      appState.themeResetMenuOpen = false;
      appState.bubblePickerOpen = false;
      render();
    }
  } else if (act === "rename-contact-prompt") {
    const c = getContact(appState.contactInfoId || appState.selectedContactId);
    if (c) {
      appState.passcodeModal = {
        kind: "rename-contact",
        contactId: c.id,
        inputType: "text",
        initialValue: c.name,
        title: "Edit Contact Name",
        subtitle: "Change how this contact appears on your device.",
        placeholder: "Contact name",
        minLength: 1,
        confirmLabel: "Save"
      };
      renderOverlaysOnly();
    }
  } else if (act === "toggle-contact-lock") {
    closeChatContextMenu();
    appState.chatHeaderMenuOpen = false;
    const c = getContact(btn.dataset.id || appState.contactInfoId || appState.selectedContactId);
    if (!c) {
      renderOverlaysOnly();
      return;
    }
    const bioLbl = chatLockPlatformLabel();
    const canUseBio = Boolean(bioLbl && appState.biometricAvailable);
    if (!c.locked) {
      appState.passcodeModal = {
        kind: "set-chat-lock",
        contactId: c.id,
        title: `Lock ${c.name}`,
        subtitle: canUseBio
          ? `Set a custom password (min 4 chars). ${bioLbl} will also be enabled to unlock this chat.`
          : `Set a custom password (min 4 chars) to lock ${c.name}.`,
        placeholder: "Create chat password",
        minLength: 4,
        confirmLabel: "Lock Chat"
      };
      renderOverlaysOnly();
    } else {
      openLockOverlayForChat(c, "disable");
    }
  } else if (act === "change-chat-lock-pass") {
    closeChatContextMenu();
    appState.chatHeaderMenuOpen = false;
    const c = getContact(btn.dataset.id || appState.contactInfoId || appState.selectedContactId);
    if (c && c.locked) {
      openLockOverlayForChat(c, "change-pass");
    } else {
      renderOverlaysOnly();
    }
  } else if (act === "chat-bio-unlock-btn") {
    const pm = appState.passcodeModal;
    if (pm && (pm.kind === "unlock-chat" || pm.kind === "disable-chat-lock") && pm.contactId) {
      const c = getContact(pm.contactId);
      if (c) await runDirectBiometricForChat(c, pm.mode || (pm.kind === "disable-chat-lock" ? "disable" : "open"));
    }
  } else if (act === "toggle-contact-favorite") {
    const c = getContact(btn.dataset.id);
    if (c) {
      c.favorite = !c.favorite;
      await persistVault();
      broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
      render();
      showToast(c.favorite ? "Added to Favorites" : "Removed from Favorites");
    }
  } else if (act === "share-contact-from-info") {
    const c = getContact(btn.dataset.id);
    if (c) {
      const txt = `${c.name} (${c.username || "Hussh user"})`;
      try {
        await navigator.clipboard.writeText(txt);
        showToast("Contact handle copied");
      } catch {
        showToast(txt);
      }
    }
  } else if (act === "open-starred-for-chat") {
    const c = getContact(appState.contactInfoId || appState.selectedContactId);
    if (c) appState.selectedContactId = c.id;
    appState.contactInfoId = null;
    appState.desktopInfoView = null;
    appState.mobileSubView = null;
    appState.starredFilterContactId = c?.id || null;
    render();
  } else if (act === "clear-starred-filter") {
    appState.starredFilterContactId = null;
    render();
  } else if (act === "close-msg-overlay") {
    if (e.target.closest(".m-react-bar, .m-msg-action-card")) return;
    appState.msgActionModalId = null;
    appState.msgActionMoreOpen = false;
    renderOverlaysOnly();
  } else if (act === "toggle-msg-more") {
    appState.msgActionMoreOpen = !appState.msgActionMoreOpen;
    renderOverlaysOnly();
  } else if (act === "react-msg") {
    const c = getContact();
    const mid = btn.dataset.id;
    const emoji = btn.dataset.emoji;
    const m = getMsgs().find((x) => x.id === mid);
    appState.msgActionModalId = null;
    appState.msgActionMoreOpen = false;
    if (c && m && emoji && !m.deleted) {
      const action = applyMsgReaction(m, emoji, true);
      await persistVault();
      updateMessageRowDom(m);
      renderOverlaysOnly();
      broadcastSyncOp({
        op: "msg-react",
        contactId: c.id,
        channelHash: c.channelHash,
        id: m.id,
        emoji,
        me: true,
        action
      });
      const reactPayload = {
        kind: "msg-react",
        id: m.id,
        emoji,
        action,
        senderDeviceId: appState.vault.deviceId,
        senderFingerprint: appState.vault.keys.fingerprint
      };
      try {
        await net.sendEncrypted(c, reactPayload);
      } catch {
        await queuePendingOp(c.id, reactPayload);
      }
    }
  } else if (act === "copy-msg") {
    const m = getMsgs().find((x) => x.id === btn.dataset.id);
    const txt = m ? (m.text || msgPreview(m)) : "";
    const ok = txt ? await copyTextToClipboard(txt) : false;
    appState.msgActionModalId = null;
    appState.msgActionMoreOpen = false;
    renderOverlaysOnly();
    if (m) {
      showToast(ok ? "Message copied" : "Could not copy message");
    }
  } else if (act === "select-msg-text") {
    const msgId = btn.dataset.id;
    appState.msgActionModalId = null;
    appState.msgActionMoreOpen = false;
    renderOverlaysOnly();
    if (msgId) {
      enableInPlaceMessageSelection(msgId);
    }
  } else if (act === "msg-pin-toggle") {
    const m = getMsgs().find((x) => x.id === btn.dataset.id);
    appState.msgActionModalId = null;
    appState.msgActionMoreOpen = false;
    if (m && !m.deleted) {
      m.pinnedMsg = !m.pinnedMsg;
      await persistVault();
      updateMessageRowDom(m);
      renderOverlaysOnly();
      showToast(m.pinnedMsg ? "Message pinned" : "Message unpinned");
    }
  } else if (act === "enter-msg-select") {
    const id = btn.dataset.id;
    appState.msgActionModalId = null;
    appState.msgActionMoreOpen = false;
    appState.msgSelectMode = true;
    appState.selectedMsgIds = id ? [id] : [];
    render();
  } else if (act === "exit-msg-select") {
    appState.msgSelectMode = false;
    appState.selectedMsgIds = [];
    render();
  } else if (act === "open-delete-msg-sheet") {
    const singleId = btn.dataset.id;
    const fromSelect = btn.dataset.fromSelect === "1";
    appState.msgActionModalId = null;
    appState.msgActionMoreOpen = false;
    if (!fromSelect) {
      appState.msgSelectMode = true;
      appState.selectedMsgIds = singleId ? [singleId] : [];
      appState.deleteSheetOpen = false;
      render();
      return;
    }
    if (appState.selectedMsgIds.length > 0) {
      appState.deleteSheetOpen = true;
    }
    renderOverlaysOnly();
  } else if (act === "close-delete-sheet") {
    if (!shouldCloseSheetOnAct(e.target, btn, ".m-bottom-sheet")) return;
    appState.deleteSheetOpen = false;
    renderOverlaysOnly();
  } else if (act === "confirm-delete-selected") {
    const c = getContact();
    const scope = btn.dataset.scope || "me";
    const ids = [...appState.selectedMsgIds];
    appState.deleteSheetOpen = false;
    appState.msgSelectMode = false;
    appState.selectedMsgIds = [];
    if (c && ids.length > 0) {
      if (scope === "all") {
        for (const mid of ids) {
          const m = getMsgs(c.id).find((x) => x.id === mid);
          if (m && m.me) {
            m.deleted = true;
            m.text = "You deleted this message";
            delete m.photo;
            delete m.video;
            delete m.viewOnce;
            delete m.voice;
            delete m.doc;
            delete m.location;
            delete m.contactCard;
            delete m.replyTo;
            delete m.reactions;
            broadcastSyncOp({ op: "msg-delete", contactId: c.id, channelHash: c.channelHash, id: m.id, text: "This message was deleted" });
            try {
              await net.sendEncrypted(c, { kind: "msg-delete", id: m.id });
            } catch {
              await queuePendingOp(c.id, { kind: "msg-delete", id: m.id });
            }
          }
        }
      } else {
        appState.vault.chatsByPeer[c.id] = getMsgs(c.id).filter((x) => !ids.includes(x.id));
      }
      await persistVault();
    }
    render();
  } else if (act === "forward-selected") {
    if (appState.selectedMsgIds.length > 0) {
      appState.forwardMsgId = "__MULTI__";
      renderOverlaysOnly();
    }
  } else if (act === "voice-cancel") {
    voiceHoldState = null;
    finishVoiceHoldRecording(false);
  } else if (act === "voice-send-locked") {
    voiceHoldState = null;
    finishVoiceHoldRecording(true);
  } else if (act === "play-voice-note") {
    playVoiceMessage(btn.dataset.id);
  } else if (act === "scrub-voice-note") {
    scrubVoiceMessage(btn.dataset.id, e.clientX, btn);
  } else if (act === "cycle-voice-speed") {
    cycleVoiceSpeed(btn.dataset.id);
  } else if (act === "transcribe-voice-note") {
    e.stopPropagation();
    await transcribeVoiceMessageToEnglish(btn.dataset.id);
  } else if (act === "open-home-call") {
    const c = getContact() || appState.vault.contacts[0];
    if (c) {
      appState.selectedContactId = c.id;
      appState.screen = "chat";
      render();
      showToast(`Tap video/phone in ${c.name}'s chat to call`);
    } else {
      appState.screen = "invite";
      await generateInviteLinkAndOpen();
      render();
    }
  } else if (act === "start-call") {
    const c = getContact(btn.dataset.id);
    const kind = btn.dataset.kind;
    appState.callsPickerKind = null;
    appState.callRowActionLogId = null;
    appState.callRowActionMoreOpen = false;
    appState.callRowMoreSheetLogId = null;
    if (!c) return;
    stopRingtone();
    const desktop = isDesktopDevice();
    if (!desktop && kind === "voice" && typeof navigator !== "undefined" && navigator.audioSession) {
      try { navigator.audioSession.type = "play-and-record"; } catch {}
    }
    const callId = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      appState.callOverlay = {
        contactId: c.id,
        callId,
        kind,
        incoming: false,
        state: "ringing",
        muted: false,
        speakerOn: desktop ? true : kind === "video",
        audioRoute: desktop ? "default" : (kind === "video" ? "speaker" : "earpiece"),
        audioRoutes: [],
        routeMenuOpen: false,
        minimized: false,
        camOff: kind !== "video",
        sharing: false,
        startedAt: Date.now(),
        frameE2ee: false
      };
      renderOverlaysOnly();
      renderCallLayer();
      // Unlock audio/video element playback synchronously inside user gesture
      document.getElementById("remote-audio")?.play().catch(() => {});
      document.getElementById("remote-video")?.play().catch(() => {});
      await net.startCall(c, appState.vault.prefs, kind, callId);
      scheduleCallControlsAutoHide();
    } catch (err) {
      net.setProximitySensor(false).catch(() => {});
      appState.callOverlay = null;
      renderCallLayer();
      showToast(err.message || "Call failed (check mic/camera or peer online)");
    }
  } else if (act === "accept-call") {
    const c = getContact(appState.callOverlay?.contactId);
    if (!c) return;
    const callId = appState.callOverlay?.callId || null;
    stopRingtone();
    cancelSystemNotification(`call_${c.id}`);
    broadcastSyncOp({
      op: "call-handled",
      contactId: c.id,
      channelHash: c.channelHash,
      callId,
      action: "accepted"
    });
    try {
      const desktop = isDesktopDevice();
      if (!desktop && appState.callOverlay.kind === "voice" && typeof navigator !== "undefined" && navigator.audioSession) {
        try { navigator.audioSession.type = "play-and-record"; } catch {}
      }
      appState.callOverlay.incoming = false;
      appState.callOverlay.state = "connecting";
      appState.callOverlay.routeMenuOpen = false;
      renderCallLayer();
      document.getElementById("remote-audio")?.play().catch(() => {});
      document.getElementById("remote-video")?.play().catch(() => {});
      await net.acceptIncomingCall(c, appState.vault.prefs);
      scheduleCallControlsAutoHide();
    } catch (err) {
      showToast(err.message || "Could not accept call");
    }
  } else if (act === "decline-call" || act === "call-end") {
    const wasIncoming = Boolean(appState.callOverlay?.incoming);
    clearTimeout(callControlsAutoHideTimer);
    callControlsAutoHideTimer = null;
    const callId = appState.callOverlay?.callId || null;
    stopRingtone();
    net.setProximitySensor(false).catch(() => {});
    const c = getContact(appState.callOverlay?.contactId);
    if (c) {
      cancelSystemNotification(`call_${c.id}`);
      if (wasIncoming) {
        broadcastSyncOp({
          op: "call-handled",
          contactId: c.id,
          channelHash: c.channelHash,
          callId,
          action: "declined"
        });
      }
    }
    await net.endCall(c, { fromCalleeSibling: wasIncoming });
  } else if (act === "call-mute") {
    if (appState.callOverlay) {
      appState.callOverlay.muted = net.toggleMute();
      playMuteChime(appState.callOverlay.muted);
      renderCallLayer();
    }
  } else if (act === "call-speaker") {
    const call = appState.callOverlay;
    if (!call) return;
    const info = await net.getAvailableAudioRoutes().catch(() => null);
    const routes = info?.routes || [];
    call.audioRoutes = routes;
    if (isDesktopDevice()) {
      if (routes.length > 1) {
        call.routeMenuOpen = !call.routeMenuOpen;
        renderCallLayer();
      } else {
        const ra = document.getElementById("remote-audio");
        const rv = document.getElementById("remote-video");
        const res = await net.setAudioRoute("default", [ra, rv].filter(Boolean));
        if (!res?.supported && typeof navigator.mediaDevices?.selectAudioOutput !== "function") {
          showToast("Audio Output: System Speaker (connect Bluetooth earphones to switch)");
        }
        renderCallLayer();
      }
      return;
    }
    if (routes.length > 2 || info?.hasBluetooth) {
      call.routeMenuOpen = !call.routeMenuOpen;
      renderCallLayer();
      return;
    }
    const nextRoute = call.speakerOn ? "earpiece" : "speaker";
    call.routeChosenByUser = true;
    call.routeMenuOpen = false;
    await applyActiveCallAudioRoute(nextRoute, nextRoute);
  } else if (act === "select-call-audio-route") {
    const call = appState.callOverlay;
    if (!call) return;
    const route = btn.dataset.route;
    const kind = btn.dataset.kind || "speaker";
    if (!route) return;
    call.routeChosenByUser = true;
    call.routeMenuOpen = false;
    await applyActiveCallAudioRoute(route, kind);
  } else if (act === "call-cam") {
    if (appState.callOverlay) {
      appState.callOverlay.camOff = net.toggleCamera();
      renderCallLayer();
    }
  } else if (act === "call-flip") {
    await net.flipCamera().catch(() => showToast("Cannot switch camera"));
  } else if (act === "call-screen") {
    try {
      const sharing = await net.toggleScreenShare();
      if (appState.callOverlay) appState.callOverlay.sharing = sharing;
      renderCallLayer();
    } catch {
      showToast("Screen share cancelled");
    }
  } else if (act === "minimize-call-overlay") {
    if (appState.callOverlay) {
      appState.callOverlay.minimized = true;
      appState.callOverlay.routeMenuOpen = false;
      renderCallLayer();
    }
  } else if (act === "restore-call-overlay") {
    if (appState.callOverlay) {
      appState.callOverlay.minimized = false;
      renderCallLayer();
    }
  } else if (act === "call-e2ee-badge") {
    showToast("End-to-End Encrypted · DTLS-SRTP");
  } else if (act === "call-more-routes") {
    const call = appState.callOverlay;
    if (!call) return;
    const info = await net.getAvailableAudioRoutes().catch(() => null);
    call.audioRoutes = info?.routes || [];
    call.routeMenuOpen = !call.routeMenuOpen;
    renderCallLayer();
  }
});

let lastIsDesktop = window.innerWidth >= 768;
let baselineViewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;

function syncVisualViewport() {
  const vv = window.visualViewport;
  const h = vv ? vv.height : window.innerHeight;
  const top = vv ? vv.offsetTop : 0;
  if (h > baselineViewportHeight) baselineViewportHeight = h;
  const focusedInput = document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
  const kbdOpen = Boolean(focusedInput && (baselineViewportHeight - h > 110));

  document.documentElement.classList.toggle("keyboard-open", kbdOpen);
  if (kbdOpen) {
    document.documentElement.style.setProperty("--vv-height", `${Math.round(h)}px`);
    document.documentElement.style.setProperty("--vv-top", `${Math.max(0, Math.round(top))}px`);
    if (window.scrollY !== 0) window.scrollTo(0, 0);
    const cs = document.getElementById("chat-stream");
    if (cs) {
      requestAnimationFrame(() => {
        cs.scrollTop = cs.scrollHeight;
      });
    }
  } else {
    document.documentElement.style.removeProperty("--vv-height");
    document.documentElement.style.removeProperty("--vv-top");
  }
}

window.addEventListener("orientationchange", () => {
  setTimeout(() => {
    baselineViewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    syncVisualViewport();
  }, 250);
});

window.addEventListener("resize", () => {
  syncVisualViewport();
  const nowDesktop = window.innerWidth >= 768;
  if (appState.vault && nowDesktop !== lastIsDesktop) {
    lastIsDesktop = nowDesktop;
    render();
  }
});

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", syncVisualViewport);
  window.visualViewport.addEventListener("scroll", syncVisualViewport);
}

document.addEventListener("focusin", () => {
  setTimeout(syncVisualViewport, 60);
  setTimeout(syncVisualViewport, 280);
});

document.addEventListener("focusout", () => {
  setTimeout(syncVisualViewport, 80);
});

// Long-press (click-and-hold) and right-click message action sheet & chat row context menu
let msgLongPressTimer = null;
let msgLongPressStart = null;
let suppressNextPhotoClick = false;

let chatLongPressTimer = null;
let chatLongPressStart = null;
let chatLongPressRow = null;
let suppressNextChatOpenClick = false;
let callLongPressTimer = null;
let callLongPressStart = null;
let callLongPressRow = null;
let suppressNextCallTap = false;
let mediaTileLongPressTimer = null;
let mediaTileLongPressStart = null;
let mediaTileLongPressEl = null;

function cancelMediaTileLongPress() {
  if (mediaTileLongPressTimer) {
    clearTimeout(mediaTileLongPressTimer);
    mediaTileLongPressTimer = null;
  }
  if (mediaTileLongPressEl) {
    mediaTileLongPressEl.classList.remove("pressing");
    mediaTileLongPressEl = null;
  }
  mediaTileLongPressStart = null;
}

function cancelChatLongPress() {
  if (chatLongPressTimer) {
    clearTimeout(chatLongPressTimer);
    chatLongPressTimer = null;
  }
  if (chatLongPressRow) {
    chatLongPressRow.classList.remove("pressing");
    chatLongPressRow = null;
  }
  chatLongPressStart = null;
}

function cancelCallLongPress() {
  if (callLongPressTimer) {
    clearTimeout(callLongPressTimer);
    callLongPressTimer = null;
  }
  if (callLongPressRow) {
    callLongPressRow.classList.remove("pressing");
    callLongPressRow = null;
  }
  callLongPressStart = null;
}

function cancelMsgLongPress() {
  if (msgLongPressTimer) {
    clearTimeout(msgLongPressTimer);
    msgLongPressTimer = null;
  }
  document.querySelectorAll(".bubble.long-pressing").forEach((el) => el.classList.remove("long-pressing"));
  msgLongPressStart = null;
}

let glassPressedTargets = [];
let plusHoldTimer = null;
let plusHoldStart = null;
let suppressNextPlusClick = false;
let profileHoldTimer = null;
let profileHoldStart = null;
let suppressNextProfileClick = false;
let lastProfileNavTapAt = 0;

function cancelProfileHold() {
  if (profileHoldTimer) {
    clearTimeout(profileHoldTimer);
    profileHoldTimer = null;
  }
  profileHoldStart = null;
}

function cancelPlusHold() {
  if (plusHoldTimer) {
    clearTimeout(plusHoldTimer);
    plusHoldTimer = null;
  }
  plusHoldStart = null;
}
function clearGlassPressed() {
  for (const el of glassPressedTargets) el.classList.remove("glass-pressed");
  glassPressedTargets = [];
}

document.addEventListener("pointerdown", (e) => {
  if (window.innerWidth < 768) {
    const glassTarget = e.target.closest(".m-glass-morph-pill, .m-comp-left-btn, .m-glass-circle, .m-glass-pill");
    if (glassTarget) {
      const isComposerPill = glassTarget.classList.contains("m-glass-morph-pill") || glassTarget.id === "msg-pill";
      const curVal = document.getElementById("msg-in")?.value ?? appState.draftText ?? "";
      const suppressPillExpand = isComposerPill && (appState.audioMode || "idle") === "idle" && curVal.length > 0;
      if (!suppressPillExpand) {
        glassTarget.classList.add("glass-pressed");
        glassPressedTargets.push(glassTarget);
      }
    }
  }

  const morphBtn = e.target.closest("#pill-morph-btn");
  if (morphBtn && appState.vault && (appState.audioMode || "idle") === "idle" && (!e.button || e.button === 0)) {
    const curVal = document.getElementById("msg-in")?.value ?? appState.draftText ?? "";
    if (curVal.trim().length === 0) {
      clearTimeout(inlineVoiceHold?.timer);
      triggerHaptic("light");
      inlineVoiceHold = {
        active: true,
        startAt: Date.now(),
        locked: false,
        timer: setTimeout(() => {
          if (inlineVoiceHold && inlineVoiceHold.active && !inlineVoiceHold.locked) {
            inlineVoiceHold.locked = true;
            triggerHaptic("medium");
            showToast("Recording locked — tap stop when done");
          }
        }, 2000)
      };
      startInlineAudioRecording();
    }
  }

  const profileNavBtn = e.target.closest('[data-profile-nav="1"]');
  if (profileNavBtn && appState.vault && (!e.button || e.button === 0)) {
    cancelProfileHold();
    profileHoldStart = { x: e.clientX, y: e.clientY };
    profileHoldTimer = setTimeout(() => {
      profileHoldTimer = null;
      profileHoldStart = null;
      suppressNextProfileClick = true;
      setTimeout(() => {
        suppressNextProfileClick = false;
      }, 500);
      triggerHaptic("heavy");
      appState.accountSwitcherOpen = true;
      renderOverlaysOnly();
    }, 390);
  }

  const plusHoldBtn = e.target.closest('[data-act="composer-left"]');
  if (plusHoldBtn && appState.audioMode === "idle" && (!e.button || e.button === 0)) {
    cancelPlusHold();
    plusHoldStart = { x: e.clientX, y: e.clientY };
    plusHoldTimer = setTimeout(() => {
      plusHoldTimer = null;
      plusHoldStart = null;
      suppressNextPlusClick = true;
      setTimeout(() => {
        suppressNextPlusClick = false;
      }, 500);
      triggerHaptic("medium");
      clearGlassPressed();
      openMobileNativeGallery({ singlePick: false, expanded: false });
    }, 380);
  }

  if (appState.vault) {
    const peerRow = e.target.closest(".peer-row[data-id]");
    if (peerRow && !appState.chatListSelectMode && (window.innerWidth < 768 || e.pointerType === "touch") && !e.target.closest(".peer-row-chevron") && (!e.button || e.button === 0)) {
      cancelChatLongPress();
      chatLongPressRow = peerRow;
      peerRow.classList.add("pressing");
      chatLongPressStart = { x: e.clientX, y: e.clientY };
      const contactId = peerRow.dataset.id;
      const startX = e.clientX;
      chatLongPressTimer = setTimeout(() => {
        const rowRef = chatLongPressRow || peerRow;
        const rect = rowRef.getBoundingClientRect();
        cancelChatLongPress();
        suppressNextChatOpenClick = true;
        setTimeout(() => {
          suppressNextChatOpenClick = false;
        }, 500);
        triggerHaptic("heavy");
        if (window.innerWidth < 768) {
          appState.chatRowMoreSheetId = contactId;
          renderOverlaysOnly();
        } else {
          const menuX = Math.max(12, Math.min(startX - 40, window.innerWidth - 234));
          const menuY = rect.bottom + 340 > window.innerHeight ? Math.max(12, rect.top - 10) : rect.bottom + 6;
          openChatContextMenu(contactId, menuX, menuY);
        }
      }, 420);
      return;
    }

    const callRow = e.target.closest(".m-call-row[data-log-id]");
    if (callRow && window.innerWidth < 768 && !e.target.closest(".m-call-info-icon-btn") && (!e.button || e.button === 0)) {
      cancelCallLongPress();
      callLongPressRow = callRow;
      callRow.classList.add("pressing");
      callLongPressStart = { x: e.clientX, y: e.clientY };
      const logId = callRow.dataset.logId;
      callLongPressTimer = setTimeout(() => {
        cancelCallLongPress();
        suppressNextCallTap = true;
        setTimeout(() => {
          suppressNextCallTap = false;
        }, 500);
        triggerHaptic("heavy");
        appState.callRowActionLogId = logId;
        appState.callRowActionMoreOpen = false;
        renderOverlaysOnly();
      }, 420);
      return;
    }

    const mediaTile = e.target.closest(".m-media-tile[data-id]");
    if (mediaTile && (!e.button || e.button === 0)) {
      cancelMediaTileLongPress();
      mediaTileLongPressEl = mediaTile;
      mediaTile.classList.add("pressing");
      mediaTileLongPressStart = { x: e.clientX, y: e.clientY };
      const msgId = mediaTile.dataset.id;
      const cid = appState.contactInfoId || appState.selectedContactId;
      mediaTileLongPressTimer = setTimeout(() => {
        cancelMediaTileLongPress();
        suppressNextPhotoClick = true;
        setTimeout(() => {
          suppressNextPhotoClick = false;
        }, 500);
        triggerHaptic("medium");
        appState.mediaTileMenu = { msgId, contactId: cid };
        renderOverlaysOnly();
      }, 380);
      return;
    }
  }

  const bubble = e.target.closest(".bubble[data-msg-id]");
  if (!bubble || e.target.closest("a, audio, [data-act='play-voice-note'], [data-act='scrub-voice-note'], [data-act='cycle-voice-speed']") || appState.msgSelectMode) return;
  if (bubble.classList.contains("is-text-selecting") || appState.selectingMsgTextId === bubble.dataset.msgId) return;
  if (e.button && e.button !== 0) return;
  cancelMsgLongPress();
  const msgId = bubble.dataset.msgId;
  bubble.classList.add("long-pressing");
  msgLongPressStart = { x: e.clientX, y: e.clientY };
  msgLongPressTimer = setTimeout(() => {
    const rect = bubble.getBoundingClientRect();
    const isMeBubble = bubble.classList.contains("me");
    msgLongPressTimer = null;
    msgLongPressStart = null;
    bubble.classList.remove("long-pressing");
    suppressNextPhotoClick = true;
    setTimeout(() => {
      suppressNextPhotoClick = false;
    }, 350);
    triggerHaptic("medium");
    appState.msgActionModalId = msgId;
    appState.msgActionMoreOpen = false;
    appState.msgActionAnchor = {
      top: rect.top,
      left: rect.left,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
      me: isMeBubble
    };
    appState.activeMsgId = null;
    renderOverlaysOnly();
  }, 420);
});

document.addEventListener("pointermove", (e) => {
  if (voiceHoldState && voiceHoldState.active && !voiceHoldState.locked) {
    const dx = e.clientX - voiceHoldState.startX;
    const clampedDx = Math.max(-68, Math.min(0, dx));
    const orb = document.getElementById("voice-hold-orb");
    if (orb) orb.style.transform = `translateX(${clampedDx}px)`;
    const lockPill = document.getElementById("voice-lock-pill");
    const armed = dx <= -32;
    if (lockPill) lockPill.classList.toggle("armed", armed);
    appState.voiceSlideArmed = armed;
    if (dx <= -54) {
      voiceHoldState.locked = true;
      appState.voiceLocked = true;
      appState.voiceSlideArmed = false;
      triggerHaptic("light");
      updateVoiceComposerDom();
    }
    return;
  }

  if (profileHoldTimer && profileHoldStart) {
    if (Math.hypot(e.clientX - profileHoldStart.x, e.clientY - profileHoldStart.y) > 12) {
      cancelProfileHold();
    }
  }
  if (plusHoldTimer && plusHoldStart) {
    if (Math.hypot(e.clientX - plusHoldStart.x, e.clientY - plusHoldStart.y) > 12) {
      cancelPlusHold();
    }
  }
  if (chatLongPressTimer && chatLongPressStart) {
    if (Math.hypot(e.clientX - chatLongPressStart.x, e.clientY - chatLongPressStart.y) > 10) {
      cancelChatLongPress();
    }
  }
  if (callLongPressTimer && callLongPressStart) {
    if (Math.hypot(e.clientX - callLongPressStart.x, e.clientY - callLongPressStart.y) > 10) {
      cancelCallLongPress();
    }
  }
  if (mediaTileLongPressTimer && mediaTileLongPressStart) {
    if (Math.hypot(e.clientX - mediaTileLongPressStart.x, e.clientY - mediaTileLongPressStart.y) > 10) {
      cancelMediaTileLongPress();
    }
  }
  if (!msgLongPressTimer || !msgLongPressStart) return;
  if (Math.hypot(e.clientX - msgLongPressStart.x, e.clientY - msgLongPressStart.y) > 10) {
    cancelMsgLongPress();
  }
});

function handleVoicePointerEnd() {
  if (inlineVoiceHold && inlineVoiceHold.active) {
    clearTimeout(inlineVoiceHold.timer);
    const wasLocked = inlineVoiceHold.locked;
    inlineVoiceHold = null;
    suppressNextPillMorphClickUntil = Date.now() + 360;
    if (!wasLocked) {
      if (appState.audioMode === "recording") {
        stopInlineAudioRecording(false);
      } else {
        pendingInlineStopAfterStart = true;
      }
    }
  }
  if (voiceHoldState && voiceHoldState.active) {
    const wasLocked = voiceHoldState.locked;
    const heldMs = Date.now() - voiceHoldState.startAt;
    voiceHoldState = null;
    if (!wasLocked) {
      if (heldMs < 320) {
        finishVoiceHoldRecording(false);
        showToast("Hold mic to record, slide left to lock");
      } else {
        finishVoiceHoldRecording(true);
      }
    }
  }
}

document.addEventListener("pointerup", () => {
  clearGlassPressed();
  cancelProfileHold();
  cancelPlusHold();
  handleVoicePointerEnd();
  cancelChatLongPress();
  cancelCallLongPress();
  cancelMediaTileLongPress();
  cancelMsgLongPress();
});
document.addEventListener("pointercancel", () => {
  clearGlassPressed();
  cancelProfileHold();
  cancelPlusHold();
  handleVoicePointerEnd();
  cancelChatLongPress();
  cancelCallLongPress();
  cancelMediaTileLongPress();
  cancelMsgLongPress();
});
document.addEventListener("touchend", () => {
  clearGlassPressed();
  cancelMediaTileLongPress();
  if (voiceHoldState?.active || inlineVoiceHold?.active) handleVoicePointerEnd();
});
document.addEventListener("touchcancel", () => {
  clearGlassPressed();
  cancelMediaTileLongPress();
  if (voiceHoldState?.active || inlineVoiceHold?.active) handleVoicePointerEnd();
});

document.addEventListener("contextmenu", (e) => {
  cancelChatLongPress();
  cancelMediaTileLongPress();
  const mediaTile = e.target.closest(".m-media-tile[data-id]");
  if (mediaTile && appState.vault) {
    e.preventDefault();
    triggerHaptic("medium");
    appState.mediaTileMenu = { msgId: mediaTile.dataset.id, contactId: appState.contactInfoId || appState.selectedContactId };
    renderOverlaysOnly();
    return;
  }
  const bubble = e.target.closest(".bubble[data-msg-id]");
  if (!bubble || e.target.closest("a, audio")) {
    if (window.innerWidth < 768 && !e.target.closest("input, textarea")) e.preventDefault();
    return;
  }
  e.preventDefault();
  cancelMsgLongPress();
});

// Left-edge-only swipe-back gesture + Mobile swipe-right-on-message + Chat & Call row horizontal swipes
const MOBILE_HOME_TABS = ["calls", "home", "us", "settings"];
let swipeBackState = null;
let homeTabSwipeState = null;
let lightboxSwipeState = null;
let lbPinchState = null;
let lbPanState = null;
let lbMousePanState = null;
const lbZoom = { scale: 1, tx: 0, ty: 0 };
let msgReplySwipeState = null;
let listSwipeState = null;
let openSwipeRowEl = null;
const SWIPE_BACK_EDGE_PX = 44;
let suppressNextLightboxStageClickUntil = 0;

function getActiveLbMediaEl() {
  const idx = appState.mediaLightbox?.index || 0;
  return document.querySelector(`#wa-lb-track .wa-lb-slide[data-idx="${idx}"] .wa-lb-media-wrap`);
}

function clampLbZoomPan(wrap, scale, tx, ty) {
  const stage = document.getElementById("media-lightbox-stage");
  const sw = stage?.clientWidth || window.innerWidth || 390;
  const sh = stage?.clientHeight || window.innerHeight || 720;
  const mediaEl = wrap?.querySelector(".wa-lb-media");
  const natW = Number(mediaEl?.naturalWidth || mediaEl?.videoWidth || 0);
  const natH = Number(mediaEl?.naturalHeight || mediaEl?.videoHeight || 0);
  let fittedW = sw;
  let fittedH = sh;
  if (natW > 0 && natH > 0) {
    const ratio = Math.min(sw / natW, sh / natH);
    fittedW = natW * ratio;
    fittedH = natH * ratio;
  }
  const maxTx = Math.max(0, (fittedW * scale - sw) / 2);
  const maxTy = Math.max(0, (fittedH * scale - sh) / 2);
  return {
    tx: Math.max(-maxTx, Math.min(maxTx, tx)),
    ty: Math.max(-maxTy, Math.min(maxTy, ty))
  };
}

function applyLbZoomDom(animate = false) {
  const wrap = getActiveLbMediaEl();
  if (!wrap) return;
  wrap.style.transition = animate ? "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
  if (lbZoom.scale <= 1.005) {
    wrap.style.transform = "";
  } else {
    wrap.style.transform = `translate3d(${lbZoom.tx.toFixed(1)}px, ${lbZoom.ty.toFixed(1)}px, 0) scale(${lbZoom.scale.toFixed(4)})`;
  }
}

function resetLbZoom(animate = false) {
  lbPinchState = null;
  lbPanState = null;
  lbMousePanState = null;
  lbZoom.scale = 1;
  lbZoom.tx = 0;
  lbZoom.ty = 0;
  document.querySelectorAll("#wa-lb-track .wa-lb-media-wrap").forEach((wrap) => {
    wrap.style.transition = animate ? "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)" : "";
    wrap.style.transform = "";
  });
}

function switchMobileHomeTab(nextTab, dir = 1) {
  if (!nextTab) return;
  appState.mobileTabAnim = dir >= 0 ? "next" : "prev";
  if (nextTab === "us") {
    if (!(appState.screen === "us" && appState.usUnlocked)) {
      openUsSectionWithAuth("open");
    }
    return;
  }
  if (appState.usUnlocked || appState.screen === "us") {
    appState.usUnlocked = false;
    appState.usSettingsOpen = false;
    appState.usShowForm = "";
    clearChatLockIdleTimer();
  }
  appState.chatsMoreMenuOpen = false;
  appState.callsMoreMenuOpen = false;
  appState.chatListSelectMode = false;
  appState.selectedChatIds = [];
  appState.callInfoContactId = null;
  appState.callInfoName = "";
  appState.screen = nextTab;
  if (nextTab === "home" || nextTab === "calls" || nextTab === "settings") {
    appState.railTab = nextTab;
  }
  appState.activeMsgId = null;
  render();
}

document.addEventListener("click", (e) => {
  if (
    appState.selectingMsgTextId &&
    !e.target.closest(".bubble.is-text-selecting, [data-act='select-msg-text']") &&
    Date.now() - msgSelectionChangedAt > 280
  ) {
    clearSelectingMsgText();
  }
  if (appState.callOverlay && appState.callOverlay.kind === "video" && !appState.callOverlay.incoming && !appState.callOverlay.minimized) {
    const callBox = e.target.closest("#call-overlay-box");
    if (callBox) {
      const onControls = Boolean(e.target.closest(".call-dock-card, .call-top-bar, #call-route-popover-slot, #call-pip-box, button, a"));
      if (onControls) {
        appState.callOverlay.controlsHidden = false;
        syncCallControlsHiddenDom();
        scheduleCallControlsAutoHide();
      } else {
        appState.callOverlay.controlsHidden = !appState.callOverlay.controlsHidden;
        syncCallControlsHiddenDom();
        if (!appState.callOverlay.controlsHidden) {
          scheduleCallControlsAutoHide();
        } else {
          clearTimeout(callControlsAutoHideTimer);
          callControlsAutoHideTimer = null;
        }
      }
    }
  }
  if (!appState.mediaLightbox) return;
  if (appState.mediaLightbox.menuOpen) {
    if (!e.target.closest(".wa-lb-menu, [data-act='toggle-lightbox-menu']")) {
      appState.mediaLightbox.menuOpen = false;
      document.getElementById("wa-lb-menu-slot")?.remove();
      return;
    }
  }
  if (Date.now() < suppressNextLightboxStageClickUntil) return;
  const stage = e.target.closest("#media-lightbox-stage");
  if (!stage) return;
  if (e.target.closest(".wa-lb-arrow, #wa-lb-center-play, .wa-lb-topbar, .wa-lb-menu, .wa-lb-bottom, button, a, input")) return;
  toggleLightboxChrome();
});

function closeOpenSwipeRow(animate = true) {
  const shell = openSwipeRowEl;
  openSwipeRowEl = null;
  if (!shell) return;
  const fg = shell.querySelector(".peer-row, .m-call-row");
  const leftTray = shell.querySelector(".m-chat-swipe-left");
  const rightTray = shell.querySelector(".m-chat-swipe-right");
  shell.dataset.swipeOpen = "";
  shell.classList.remove("swipe-open-left", "swipe-open-right", "swipe-full-left", "swipe-full-right");
  if (leftTray) leftTray.style.width = "";
  if (rightTray) rightTray.style.width = "";
  if (fg) {
    fg.style.transition = animate ? "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)" : "";
    fg.style.transform = "";
    if (animate) {
      setTimeout(() => {
        if (fg.style) fg.style.transition = "";
      }, 290);
    }
  }
}

function setListSwipeVisual(st, tx) {
  st.curOffset = tx;
  st.fg.style.transform = `translate3d(${tx}px, 0, 0)`;
  st.shell.classList.toggle("swipe-open-left", tx > 2);
  st.shell.classList.toggle("swipe-open-right", tx < -2);
  if (st.type === "chat") {
    const leftTray = st.leftTray || (st.leftTray = st.shell.querySelector(".m-chat-swipe-left"));
    const rightTray = st.rightTray || (st.rightTray = st.shell.querySelector(".m-chat-swipe-right"));
    if (leftTray) leftTray.style.width = tx > 0 ? `${Math.max(148, Math.round(tx))}px` : "";
    if (rightTray) rightTray.style.width = tx < 0 ? `${Math.max(148, Math.round(-tx))}px` : "";
    const fullLeft = tx >= st.fullThresh;
    const fullRight = tx <= -st.fullThresh;
    if (fullLeft !== st.fullLeft || fullRight !== st.fullRight) {
      if ((fullLeft || fullRight) && !st.fullLeft && !st.fullRight) {
        triggerHaptic("medium");
      }
      st.fullLeft = fullLeft;
      st.fullRight = fullRight;
      st.shell.classList.toggle("swipe-full-left", fullLeft);
      st.shell.classList.toggle("swipe-full-right", fullRight);
    }
  }
}

function isHorizScrollableAncestor(el) {
  let cur = el;
  while (cur && cur !== document.body) {
    const st = getComputedStyle(cur);
    if ((st.overflowX === "auto" || st.overflowX === "scroll") && cur.scrollWidth > cur.clientWidth + 4) {
      return true;
    }
    cur = cur.parentElement;
  }
  return false;
}

function getSwipeTargetEl() {
  return (
    document.querySelector(".photo-lightbox") ||
    document.querySelector(".settings-modal-card") ||
    document.querySelector(".modal-card") ||
    document.querySelector(".main-pane")
  );
}

function resetSwipeVisual(el, animate = true, underlay = null) {
  if (el) {
    el.style.transition = animate ? "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)" : "";
    el.style.transform = "";
    if (animate) {
      setTimeout(() => {
        if (el.style) el.style.transition = "";
      }, 250);
    }
  }
  const ul = underlay || document.getElementById("m-swipe-underlay");
  if (ul) {
    ul.style.transition = animate ? "filter 0.22s ease, transform 0.22s ease, opacity 0.2s ease" : "";
    ul.style.filter = "";
    ul.style.transform = "";
    ul.style.opacity = "";
    if (animate) {
      setTimeout(() => {
        ul.classList.remove("visible");
        ul.style.transition = "";
      }, 230);
    } else {
      ul.classList.remove("visible");
    }
  }
}

function resetMsgReplySwipeVisual(st, animate = true) {
  if (!st) return;
  if (st.col) {
    st.col.style.transition = animate ? "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)" : "";
    st.col.style.transform = "";
    if (animate) {
      setTimeout(() => {
        if (st.col?.style) st.col.style.transition = "";
      }, 250);
    }
  }
  if (st.badge) {
    st.badge.classList.remove("ready");
    st.badge.style.transition = animate ? "opacity 0.18s ease, transform 0.2s ease" : "";
    st.badge.style.opacity = "";
    st.badge.style.transform = "";
  }
}

document.addEventListener(
  "touchstart",
  (e) => {
    msgReplySwipeState = null;
    swipeBackState = null;
    homeTabSwipeState = null;
    lightboxSwipeState = null;
    listSwipeState = null;
    const target = e.target;

    if (
      e.touches.length === 2 &&
      appState.mediaLightbox &&
      target.closest("#media-lightbox-stage") &&
      !voiceHoldState?.active &&
      !appState.recordingVoice
    ) {
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const stage = document.getElementById("media-lightbox-stage");
      const rect = stage?.getBoundingClientRect();
      const midX = (t0.clientX + t1.clientX) / 2 - (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
      const midY = (t0.clientY + t1.clientY) / 2 - (rect ? rect.top + rect.height / 2 : window.innerHeight / 2);
      lbPanState = null;
      lbPinchState = {
        startDist: Math.max(12, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY)),
        midX,
        midY,
        startScale: lbZoom.scale,
        startTx: lbZoom.tx,
        startTy: lbZoom.ty,
        wrap: getActiveLbMediaEl(),
        rect
      };
      return;
    }

    if (e.touches.length !== 1 || voiceHoldState?.active || appState.recordingVoice) {
      return;
    }
    lbPinchState = null;
    lbPanState = null;
    if (target.closest('input, textarea, select, [type="range"], #editor-draw-canvas, .pip-box, [data-act="voice-hold-btn"], #voice-hold-orb, .m-voice-rec-bar, .m-voice-live-strip')) {
      return;
    }
    const t = e.touches[0];

    if (appState.mediaLightbox && target.closest("#media-lightbox-stage") && !target.closest(".wa-lb-arrow, #wa-lb-center-play")) {
      if (lbZoom.scale > 1.03) {
        lbPanState = {
          startX: t.clientX,
          startY: t.clientY,
          baseTx: lbZoom.tx,
          baseTy: lbZoom.ty,
          wrap: getActiveLbMediaEl(),
          moved: false
        };
        return;
      }
      const stage = document.getElementById("media-lightbox-stage");
      const track = document.getElementById("wa-lb-track");
      const bg = document.getElementById("wa-lb-bg");
      const topbar = document.querySelector(".wa-lb-topbar");
      const bottom = document.querySelector(".wa-lb-bottom");
      const appEl = document.getElementById("app");
      const w = stage?.clientWidth || window.innerWidth || 390;
      const curIdx = appState.mediaLightbox.index || 0;
      lightboxSwipeState = {
        startX: t.clientX,
        startY: t.clientY,
        startAt: Date.now(),
        locked: false,
        mode: null,
        dx: 0,
        dy: 0,
        effDx: 0,
        stride: w,
        baseX: -(curIdx * w),
        stage,
        track,
        bg,
        topbar,
        bottom,
        appEl
      };
      return;
    }

    // Edge-only swipe-right from very left edge to navigate back smoothly
    if (t.clientX <= SWIPE_BACK_EDGE_PX && canNavigateBack() && !getMobileBottomTabKey()) {
      swipeBackState = {
        startX: t.clientX,
        startY: t.clientY,
        startAt: Date.now(),
        locked: false,
        dx: 0,
        el: getSwipeTargetEl(),
        underlay: document.getElementById("m-swipe-underlay")
      };
      return;
    }

    // Mobile Chats & Calls horizontal row swipes
    if (window.innerWidth < 768 && appState.vault && !appState.chatListSelectMode && !appState.callOverlay) {
      const chatShell = target.closest(".m-swipe-row-shell[data-swipe-chat-id]");
      const callShell = target.closest(".m-call-swipe-shell[data-swipe-call-id]");
      const shell = chatShell || callShell;
      if (shell && !target.closest(".m-chat-swipe-left, .m-chat-swipe-right, .m-call-swipe-right, .m-call-info-icon-btn")) {
        if (openSwipeRowEl && openSwipeRowEl !== shell) {
          closeOpenSwipeRow(true);
        }
        const fg = shell.querySelector(".peer-row, .m-call-row");
        if (fg) {
          const openSide = shell.dataset.swipeOpen || "";
          const baseOffset = openSide === "left" ? 148 : openSide === "right" ? (chatShell ? -148 : -114) : 0;
          const rowW = Math.max(260, shell.getBoundingClientRect().width || window.innerWidth);
          listSwipeState = {
            type: chatShell ? "chat" : "call",
            id: chatShell ? chatShell.dataset.swipeChatId : callShell.dataset.swipeCallId,
            shell,
            fg,
            startX: t.clientX,
            startY: t.clientY,
            baseOffset,
            curOffset: baseOffset,
            rowW,
            fullThresh: Math.max(196, rowW * 0.56),
            fullLeft: false,
            fullRight: false,
            locked: false
          };
          return;
        }
      }
    }

    // Mobile swipe-right on any message row to reply
    if (
      window.innerWidth < 768 &&
      appState.screen === "chat" &&
      !appState.msgSelectMode &&
      !appState.msgActionModalId &&
      !appState.attachOpen &&
      !appState.gallerySheetOpen &&
      !appState.camUi.open &&
      !target.closest("a, audio")
    ) {
      const row = target.closest(".bubble-row[data-row-id]:not(.system)");
      const col = row?.querySelector(".bubble-col");
      const msg = row ? getMsgs().find((x) => x.id === row.dataset.rowId) : null;
      if (row && col && msg && !msg.deleted && appState.selectingMsgTextId !== row.dataset.rowId && !target.closest(".bubble.is-text-selecting") && !isHorizScrollableAncestor(target)) {
        msgReplySwipeState = {
          row,
          col,
          badge: row.querySelector(".m-swipe-reply-badge"),
          msgId: row.dataset.rowId,
          startX: t.clientX,
          startY: t.clientY,
          locked: false,
          triggered: false,
          shift: 0
        };
      }
    }

    // Mobile Homescreen horizontal swipe across Calls <-> Chats <-> Us <-> Profile
    // Blocked whenever touch starts on a chat row or call row so item swipes remain isolated
    const activeTabKey = window.innerWidth < 768 ? getMobileBottomTabKey() : null;
    if (
      activeTabKey &&
      appState.vault &&
      !appState.callOverlay &&
      !appState.mediaLightbox &&
      !appState.lockScreen &&
      !appState.passcodeModal &&
      !appState.gallerySheetOpen &&
      !appState.camUi.open &&
      !appState.usSettingsOpen &&
      !appState.usShowForm &&
      !target.closest('.m-swipe-row-shell, .peer-row, .peer-row-wrap, .m-call-swipe-shell, .m-call-row, [data-swipe-chat-id], [data-swipe-call-id], .m-nav-pill-shell, .bottom-nav-wrap, .m-top-dots-menu, input, textarea, select, [type="range"]') &&
      !isHorizScrollableAncestor(target)
    ) {
      const vp = document.getElementById("m-tab-viewport");
      if (vp) {
        homeTabSwipeState = {
          tabKey: activeTabKey,
          idx: MOBILE_HOME_TABS.indexOf(activeTabKey),
          startX: t.clientX,
          startY: t.clientY,
          startAt: Date.now(),
          locked: false,
          dx: 0,
          vp
        };
      }
    }
  },
  { passive: true }
);

document.addEventListener(
  "touchmove",
  (e) => {
    if (lbPinchState && e.touches.length >= 2) {
      if (e.cancelable) e.preventDefault();
      const st = lbPinchState;
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const curDist = Math.max(12, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
      const nextScale = Math.max(1, Math.min(4.5, st.startScale * (curDist / st.startDist)));
      const factor = nextScale / st.startScale;
      const curMidX = (t0.clientX + t1.clientX) / 2 - (st.rect ? st.rect.left + st.rect.width / 2 : window.innerWidth / 2);
      const curMidY = (t0.clientY + t1.clientY) / 2 - (st.rect ? st.rect.top + st.rect.height / 2 : window.innerHeight / 2);
      const rawTx = st.startTx * factor + (curMidX - st.midX * factor);
      const rawTy = st.startTy * factor + (curMidY - st.midY * factor);
      const clamped = clampLbZoomPan(st.wrap, nextScale, rawTx, rawTy);
      lbZoom.scale = nextScale;
      lbZoom.tx = clamped.tx;
      lbZoom.ty = clamped.ty;
      applyLbZoomDom(false);
      return;
    }
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (lbPanState) {
      if (e.cancelable) e.preventDefault();
      const st = lbPanState;
      const dx = t.clientX - st.startX;
      const dy = t.clientY - st.startY;
      if (Math.hypot(dx, dy) >= 5) st.moved = true;
      const clamped = clampLbZoomPan(st.wrap, lbZoom.scale, st.baseTx + dx, st.baseTy + dy);
      lbZoom.tx = clamped.tx;
      lbZoom.ty = clamped.ty;
      applyLbZoomDom(false);
      return;
    }

    if (listSwipeState) {
      const st = listSwipeState;
      const dx = t.clientX - st.startX;
      const dy = t.clientY - st.startY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      if (!st.locked) {
        if (absDy > 14 && absDy > absDx) {
          listSwipeState = null;
          return;
        }
        if (absDx > 10 && absDx > absDy * 1.25) {
          st.locked = true;
          cancelChatLongPress();
          cancelCallLongPress();
          st.fg.style.transition = "none";
        } else {
          return;
        }
      }
      let nextX = st.baseOffset + dx;
      if (st.type === "call") {
        nextX = Math.max(-132, Math.min(0, nextX));
      } else {
        const limit = st.rowW * 0.9;
        nextX = Math.max(-limit, Math.min(limit, nextX));
      }
      setListSwipeVisual(st, nextX);
      return;
    }

    if (msgReplySwipeState) {
      const st = msgReplySwipeState;
      const dx = t.clientX - st.startX;
      const dy = t.clientY - st.startY;
      const absDy = Math.abs(dy);
      if (!st.locked) {
        if (absDy > 14 || dx < -10) {
          msgReplySwipeState = null;
          return;
        }
        if (dx > 12 && dx > absDy * 1.45) {
          st.locked = true;
          cancelMsgLongPress();
          if (st.col) st.col.style.transition = "none";
          if (st.badge) st.badge.style.transition = "none";
        } else {
          return;
        }
      }
      const shift = Math.max(0, Math.min(68, dx * 0.62));
      st.shift = shift;
      if (st.col) st.col.style.transform = `translate3d(${shift}px, 0, 0)`;
      if (st.badge) {
        const prog = Math.min(1, shift / 42);
        st.badge.style.opacity = String(prog);
        st.badge.style.transform = `translate3d(${Math.round(-12 + prog * 16)}px, -50%, 0) scale(${(0.65 + prog * 0.35).toFixed(2)})`;
        if (shift >= 42 && !st.triggered) {
          st.triggered = true;
          st.badge.classList.add("ready");
          triggerHaptic("light");
        } else if (shift < 36 && st.triggered) {
          st.triggered = false;
          st.badge.classList.remove("ready");
        }
      }
      return;
    }

    if (lightboxSwipeState) {
      const st = lightboxSwipeState;
      const dx = t.clientX - st.startX;
      const dy = t.clientY - st.startY;
      st.dx = dx;
      st.dy = dy;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      if (!st.locked) {
        if (dy > 10 && dy > absDx * 1.15) {
          st.locked = true;
          st.mode = "down";
          if (st.stage) {
            st.stage.style.transition = "none";
            st.stage.style.transformOrigin = "center center";
          }
          if (st.bg) st.bg.style.transition = "none";
          if (st.topbar) st.topbar.style.transition = "none";
          if (st.bottom) st.bottom.style.transition = "none";
          if (st.appEl) st.appEl.style.transition = "none";
        } else if (dy < -18 && absDy > absDx) {
          lightboxSwipeState = null;
          return;
        } else if (absDx > 10 && absDx > absDy * 1.15) {
          st.locked = true;
          st.mode = "x";
          if (st.track) st.track.style.transition = "none";
        } else {
          return;
        }
      }
      if (st.mode === "down") {
        const dyClamped = Math.max(0, dy);
        const p = Math.min(1, dyClamped / 240);
        const scale = Math.max(0.54, 1 - p * 0.42);
        const tx = dx * 0.52;
        if (st.stage) {
          st.stage.style.transform = `translate3d(${Math.round(tx)}px, ${Math.round(dyClamped)}px, 0) scale(${scale.toFixed(4)})`;
          st.stage.style.borderRadius = `${Math.round(p * 18)}px`;
        }
        if (st.bg) st.bg.style.opacity = String(Math.max(0, 1 - p * 0.88).toFixed(3));
        const chromeOp = String(Math.max(0, 1 - p * 2.6).toFixed(3));
        if (st.topbar) st.topbar.style.opacity = chromeOp;
        if (st.bottom) st.bottom.style.opacity = chromeOp;
        if (st.appEl) st.appEl.style.filter = `blur(${Math.max(5, Math.round(16 - p * 7))}px)`;
        return;
      }
      const lb = appState.mediaLightbox;
      let effDx = dx;
      if (lb) {
        if ((lb.index <= 0 && dx > 0) || (lb.index >= (lb.items?.length || 1) - 1 && dx < 0)) {
          effDx = dx * 0.28;
        }
      }
      st.effDx = effDx;
      if (st.track) {
        st.track.style.transform = `translate3d(${Math.round(st.baseX + effDx)}px, 0, 0)`;
      }
      return;
    }

    if (homeTabSwipeState) {
      const st = homeTabSwipeState;
      const dx = t.clientX - st.startX;
      const dy = t.clientY - st.startY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      if (!st.locked) {
        if (absDy > 14 && absDy > absDx) {
          homeTabSwipeState = null;
          return;
        }
        if (absDx > 12 && absDx > absDy * 1.25) {
          st.locked = true;
          cancelChatLongPress();
          cancelCallLongPress();
          st.vp.classList.remove("m-tab-slide-next", "m-tab-slide-prev");
          st.vp.style.transition = "none";
        } else {
          return;
        }
      }
      const atStart = st.idx <= 0 && dx > 0;
      const atEnd = st.idx >= MOBILE_HOME_TABS.length - 1 && dx < 0;
      const effDx = atStart || atEnd ? dx * 0.22 : dx * 0.55;
      st.dx = dx;
      st.vp.style.transform = `translate3d(${Math.round(effDx)}px, 0, 0)`;
      return;
    }

    if (!swipeBackState) return;
    const dx = t.clientX - swipeBackState.startX;
    const dy = t.clientY - swipeBackState.startY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (!swipeBackState.locked) {
      if (absDy > 18 && absDy > absDx) {
        swipeBackState = null;
        return;
      }
      if (dx > 14 && dx > absDy * 1.25) {
        swipeBackState.locked = true;
        cancelChatLongPress();
        cancelMsgLongPress();
        if (swipeBackState.el) {
          swipeBackState.el.classList.remove("m-anim-push");
          swipeBackState.el.style.animation = "none";
          swipeBackState.el.style.willChange = "transform";
          swipeBackState.el.style.transition = "none";
        }
        if (swipeBackState.underlay) {
          swipeBackState.underlay.classList.add("visible");
          swipeBackState.underlay.style.transition = "none";
          void swipeBackState.underlay.offsetWidth;
        }
      } else {
        return;
      }
    }

    const w = window.innerWidth || 390;
    const shifted = Math.max(0, Math.min(w, dx));
    swipeBackState.dx = shifted;
    if (swipeBackState.el) {
      swipeBackState.el.style.transform = `translate3d(${shifted}px, 0, 0)`;
    }
    if (swipeBackState.underlay) {
      const p = Math.max(0, Math.min(1, shifted / w));
      const blurPx = (12 * (1 - p)).toFixed(2);
      const scaleVal = (0.96 + 0.04 * p).toFixed(4);
      swipeBackState.underlay.style.filter = `blur(${blurPx}px)`;
      swipeBackState.underlay.style.transform = `scale(${scaleVal})`;
      swipeBackState.underlay.style.opacity = String(0.55 + 0.45 * p);
    }
  },
  { passive: false }
);

document.addEventListener(
  "touchend",
  async (e) => {
    if (lbPinchState) {
      if (e.touches.length < 2) {
        lbPinchState = null;
        if (lbZoom.scale <= 1.06) {
          resetLbZoom(true);
        } else {
          const clamped = clampLbZoomPan(getActiveLbMediaEl(), lbZoom.scale, lbZoom.tx, lbZoom.ty);
          lbZoom.tx = clamped.tx;
          lbZoom.ty = clamped.ty;
          applyLbZoomDom(true);
          if (e.touches.length === 1) {
            lbPanState = {
              startX: e.touches[0].clientX,
              startY: e.touches[0].clientY,
              baseTx: lbZoom.tx,
              baseTy: lbZoom.ty,
              wrap: getActiveLbMediaEl(),
              moved: true
            };
          }
        }
        suppressNextLightboxStageClickUntil = Date.now() + 360;
      }
      return;
    }
    if (lbPanState) {
      const st = lbPanState;
      lbPanState = null;
      if (!st.moved) {
        suppressNextLightboxStageClickUntil = Date.now() + 380;
        toggleLightboxChrome();
      } else {
        suppressNextLightboxStageClickUntil = Date.now() + 320;
      }
      return;
    }
    if (listSwipeState) {
      const st = listSwipeState;
      listSwipeState = null;
      if (!st.locked) return;
      if (st.type === "chat") {
        suppressNextChatOpenClick = true;
        setTimeout(() => { suppressNextChatOpenClick = false; }, 280);
      } else {
        suppressNextCallTap = true;
        setTimeout(() => { suppressNextCallTap = false; }, 280);
      }

      if (st.type === "chat" && st.fullLeft) {
        openSwipeRowEl = st.shell;
        closeOpenSwipeRow(true);
        const c = getContact(st.id);
        const cur = appState.unreadByContact[st.id] || 0;
        const nextUnread = cur > 0 ? 0 : 1;
        appState.unreadByContact[st.id] = nextUnread;
        syncAppBadge();
        if (c) broadcastSyncOp({ op: "chat-unread-set", contactId: c.id, channelHash: c.channelHash, unread: nextUnread });
        setTimeout(() => render(), 180);
        return;
      }

      if (st.type === "chat" && st.fullRight) {
        st.fg.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)";
        st.fg.style.transform = `translate3d(-${st.rowW}px, 0, 0)`;
        st.shell.style.transition = "opacity 0.22s ease, max-height 0.24s ease";
        st.shell.style.opacity = "0";
        const c = getContact(st.id);
        openSwipeRowEl = null;
        if (c) {
          c.archived = !c.archived;
          await persistVault();
          broadcastSyncOp({ op: "contact-upsert", contact: stripContactForSync(c) });
          setTimeout(() => {
            render();
            showToast(c.archived ? "Chat archived" : "Chat unarchived");
          }, 220);
        }
        return;
      }

      const openLeftThresh = 58;
      const openRightThresh = st.type === "chat" ? -58 : -48;
      st.fg.style.transition = "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)";
      if (st.type === "chat" && st.curOffset >= openLeftThresh) {
        st.shell.dataset.swipeOpen = "left";
        st.shell.classList.add("swipe-open-left");
        st.shell.classList.remove("swipe-open-right", "swipe-full-left", "swipe-full-right");
        st.fg.style.transform = "translate3d(148px, 0, 0)";
        openSwipeRowEl = st.shell;
      } else if (st.curOffset <= openRightThresh) {
        const snapW = st.type === "chat" ? -148 : -114;
        st.shell.dataset.swipeOpen = "right";
        st.shell.classList.add("swipe-open-right");
        st.shell.classList.remove("swipe-open-left", "swipe-full-left", "swipe-full-right");
        st.fg.style.transform = `translate3d(${snapW}px, 0, 0)`;
        openSwipeRowEl = st.shell;
      } else {
        openSwipeRowEl = st.shell;
        closeOpenSwipeRow(true);
      }
      return;
    }

    if (msgReplySwipeState) {
      const st = msgReplySwipeState;
      msgReplySwipeState = null;
      resetMsgReplySwipeVisual(st, true);
      if (st.locked && st.triggered) {
        triggerReplyToMessageId(st.msgId);
      }
      return;
    }
    if (lightboxSwipeState) {
      const st = lightboxSwipeState;
      lightboxSwipeState = null;
      const lb = appState.mediaLightbox;
      if (!st.locked && Math.hypot(st.dx, st.dy) < 9) {
        suppressNextLightboxStageClickUntil = Date.now() + 380;
        toggleLightboxChrome();
        return;
      }
      const elapsed = Math.max(1, Date.now() - (st.startAt || Date.now()));
      if (st.mode === "down") {
        const velY = st.dy / elapsed;
        if (st.dy >= 92 || (st.dy >= 40 && velY > 0.34)) {
          if (st.stage) {
            st.stage.style.transition = "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease";
            st.stage.style.transform = `translate3d(${Math.round(st.dx * 0.6)}px, ${Math.round(window.innerHeight * 0.72)}px, 0) scale(0.46)`;
            st.stage.style.opacity = "0";
          }
          if (st.bg) {
            st.bg.style.transition = "opacity 0.22s ease";
            st.bg.style.opacity = "0";
          }
          if (st.topbar) {
            st.topbar.style.transition = "opacity 0.16s ease";
            st.topbar.style.opacity = "0";
          }
          if (st.bottom) {
            st.bottom.style.transition = "opacity 0.16s ease";
            st.bottom.style.opacity = "0";
          }
          if (st.appEl) {
            st.appEl.style.transition = "filter 0.22s ease";
            st.appEl.style.filter = "blur(0px)";
          }
          setTimeout(() => {
            clearLightboxVisualEffects();
            if (appState.mediaLightbox === lb) {
              appState.mediaLightbox = null;
              renderOverlaysOnly();
            }
          }, 210);
        } else {
          if (st.stage) {
            st.stage.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), border-radius 0.24s ease";
            st.stage.style.transform = "translate3d(0, 0, 0) scale(1)";
            st.stage.style.borderRadius = "";
          }
          if (st.bg) {
            st.bg.style.transition = "opacity 0.22s ease";
            st.bg.style.opacity = "1";
          }
          if (st.topbar) {
            st.topbar.style.transition = "opacity 0.2s ease";
            st.topbar.style.opacity = "";
          }
          if (st.bottom) {
            st.bottom.style.transition = "opacity 0.2s ease";
            st.bottom.style.opacity = "";
          }
          if (st.appEl) {
            st.appEl.style.transition = "filter 0.22s ease";
            st.appEl.style.filter = "";
            setTimeout(() => {
              if (!lightboxSwipeState && appState.mediaLightbox === lb) clearLightboxVisualEffects();
            }, 230);
          }
        }
        return;
      }
      const vel = Math.abs(st.dx) / elapsed;
      const w = st.stride || window.innerWidth || 390;
      const thresh = Math.min(72, w * 0.2);
      let delta = 0;
      if (lb && Array.isArray(lb.items) && lb.items.length > 1) {
        if ((st.dx <= -thresh || (st.dx < -18 && vel > 0.28)) && lb.index < lb.items.length - 1) delta = 1;
        else if ((st.dx >= thresh || (st.dx > 18 && vel > 0.28)) && lb.index > 0) delta = -1;
      }
      if (delta !== 0) {
        stepLightboxCarousel(lb.index + delta, { isAbs: true, currentTrackDx: st.effDx || 0 });
      } else if (st.track) {
        const curIdx = lb?.index || 0;
        st.track.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)";
        st.track.style.transform = `translate3d(${-curIdx * 100}%, 0, 0)`;
      }
      return;
    }

    if (homeTabSwipeState) {
      const st = homeTabSwipeState;
      homeTabSwipeState = null;
      if (!st.locked) return;
      const elapsed = Math.max(1, Date.now() - (st.startAt || Date.now()));
      const vel = Math.abs(st.dx) / elapsed;
      let targetIdx = st.idx;
      if (st.dx <= -54 || (st.dx <= -26 && vel > 0.3)) {
        if (st.idx < MOBILE_HOME_TABS.length - 1) targetIdx = st.idx + 1;
      } else if (st.dx >= 54 || (st.dx >= 26 && vel > 0.3)) {
        if (st.idx > 0) targetIdx = st.idx - 1;
      }
      if (targetIdx !== st.idx) {
        const dir = targetIdx > st.idx ? 1 : -1;
        st.vp.style.transition = "transform 0.14s ease, opacity 0.14s ease";
        st.vp.style.transform = `translate3d(${dir > 0 ? "-36px" : "36px"}, 0, 0)`;
        switchMobileHomeTab(MOBILE_HOME_TABS[targetIdx], dir);
      } else {
        st.vp.style.transition = "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)";
        st.vp.style.transform = "translate3d(0, 0, 0)";
        setTimeout(() => {
          if (st.vp && !homeTabSwipeState) st.vp.style.transition = "";
        }, 250);
      }
      return;
    }

    if (!swipeBackState) return;
    const st = swipeBackState;
    swipeBackState = null;
    if (!st.locked) return;
    const elapsed = Date.now() - st.startAt;
    if (st.dx >= 84 || (st.dx >= 42 && elapsed < 260)) {
      if (st.el && window.innerWidth < 768) {
        if (st.underlay) {
          st.underlay.style.transition = "filter 0.2s ease, transform 0.2s ease, opacity 0.16s ease";
          st.underlay.style.filter = "blur(0px)";
          st.underlay.style.transform = "scale(1)";
          st.underlay.style.opacity = "1";
        }
        st.el.style.transition = "transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)";
        st.el.style.transform = `translate3d(${window.innerWidth}px, 0, 0)`;
        setTimeout(() => {
          navigateBack();
        }, 195);
      } else {
        resetSwipeVisual(st.el, true, st.underlay);
        navigateBack();
      }
    } else {
      resetSwipeVisual(st.el, true, st.underlay);
    }
  },
  { passive: true }
);

document.addEventListener(
  "touchcancel",
  () => {
    lbPinchState = null;
    lbPanState = null;
    if (lbZoom.scale <= 1.06) resetLbZoom(false);
    if (lightboxSwipeState) {
      if (lightboxSwipeState.mode === "down") {
        if (lightboxSwipeState.stage) {
          lightboxSwipeState.stage.style.transition = "transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)";
          lightboxSwipeState.stage.style.transform = "translate3d(0, 0, 0) scale(1)";
        }
        if (lightboxSwipeState.bg) lightboxSwipeState.bg.style.opacity = "1";
        if (lightboxSwipeState.topbar) lightboxSwipeState.topbar.style.opacity = "";
        if (lightboxSwipeState.bottom) lightboxSwipeState.bottom.style.opacity = "";
        clearLightboxVisualEffects();
      } else if (lightboxSwipeState.track) {
        const curIdx = appState.mediaLightbox?.index || 0;
        lightboxSwipeState.track.style.transition = "transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)";
        lightboxSwipeState.track.style.transform = `translate3d(${-curIdx * 100}%, 0, 0)`;
      }
    }
    lightboxSwipeState = null;
    if (listSwipeState) {
      openSwipeRowEl = listSwipeState.shell;
      closeOpenSwipeRow(true);
      listSwipeState = null;
    }
    if (msgReplySwipeState) {
      resetMsgReplySwipeVisual(msgReplySwipeState, true);
      msgReplySwipeState = null;
    }
    if (swipeBackState?.el || swipeBackState?.underlay) resetSwipeVisual(swipeBackState.el, true, swipeBackState.underlay);
    swipeBackState = null;
    if (homeTabSwipeState?.vp) {
      homeTabSwipeState.vp.style.transition = "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)";
      homeTabSwipeState.vp.style.transform = "translate3d(0, 0, 0)";
    }
    homeTabSwipeState = null;
  },
  { passive: true }
);

// Desktop trackpad pinch / Ctrl+wheel zoom + drag pan in media lightbox
document.addEventListener(
  "wheel",
  (e) => {
    if (!appState.mediaLightbox || !e.target.closest("#media-lightbox-stage")) return;
    if (!e.ctrlKey && !e.metaKey && lbZoom.scale <= 1.02) return;
    e.preventDefault();
    const wrap = getActiveLbMediaEl();
    if (!wrap) return;
    const nextScale = Math.max(1, Math.min(4.5, lbZoom.scale * (e.deltaY < 0 ? 1.1 : 0.91)));
    if (nextScale <= 1.03) {
      resetLbZoom(true);
      return;
    }
    const factor = nextScale / lbZoom.scale;
    const stage = document.getElementById("media-lightbox-stage");
    const rect = stage?.getBoundingClientRect();
    const cx = e.clientX - (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
    const cy = e.clientY - (rect ? rect.top + rect.height / 2 : window.innerHeight / 2);
    const clamped = clampLbZoomPan(wrap, nextScale, lbZoom.tx * factor + cx * (1 - factor), lbZoom.ty * factor + cy * (1 - factor));
    lbZoom.scale = nextScale;
    lbZoom.tx = clamped.tx;
    lbZoom.ty = clamped.ty;
    applyLbZoomDom(false);
  },
  { passive: false }
);

document.addEventListener("mousedown", (e) => {
  if (e.button !== 0 || !appState.mediaLightbox || lbZoom.scale <= 1.03) return;
  if (!e.target.closest("#media-lightbox-stage") || e.target.closest(".wa-lb-arrow, #wa-lb-center-play, button, a")) return;
  lbMousePanState = {
    startX: e.clientX,
    startY: e.clientY,
    baseTx: lbZoom.tx,
    baseTy: lbZoom.ty,
    wrap: getActiveLbMediaEl(),
    moved: false
  };
});

document.addEventListener("mousemove", (e) => {
  if (!lbMousePanState) return;
  const dx = e.clientX - lbMousePanState.startX;
  const dy = e.clientY - lbMousePanState.startY;
  if (Math.hypot(dx, dy) >= 4) lbMousePanState.moved = true;
  const clamped = clampLbZoomPan(lbMousePanState.wrap, lbZoom.scale, lbMousePanState.baseTx + dx, lbMousePanState.baseTy + dy);
  lbZoom.tx = clamped.tx;
  lbZoom.ty = clamped.ty;
  applyLbZoomDom(false);
});

document.addEventListener("mouseup", () => {
  if (!lbMousePanState) return;
  if (lbMousePanState.moved) suppressNextLightboxStageClickUntil = Date.now() + 260;
  lbMousePanState = null;
});

// Prevent auto-lock while the OS file/photo picker dialog is open
document.addEventListener(
  "click",
  (e) => {
    const fileInput = e.target.closest('input[type="file"]');
    const lbl = e.target.closest("label");
    if (fileInput || (lbl && lbl.querySelector('input[type="file"]'))) {
      appState.suppressBgLock = true;
    }
  },
  true
);

function handleAppMinimizedForChatLock() {
  if (!appState.vault || appState.callOverlay || appState.suppressBgLock || appState.bioPromptInFlight) {
    return;
  }
  lockOpenLockedChatsAndReturnHome();
}

function handleAppResumed() {
  if (appState.suppressBgLock) {
    setTimeout(() => {
      appState.suppressBgLock = false;
    }, 600);
  }
  if (!appState.vault) return;
  if (!net.syncEntry || net.syncEntry.ws?.readyState !== WebSocket.OPEN) {
    net.connectDeviceSync(appState.vault).catch(() => {});
  }
  for (const c of appState.vault.contacts || []) {
    net.connectContact(c, appState.vault.keys, appState.vault.deviceId);
  }
  if (appState.screen === "chat" && appState.selectedContactId) {
    const c = getContact(appState.selectedContactId);
    if (!c?.locked || appState.lockedChatUnlockedIds[c.id]) {
      sendSeenAcksForContact(appState.selectedContactId);
      resetChatLockIdleTimer();
      refreshVisibleChatMediaStatus(appState.selectedContactId).catch(() => {});
    }
  }
}

for (const evName of ["pointerdown", "keydown", "touchstart", "wheel", "input"]) {
  document.addEventListener(evName, () => bumpChatLockActivity(), { passive: true, capture: true });
}

// Re-lock any unlocked locked chats immediately when minimized or sent to background
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    const curDayKey = getChatDayKey(Date.now());
    if (curDayKey && curDayKey !== lastKnownCalendarDayKey) {
      refreshChatDateDividersDom();
      scheduleMidnightDateRollover();
    }
    maybeCheckAndApplyOta(false);
  }
  if (document.visibilityState === "hidden") {
    handleAppMinimizedForChatLock();
  } else if (document.visibilityState === "visible") {
    handleAppResumed();
  }
});

window.addEventListener("pagehide", () => {
  handleAppMinimizedForChatLock();
});

setInterval(async () => {
  if (!appState.vault) return;
  const map = { "30s": 30000, "5m": 300000, "1h": 3600000, "24h": 86400000 };
  const ttl = map[appState.vault.prefs?.disappearing];
  if (!ttl) return;
  const cutoff = Date.now() - ttl;
  let changed = false;
  for (const [cid, list] of Object.entries(appState.vault.chatsByPeer)) {
    const kept = list.filter((m) => !m.ts || m.ts > cutoff);
    if (kept.length !== list.length) {
      appState.vault.chatsByPeer[cid] = kept;
      changed = true;
    }
  }
  if (changed) {
    await persistVault();
    render();
  }
}, 10000);

async function handleIncomingDeepLinkUrl(url) {
  const linkTok = parseDeviceLinkInput(url);
  if (linkTok) {
    if (appState.vault) {
      await linkDeviceFromPrimary(linkTok);
    } else {
      showToast("Unlock your primary profile to link this device");
    }
    return;
  }
  const tok = parseInviteInput(url);
  if (!tok) return;
  if (appState.vault && appState.vault.keys && appState.vault.profile) {
    try {
      await net.openInviteChannel(tok, appState.vault.keys, appState.vault.profile);
      showToast("Pairing with invite link...");
    } catch (err) {
      showToast(err.message || "Could not open invite channel");
    }
  } else {
    appState.pendingInviteToken = tok;
    showToast("Unlock a profile to accept the invite link");
  }
}

function syncAppBadge() {
  const totalUnread = Object.values(appState.unreadByContact || {}).reduce((acc, n) => acc + (Number(n) || 0), 0);
  setAppBadgeCount(totalUnread);
}

function formatOtaDisplayVersion(ver, appVer = "") {
  const v = String(appVer || APP_VERSION);
  const s = String(ver || "");
  return s.length >= 6 ? `v${v} (${s.slice(-6)})` : `v${v}`;
}

function saveJustUpdatedReleaseInfo(appVersion, buildVersion, changelog) {
  try {
    localStorage.setItem(
      "veil_just_updated_v1",
      JSON.stringify({
        appVersion: String(appVersion || APP_VERSION),
        buildVersion: String(buildVersion || ""),
        changelog: Array.isArray(changelog) && changelog.length > 0 ? changelog : APP_CHANGELOG
      })
    );
  } catch {}
}

function checkPostUpdateWhatsNew() {
  try {
    const rawJust = localStorage.getItem("veil_just_updated_v1");
    const lastSeen = localStorage.getItem("veil_last_seen_version_v1") || "";
    if (rawJust) {
      localStorage.removeItem("veil_just_updated_v1");
      localStorage.setItem("veil_last_seen_version_v1", APP_VERSION);
      const parsed = JSON.parse(rawJust);
      const verLabel = String(parsed?.appVersion || APP_VERSION);
      const buildVer = String(parsed?.buildVersion || "");
      const logItems = Array.isArray(parsed?.changelog) && parsed.changelog.length > 0 ? parsed.changelog : APP_CHANGELOG;
      appState.otaModal = {
        stage: "whats-new",
        version: buildVer,
        displayVer: buildVer ? formatOtaDisplayVersion(buildVer, verLabel) : `v${verLabel}`,
        changelog: logItems
      };
      renderOverlaysOnly();
      return;
    }
    const hadPriorInstall = Boolean(
      (appState.profiles && appState.profiles.length > 0) ||
        Number(appState.otaInfo.version || 0) > 0 ||
        localStorage.getItem("veil_web_ota_ver")
    );
    if ((lastSeen && lastSeen !== APP_VERSION) || (!lastSeen && hadPriorInstall)) {
      localStorage.setItem("veil_last_seen_version_v1", APP_VERSION);
      appState.otaModal = {
        stage: "whats-new",
        version: appState.otaInfo.version || "",
        displayVer: appState.otaInfo.version ? formatOtaDisplayVersion(appState.otaInfo.version, APP_VERSION) : `v${APP_VERSION}`,
        changelog: APP_CHANGELOG
      };
      renderOverlaysOnly();
      return;
    }
    if (!lastSeen) {
      localStorage.setItem("veil_last_seen_version_v1", APP_VERSION);
    }
  } catch {}
}

function updateOtaModalProgressDom(pct, statusText) {
  if (appState.otaModal) {
    appState.otaModal.progress = pct;
    if (statusText) appState.otaModal.statusText = statusText;
  }
  const fill = document.getElementById("ota-progress-fill");
  const pctEl = document.getElementById("ota-progress-pct");
  const stEl = document.getElementById("ota-status-txt");
  if (fill && pctEl) {
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    fill.style.width = `${p}%`;
    pctEl.textContent = `${p}%`;
    if (stEl && statusText) stEl.textContent = statusText;
    return true;
  }
  return false;
}

async function performInteractiveOtaUpdate() {
  const om = appState.otaModal;
  if (!om || om.stage === "updating") return;
  om.stage = "updating";
  om.progress = 2;
  om.statusText = "Preparing update...";
  renderOverlaysOnly();

  try {
    const manifest = om.manifest;
    const baseUrl = (om.baseUrl || getPublicWebOrigin()).replace(/\/+$/, "");
    const entries = Object.entries(manifest?.files || {});
    const total = Math.max(1, entries.length);
    let done = 0;

    for (let i = 0; i < entries.length; i += 4) {
      const batch = entries.slice(i, i + 4);
      await Promise.all(
        batch.map(async ([relPath]) => {
          const encodedRel = relPath.split("/").map(encodeURIComponent).join("/");
          await fetch(`${baseUrl}/ota/${encodeURIComponent(om.platform)}/files/${encodedRel}?_t=${om.version}`, { cache: "no-store" }).catch(() => {});
          done += 1;
          const pct = Math.min(78, Math.round((done / total) * 76) + 2);
          updateOtaModalProgressDom(pct, `Downloading files (${done}/${total})...`);
        })
      );
    }

    updateOtaModalProgressDom(86, "Verifying & installing update...");
    if (isStandaloneApp()) {
      const res = await checkAndDownloadPlatformOta();
      if (res?.error) throw new Error(res.error);
      if (res?.version) appState.otaInfo.version = res.version;
    } else {
      try { localStorage.setItem("veil_web_ota_ver", String(om.version)); } catch {}
    }

    saveJustUpdatedReleaseInfo(om.manifest?.appVersion || APP_VERSION, om.version, om.manifest?.changelog);
    updateOtaModalProgressDom(100, "Update complete! Restarting Hussh...");
    await new Promise((r) => setTimeout(r, 480));
    await applyPlatformOtaUpdate();
  } catch (err) {
    if (appState.otaModal) {
      appState.otaModal.stage = "available";
      appState.otaModal.progress = 0;
      appState.otaModal.statusText = "Update failed — tap Update Now to retry";
    }
    renderOverlaysOnly();
    showToast(err?.message || "Update failed — please try again");
  }
}

function compareSemverStr(a, b) {
  const pa = String(a || "0").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "0").split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

async function maybeCheckAndApplyOta(manual = false) {
  if (appState.otaInfo.checking || appState.otaModal?.stage === "updating") return;
  const now = Date.now();
  if (!manual && now - appState.otaInfo.lastCheckedAt < 15000) return;
  appState.otaInfo.checking = true;
  appState.otaInfo.lastCheckedAt = now;
  if (manual) render();
  try {
    const { baseUrl, channel, manifest } = await checkRemoteOtaManifest();
    const remoteVer = Number(manifest?.version || 0);
    const remoteAppVer = String(manifest?.appVersion || "");
    const semverNewer = Boolean(remoteAppVer && compareSemverStr(remoteAppVer, APP_VERSION) > 0);
    let currentVer = Number(appState.otaInfo.version || 0);
    let hasUpdate = false;
    if (!isStandaloneApp()) {
      let savedWeb = 0;
      try { savedWeb = Number(localStorage.getItem("veil_web_ota_ver") || 0); } catch {}
      if (!savedWeb && remoteVer > 0 && !semverNewer) {
        try { localStorage.setItem("veil_web_ota_ver", String(remoteVer)); } catch {}
        savedWeb = remoteVer;
      }
      currentVer = savedWeb;
      hasUpdate = semverNewer || (currentVer > 0 && remoteVer > currentVer);
    } else {
      hasUpdate = semverNewer || (currentVer > 0 && remoteVer > currentVer) || (!remoteAppVer && remoteVer > currentVer);
    }
    const entries = Object.entries(manifest?.files || {});
    const totalBytes = entries.reduce((sum, [, meta]) => sum + (Number(meta?.size) || 0), 0);
    if (hasUpdate) {
      if (appState.otaModal?.stage === "available" && appState.otaModal.version === remoteVer) {
        return;
      }
      appState.otaModal = {
        stage: "available",
        version: remoteVer,
        displayVer: formatOtaDisplayVersion(remoteVer, manifest?.appVersion),
        changelog: Array.isArray(manifest?.changelog) ? manifest.changelog : APP_CHANGELOG,
        fileCount: entries.length,
        totalBytes,
        progress: 0,
        statusText: "Update required",
        platform: channel,
        baseUrl,
        manifest
      };
      renderOverlaysOnly();
    } else if (manual) {
      showToast(`Hussh (${channel}) is up to date`);
    }
  } catch (err) {
    if (isStandaloneApp()) {
      try {
        const res = await checkAndDownloadPlatformOta();
        if (res?.updated) {
          if (res.version) appState.otaInfo.version = res.version;
          appState.otaModal = {
            stage: "updating",
            version: res.version || appState.otaInfo.version,
            displayVer: formatOtaDisplayVersion(res.version || appState.otaInfo.version, APP_VERSION),
            fileCount: 0,
            totalBytes: 0,
            progress: 100,
            statusText: "Update complete! Restarting Hussh...",
            platform: res.platform || appState.otaInfo.platform,
            baseUrl: getPublicWebOrigin(),
            manifest: null
          };
          renderOverlaysOnly();
          saveJustUpdatedReleaseInfo(APP_VERSION, res.version || appState.otaInfo.version, APP_CHANGELOG);
          await new Promise((r) => setTimeout(r, 480));
          await applyPlatformOtaUpdate();
          return;
        }
        if (manual && !res?.error) {
          showToast(`Hussh (${res?.platform || appState.otaInfo.platform}) is up to date`);
          return;
        }
      } catch {}
    }
    if (manual) showToast(err?.message || "Update check failed");
  } finally {
    appState.otaInfo.checking = false;
    if (manual) render();
  }
}

async function boot() {
  document.documentElement.classList.toggle("is-mac-desktop", isMacDesktop());
  if (typeof window !== "undefined" && window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onSystemThemeChange = () => {
      if (getEffectiveThemePref() === "system") {
        if (appState.vault?.prefs?.theme === "system") render();
        else applyRootTheme();
      }
    };
    if (typeof mq.addEventListener === "function") mq.addEventListener("change", onSystemThemeChange);
    else if (typeof mq.addListener === "function") mq.addListener(onSystemThemeChange);
  }
  syncVisualViewport();
  if (!isStandaloneApp() && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }
  initDeepLinkListener(handleIncomingDeepLinkUrl);
  onAppActiveChange((isActive) => {
    if (!isActive) {
      handleAppMinimizedForChatLock();
    } else {
      if (isStandaloneApp()) maybeCheckAndApplyOta(false);
      handleAppResumed();
    }
  });
  initHardwareBackListener(navigateBack);
  onSystemNotificationClick(({ contactId }) => {
    if (appState.vault && contactId) {
      const c = getContact(contactId);
      if (c?.locked && !appState.lockedChatUnlockedIds[c.id]) {
        openLockOverlayForChat(c, "open");
        return;
      }
      appState.selectedContactId = contactId;
      appState.unreadByContact[contactId] = 0;
      appState.screen = "chat";
      resetChatLockIdleTimer();
      render();
    }
  });
  onDesktopMinimize(() => {
    handleAppMinimizedForChatLock();
  });
  onDesktopLockRequest(() => {
    handleAppMinimizedForChatLock();
  });
  scheduleMidnightDateRollover();
  onElectronOtaReady((info) => {
    if (info?.version) appState.otaInfo.version = info.version;
    if (appState.otaModal?.stage === "updating") return;
    if (appState.callOverlay) {
      appState.otaInfo.pendingApply = true;
      showToast("Update downloaded — will apply after your call");
    }
  });
  if (isStandaloneApp()) {
    if (isCapacitorNative()) {
      appState.nativeNotifPerm = await getNativeNotificationPermissionStatus().catch(() => "default");
      if (appState.nativeNotifPerm === "default") {
        appState.nativeNotifPerm = await requestNativeNotificationPermission().catch(() => "default");
      }
    }
    const st = await getOtaStatus().catch(() => null);
    if (st) {
      appState.otaInfo.platform = st.platform || appState.otaInfo.platform;
      appState.otaInfo.version = st.version || 0;
    }
    if (canManageDesktopMediaFolder()) {
      appState.mediaSaveDir = await getDesktopMediaSaveDir().catch(() => "");
    }
  }
  setTimeout(() => maybeCheckAndApplyOta(false), 800);
  setInterval(() => maybeCheckAndApplyOta(false), 15000);
  window.addEventListener("focus", () => maybeCheckAndApplyOta(false));
  window.addEventListener("online", () => maybeCheckAndApplyOta(false));
  appState.galleryDeviceItems = await loadSavedGalleryItems();
  appState.biometricAvailable = await isBiometricSupported();
  appState.profiles = await listProfiles();
  appState.selectedProfileId = appState.profiles[0]?.id || null;
  const autoRes = await autoOpenLastProfile().catch(() => null);
  if (autoRes) {
    await onVaultUnlocked(autoRes);
    checkPostUpdateWhatsNew();
    return;
  }
  render();
  checkPostUpdateWhatsNew();
}

boot();
