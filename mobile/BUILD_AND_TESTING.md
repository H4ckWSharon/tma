# TMA Connect — Android Build, Installation & Testing Guide

**Application Name:** TMA Connect  
**Brand / Organization:** Tech Meridian Academy • ShellCat  
**Android Package ID:** `com.shellcat.tmaconnect`  
**Version:** `1.0.0` (`versionCode: 1`)  
**Min / Target SDK:** Android 7.0 (API 24) / Android 16 (API 36)  
**Native Architectures:** `arm64-v8a`, `armeabi-v7a`

---

## 1. Built Installable APKs

Both APKs were built locally using the Android SDK & Gradle 9.4.1 (free local build — no paid EAS cloud minutes required) and verified with Android `apksigner` and `aapt2`:

| Artifact | Path | Size | Signing | Purpose |
| --- | --- | --- | --- | --- |
| **Production Release APK** | `mobile/builds/TMA-Connect-release.apk` (also `mobile/android/app/build/outputs/apk/release/app-release.apk`) | **63.30 MB** | Signed with local RSA-2048 PKCS12 keystore (`CN=TMA Connect, OU=Tech Meridian Academy, O=ShellCat`) | R8-minified, Hermes bytecode compiled, production-ready installable APK |
| **Development Debug APK** | `mobile/builds/TMA-Connect-debug.apk` (also `mobile/android/app/build/outputs/apk/debug/app-debug.apk`) | **133.78 MB** | Debug keystore (`androiddebugkey`) | Local testing & debugging with Metro dev tools |

> **Security Note:** `mobile/builds/`, `mobile/android/`, `*.keystore`, `*.jks`, `keystore.properties`, and `.env` are all listed in `.gitignore` so signing keys and secrets are never committed to GitHub. Keep a secure offline backup of `mobile/android/app/tma-release.keystore` and `mobile/android/keystore.properties` before distributing updates.

---

## 2. Installing on an Android Device

### Option A — Direct Phone Installation (No PC Required)
1. Copy `mobile/builds/TMA-Connect-release.apk` to your Android phone (USB, Drive, or local transfer).
2. Open the file from your phone's **Files** app.
3. If prompted, enable **Install unknown apps** for the Files app.
4. Tap **Install** and launch **TMA Connect**.

### Option B — Install via ADB over USB
```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb devices
& $adb install -r "c:\Users\sharo\Desktop\TMA app\mobile\builds\TMA-Connect-release.apk"
```

---

## 3. Rebuilding Locally (Free Gradle Build)

### Prerequisites
- Node.js 20+
- Android SDK (`ANDROID_HOME=$env:LOCALAPPDATA\Android\Sdk`) with NDK `27.1.12297006`, CMake `3.22.1`, and Build-Tools `36.0.0` / `37.0.0`
- Android Studio JBR (OpenJDK 25) or JDK 17/21

### Steps
```powershell
cd "c:\Users\sharo\Desktop\TMA app\mobile"
npm install --legacy-peer-deps

# 1. Verify TypeScript
npm run typecheck

# 2. Generate native Android project (only needed after changing app.json/native plugins)
npx expo prebuild --platform android --clean

# 3. Generate a release keystore (first time only — never commit!)
& "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" `
  -genkeypair -v -storetype PKCS12 `
  -keystore android\app\tma-release.keystore `
  -alias tmaconnect -keyalg RSA -keysize 2048 -validity 10000

# Create android\keystore.properties (gitignored):
# storeFile=tma-release.keystore
# storePassword=<YOUR_STRONG_PASSWORD>
# keyAlias=tmaconnect
# keyPassword=<YOUR_STRONG_PASSWORD>

# 4. Build Debug & Signed Release APKs
cd android
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
.\gradlew.bat assembleDebug assembleRelease --no-daemon
```

> **Windows MAX_PATH Note:** React Native 0.88 + Reanimated / Gesture Handler codegen paths can exceed Windows' 260-character limit. `mobile/android/build.gradle` and `mobile/android/app/build.gradle` configure short CMake staging directories under `%TEMP%\tc\` with `-DCMAKE_OBJECT_PATH_MAX=250` (and `235` for libraries) so builds succeed reliably on Windows.

### Alternative — Free Cloud Build via Expo EAS
```powershell
cd "c:\Users\sharo\Desktop\TMA app\mobile"
npx eas-cli login
npx eas-cli build --platform android --profile preview     # Internal APK
npx eas-cli build --platform android --profile production  # Production APK
```

---

## 4. Required Environment Variables

### Mobile App (`mobile/.env` — see `mobile/.env.example`)
| Variable | Required | Description |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | Yes | Production Express API base URL (default: `https://tma-backend-5em2.onrender.com/api`). Users can also inspect/override it inside the app's **Server Connection** modal. |
| `EXPO_PUBLIC_SUPPORT_WHATSAPP` | Optional | Academy support contact number (E.164 digits without `+`). |

