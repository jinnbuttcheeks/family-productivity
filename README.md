# Huddle: family calendar and to-dos

Android (APK) and iOS (IPA) app built with Expo SDK 58 and Supabase.

- **Shared calendar.** Everyone in the family sees every event. Dots on each day show who is involved, in each person's colour. Events can be all day or have a start and end time, and can repeat daily, weekly, monthly or yearly, either forever or for 1 month, 3 months or 1 year.
- **To-do lists you send each other.** The person you send a list to gets a **notification** on their phone, free through the [ntfy](https://ntfy.sh) app or through Expo push once that is set up. When they tick off the last item, you get one too ("Sam finished your list 🎉").
- **Reasons to keep coming back.** A daily streak, a "done today" counter, a weekly family leaderboard with a crown, confetti and a haptic tap when a list is finished, and an app-icon badge for lists still open.
- **Live everywhere.** A tick on one phone shows up on every other phone straight away (Supabase Realtime).

## How it fits together

| Piece | Choice | Why |
|---|---|---|
| App | Expo Router with native tabs, Reanimated 4 | Uses the real system tab bar on each platform. Animations run on the UI thread |
| Data, accounts, live updates | Supabase (Postgres, row-level security, Realtime) | No server code to write or host |
| Push | Postgres triggers call the Expo Push Service through `pg_net` | Notifications go out from the database, so no backend is needed and a phone can't fake one |
| Builds | EAS Build in the cloud | Makes the APK and IPA without Android Studio or a Mac |

All the database logic is in `supabase/schema.sql` (tables, security policies, triggers). The app code is in `src/`.

## Setup (about 20 minutes, done once)

### 1. Supabase (free tier is enough)
1. Create a project at supabase.com.
2. Open **SQL Editor**, paste in all of `supabase/schema.sql` and click **Run**. Then run `supabase/migrations/002_recurring_events.sql`, `supabase/migrations/003_ntfy.sql` and `supabase/migrations/004_edit_list.sql` the same way. Running them again does no harm.
3. Fix the confirmation email link. By default it goes to `localhost:3000`, which won't open on a phone. Choose one:
   - Go to **Authentication → Sign In / Providers → Email** and turn off **Confirm email**, so people can sign in straight away.
   - Or go to **Authentication → URL Configuration** and set **Site URL** to `huddle://`. The link in the email will then open the app.
   Either way, the account is already confirmed once the link is tapped, even if the page that opens shows an error.
4. Copy `.env.example` to `.env` and fill in the values from **Project Settings → API**.

### 2. Expo project
```sh
npm install
npx eas-cli@latest login
npx eas-cli@latest init          # links the project and writes the projectId that push tokens need
```
Change `ios.bundleIdentifier` and `android.package` in `app.json` to IDs you own (for example `com.yourname.huddle`).

Cloud builds don't read `.env`, so store the two values as EAS environment variables:
```sh
for env in preview production; do
  npx eas-cli@latest env:create --environment $env --name EXPO_PUBLIC_SUPABASE_URL --value https://YOUR-PROJECT.supabase.co --visibility plaintext
  npx eas-cli@latest env:create --environment $env --name EXPO_PUBLIC_SUPABASE_KEY --value YOUR-KEY --visibility plaintext
done
```

### 3. Notifications
**Free (default):** nothing to set up beyond migration 003. Each person opens **Family → Instant alerts** in the app, installs the free ntfy app and subscribes to their private topic. The database sends every notification to ntfy.sh.

If nothing arrives, check what the database got back from ntfy:
```sql
select created, status_code, content from net._http_response order by created desc limit 5;
```

**Built-in push (optional, replaces ntfy):** needs the credentials below.
- **Android:** create a Firebase project and add an Android app with the same package name. Download `google-services.json` into the project root and add `"googleServicesFile": "./google-services.json"` under `android` in `app.json`. Then upload an FCM V1 service-account key with `npx eas-cli@latest credentials`. Full guide: https://docs.expo.dev/push-notifications/fcm-credentials/
- **iOS:** you need a paid Apple Developer account ($99 a year). During the first iOS build, answer **yes** when EAS asks to set up push notifications and it will create the key for you.

### 4. Build
```sh
npx eas-cli@latest build -p android --profile preview      # → .apk download link, install directly
npx eas-cli@latest build -p ios --profile preview          # → .ipa for registered devices (ad hoc)
npx eas-cli@latest build -p ios --profile production       # → App Store / TestFlight
```
To install an ad-hoc IPA, register each iPhone first with `npx eas-cli@latest device:create`. For a family, TestFlight is usually easier: run `npx eas-cli@latest submit -p ios` after a production build.

## Install and update

Every release is on the [Releases page](https://github.com/jinnbuttcheeks/family-productivity/releases).

- **Android:** download `Huddle-x.y.z.apk` on the phone and open it. After that, Huddle checks for new releases by itself (at most every 6 hours, and from **Family → App updates**). Tap **Update** and it downloads the new APK from this repo's releases, checks its SHA-256 against `SHA256SUMS.txt`, and opens the Android installer.
- **iPhone:** add this source to SideStore (or AltStore), install Huddle from it, and SideStore offers each new release:
  `https://raw.githubusercontent.com/jinnbuttcheeks/family-productivity/main/sidestore/source.json`
  Huddle also checks GitHub for new releases on launch (and from **Family → App updates**) and shows a banner. **Open SideStore** opens `sidestore://source?url=<this source, URL-encoded>`, where SideStore offers the update; if SideStore isn't installed it opens the GitHub release page.
  Or install `Huddle-x.y.z-unsigned.ipa` with Sideloadly. A free Apple ID needs a re-sign every 7 days.

## Publishing a release

1. Bump `version` (and `android.versionCode`) in `app.json`, and update `.github/release-notes.md`.
2. Commit and push to `main`. When `app.json` has a version with no `v` tag yet, the **Release** workflow tags that commit and releases it. (Pushing a `v*` tag yourself, or running the workflow by hand with a tag, works too.)
3. The **Release** workflow builds the signed APK and the unsigned IPA, publishes the release with `SHA256SUMS.txt`, and adds the version to `sidestore/source.json`. Phones pick it up from there.

The APK is signed with Huddle's own release key, stored only as GitHub Actions secrets (`HUDDLE_KEYSTORE_B64`, `HUDDLE_KEYSTORE_PASSWORD`, `HUDDLE_KEY_ALIAS`, `HUDDLE_KEY_PASSWORD`). The workflow refuses to publish an APK signed with the debug key. Keep a backup of the keystore: without it, no future update can install over the app.

To make a keystore and add the secrets (run where the GitHub CLI is signed in):
```sh
keytool -genkeypair -v -keystore huddle-release.jks -alias huddle -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Huddle"
base64 -w0 huddle-release.jks | gh secret set HUDDLE_KEYSTORE_B64 -R jinnbuttcheeks/family-productivity
gh secret set HUDDLE_KEYSTORE_PASSWORD -R jinnbuttcheeks/family-productivity   # paste the keystore password
gh secret set HUDDLE_KEY_PASSWORD -R jinnbuttcheeks/family-productivity        # same password unless you chose another
gh secret set HUDDLE_KEY_ALIAS -R jinnbuttcheeks/family-productivity -b huddle
```

Every push also runs **Build check** (types, tests and an Android compile).

## Using it
1. One person creates an account, chooses **Start a family**, and shares the invite code from the **Family** tab.
2. Everyone else creates an account and chooses **Join with code**.
3. Allow notifications when the app asks.

## Development
```sh
npx expo start           # needs a development build (eas build --profile development), not Expo Go, for push
npm run typecheck && npx expo lint && npm test
```

Push only works on real devices. On a simulator the app runs normally but skips push registration.
