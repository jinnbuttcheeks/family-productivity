## Install (Android)
Download **Huddle-x.y.z.apk** below on the phone and open it. Allow "Install unknown apps" if asked.

**Coming from 1.0.5 or earlier:** uninstall the old Huddle first, then install this one and sign in again. Your family, lists and calendar are kept (they live in Supabase). Earlier builds were signed with a shared test key; from 1.1.0 on, Huddle has its own key, and Android won't install one over the other.

From now on, Huddle tells you when a new version is out. Tap **Update** (also under **Family → App updates**). It downloads the APK from this page, checks it against **SHA256SUMS.txt** and opens the Android installer.

## Install (iPhone)
- **SideStore or AltStore (updates offered automatically):** add the source `https://raw.githubusercontent.com/jinnbuttcheeks/family-productivity/main/sidestore/source.json` and install Huddle from it.
- **Sideloadly:** drag **Huddle-x.y.z-unsigned.ipa** into Sideloadly with the iPhone connected, enter your Apple ID and click **Start**. Then trust your Apple ID under **Settings → General → VPN & Device Management** and turn on **Developer Mode**.

With a free Apple ID the app stops opening after 7 days until it's signed again. Your data is kept.

## What's in this release
- **See everyone's checklists:** the To-dos tab has a **Mine / Everyone** switch (Huddle remembers your pick). Everyone shows each person's open lists, how many things they have left and their 3 most recently finished lists. Tap a person to see only theirs, with up to 10 finished lists.

Earlier in 1.1.0: in-app updates on Android, Huddle's own signing key, and a SideStore source for iPhone.

## Notifications
Run `supabase/migrations/002_recurring_events.sql` and `003_ntfy.sql` in Supabase → SQL Editor if you haven't already. Then everyone opens **Family → Instant alerts** and follows the steps.

## Known limits
- Only 64-bit (arm64) Android phones.
- Notifications go through ntfy.sh. The list title and the sender's name pass through its servers (kept for 12 hours). Each person's topic is a long random name.
- The iPhone app is unsigned and must be re-signed every 7 days with a free Apple ID.