> Never put AWS keys, MongoDB URIs, or JWT secrets into `EXPO_PUBLIC_*` variables — those remain strictly on the backend server.

### Backend (`backend/.env` — server-side only)
| Variable | Required | Description |
| --- | --- | --- |
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Strong random secret (≥ 64 hex chars). **Security hardening recommendation:** remove any hardcoded fallback string in `backend/middleware/authMiddleware.js` / `authController.js` in production and fail fast if `JWT_SECRET` is unset. |
| `AWS_ACCESS_KEY_ID` | Yes | IAM user key scoped to S3 video/material bucket |
| `AWS_SECRET_ACCESS_KEY` | Yes | IAM secret key |
| `AWS_REGION` | Yes | AWS S3 bucket region |
| `AWS_S3_BUCKET` | Yes | Private S3 bucket storing recorded classes & PDFs |
| `FACE_AUTH_URL` | Optional | Face verification microservice endpoint (when enabled) |

---

## 5. Verification & Testing Report

### Automated Checks Executed
| Check | Command | Result |
| --- | --- | --- |
| Backend Syntax Audit | `node --check` across all 41 backend `.js` files | **PASS (41/41)** |
| Mobile TypeScript Check | `npm run typecheck` (`tsc --noEmit`) | **PASS (0 errors)** |
| Android Hermes Bundle | `npx expo export --platform android` | **PASS (4,159 modules, 35 assets, 7.3 MB `.hbc`)** |
| Expo Native Prebuild | `npx expo prebuild --platform android --clean` | **PASS** |
| Gradle Debug APK Build | `.\gradlew.bat assembleDebug --no-daemon` | **PASS (`133.78 MB`)** |
| Gradle Release APK Build | `.\gradlew.bat assembleRelease --no-daemon` (R8 + `lintVitalRelease`) | **PASS (`63.30 MB`)** |
| Release APK Signature Verification | `apksigner verify --print-certs TMA-Connect-release.apk` | **PASS (`SIGNER_EXIT=0`, RSA-2048 SHA-256 verified)** |
| Debug APK Signature Verification | `apksigner verify TMA-Connect-debug.apk` | **PASS (`DEBUG_SIGNER_EXIT=0`)** |
| Manifest & ABI Audit | `aapt2 dump badging TMA-Connect-release.apk` | **PASS (`com.shellcat.tmaconnect`, minSdk 24, targetSdk 36, `arm64-v8a` + `armeabi-v7a`)** |
| Web Application Isolation | `git diff --stat frontend/` | **PASS (0 files modified)** |
| Git Secret & Keystore Hygiene | `git status --short` | **PASS (0 `.keystore`, `.env`, or APK files tracked)** |

### Feature Coverage Summary
- **Authentication & Security:** Token code + password login/registration, role auto-routing (`Student` / `Teacher` / `Admin`), Expo SecureStore JWT persistence, optional Android biometric app lock (`expo-local-authentication`), selfie capture modal, Render cold-start wake-up & 45s timeout handling, server endpoint diagnostics modal.
- **Student Portal (5 Tabs):** Personalized dashboard, animated circular/linear progress rings, GREEN/YELLOW/GREY class completion tracking synced to MongoDB, expandable module curriculum, native `expo-video` S3 signed player (resume, playback speed `0.75x–2x`, fullscreen, 10s backend watch-time sync, floating watermark), PDF/study notes viewer & downloader, post-lesson server-graded MCQs ("Test Your Knowledge"), timed module exams with server-anchored `expiresAt` auto-submit & mark-for-review navigator, achievement badges, and profile editing.
- **Teacher Portal (5 Tabs):** Faculty dashboard, Course & Module CRUD, Content Studio (direct-to-S3 presigned video upload with live progress & cancel, PDF/notes/questions/guide publisher, dynamic MCQ quiz creator, timed module assessment creator, branch announcements), course student completion & per-video watch analytics, and faculty profile.
- **Admin Portal (5 Tabs):** Control center KPIs & branch breakdown chart, broadcast announcements, searchable/filterable Student & Teacher directories with block/activate/delete, platform-wide course monitoring, and bulk `TMAS-` / `TMA-` registration token generator & clipboard manager.

### Notes for Deploying Backend Extensions
If the live Render backend (`https://tma-backend-5em2.onrender.com`) has not yet been redeployed with the newly added `backend/` routes (`/api/modules`, `/api/materials`, `/api/quizzes`, `/api/assessments`, `/api/announcements`, `/api/analytics/my-progress`, `/api/analytics/course/:id`, `/api/auth/me`, `/api/auth/profile`), push the `backend/` updates to deploy them. Until then, `mobile/services/api.ts` gracefully handles 404 responses on optional endpoints so existing login, courses, videos, admin, and token endpoints continue working without crashing.
