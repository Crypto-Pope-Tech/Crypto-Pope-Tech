# Crypto Pope Android build

Publisher: Pope Technologies  
Package: `com.popetechnologies.cryptopope`

1. Export this project to GitHub and pull it locally.
2. Install Node.js 22+, Android Studio, and the Android SDK.
3. Run `bun install` (or `npm install`).
4. Run `bun run build`.
5. Run `npx cap sync android` after every pull that changes the website or native packages.
6. Run `npx cap open android`.
7. In Android Studio, use Build > Generate Signed Bundle / APK for a release `.aab` or `.apk`.

The included Android project opens the current Crypto Pope sandbox for testing. Replace `server.url` with the published production URL before store release.