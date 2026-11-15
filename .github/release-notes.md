## Install (Android)
Download **Huddle-x.y.z.apk** below on the phone and open it. Allow "Install unknown apps" if asked. It installs over an earlier version and keeps you signed in.

## Install (iPhone, iOS 16.4 or later)
**Huddle-x.y.z.ipa** is unsigned, so it has to be signed with your own Apple ID as you install it:
1. On a Mac or Windows PC, install [Sideloadly](https://sideloadly.io) (or AltStore).
2. Connect the iPhone by cable, drag the .ipa into Sideloadly, enter your Apple ID and click **Start**.
3. On the iPhone: **Settings → General → VPN & Device Management**, trust your Apple ID. Then **Settings → Privacy & Security → Developer Mode**, turn it on and restart.

With a free Apple ID the app stops opening after 7 days, so sign it again with Sideloadly. Your data is kept.

## What's in this release
- Shared family calendar. Events can be all day or have a start and end time, and can repeat daily, weekly, monthly or yearly, forever or for 1 month, 3 months or 1 year.
- **This week** repeat option for work schedules: pick the days of the week, and each day gets the same shift times.
- To-do lists you send to each other, with streaks, a weekly leaderboard and confetti.
- Live sync between phones.

## Before installing
- Run `supabase/migrations/002_recurring_events.sql` in Supabase → SQL Editor once, if you haven't already.

## Known limits
- Only 64-bit (arm64) Android phones.
- The Android app is signed with a debug key: fine for installing directly on a phone, but not for the Play Store.
- Push notifications aren't set up yet. They need an Expo project ID and a Firebase `google-services.json` (see the README).
- The iPhone app is unsigned and must be re-signed every 7 days with a free Apple ID. For a permanent install, TestFlight or the App Store, you need a paid Apple Developer account and an EAS build (see the README).
