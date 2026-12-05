## Install (Android)
Download **Huddle-x.y.z.apk** below on the phone and open it. Allow "Install unknown apps" if asked.

**Coming from 1.0.5 or earlier:** uninstall the old Huddle first, then install this one and sign in again. Your family, lists and calendar are kept (they live in Supabase). Earlier builds were signed with a shared test key; from 1.1.0 on, Huddle has its own key, and Android won't install one over the other.

From now on, Huddle tells you when a new version is out. Tap **Update** (also under **Family → App updates**). It downloads the APK from this page, checks it against **SHA256SUMS.txt** and opens the Android installer.

## Install (iPhone)
- **SideStore or AltStore (updates offered automatically):** add the source `https://raw.githubusercontent.com/jinnbuttcheeks/family-productivity/ccr-8c6303b1-a5u6bl/sidestore/source.json` and install Huddle from it.
- **Sideloadly:** drag **Huddle-x.y.z-unsigned.ipa** into Sideloadly with the iPhone connected, enter your Apple ID and click **Start**. Then trust your Apple ID under **Settings → General → VPN & Device Management** and turn on **Developer Mode**.

With a free Apple ID the app stops opening after 7 days until it's signed again. Your data is kept.

## What's in this release
- **In-app updates on Android:** Huddle checks this repo's releases and installs new versions after checking their SHA-256.
- **Own signing key:** the Android app is now signed with Huddle's own release key instead of the shared test key.
- **SideStore source** for iPhone, so new versions show up in SideStore.

## Notifications
Run `supabase/migrations/002_recurring_events.sql` and `003_ntfy.sql` in Supabase → SQL Editor if you haven't already. Then everyone opens **Family → Instant alerts** and follows the steps.

## Known limits
- Only 64-bit (arm64) Android phones.
- Notifications go through ntfy.sh. The list title and the sender's name pass through its servers (kept for 12 hours). Each person's topic is a long random name.
- The iPhone app is unsigned and must be re-signed every 7 days with a free Apple ID.
