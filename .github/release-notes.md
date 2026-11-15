## Install (Android)
Download **Huddle-x.y.z.apk** below on the phone and open it. Allow "Install unknown apps" if asked. It installs over an earlier version and keeps you signed in.

## Install (iPhone, iOS 16.4 or later)
**Huddle-x.y.z.ipa** is unsigned, so it has to be signed with your own Apple ID as you install it:
1. On a Mac or Windows PC, install [Sideloadly](https://sideloadly.io) (or AltStore).
2. Connect the iPhone by cable, drag the .ipa into Sideloadly, enter your Apple ID and click **Start**.
3. On the iPhone: **Settings → General → VPN & Device Management**, trust your Apple ID. Then **Settings → Privacy & Security → Developer Mode**, turn it on and restart.

With a free Apple ID the app stops opening after 7 days, so sign it again with Sideloadly. Your data is kept.

## Turn on notifications (new in 1.0.4)
1. Run `supabase/migrations/003_ntfy.sql` in Supabase → SQL Editor once (one person does this for the whole family).
2. Everyone: open Huddle → **Family** tab → **Instant alerts** card, and follow the three steps: get the free **ntfy** app, subscribe to your private topic, and send yourself a test.

You then get a notification the moment someone sends you a list, and when someone finishes a list you sent. It works the same on iPhone and Android, and needs no paid accounts.
People who skip ntfy still get a slower backup alert from Huddle itself: the phone checks now and then (Android about every 15 minutes, iPhone whenever iOS decides, often only a few times a day). It doesn't run if the app was swiped closed.

## What's in this release
- Free instant notifications through the ntfy app, with a background check as a backup.
- Shared family calendar. Events can be all day or have a start and end time, and can repeat daily, weekly, monthly or yearly, forever or for 1 month, 3 months or 1 year.
- **This week** repeat option for work schedules: pick the days of the week, and each day gets the same shift times.
- To-do lists you send to each other, with streaks, a weekly leaderboard and confetti.
- Live sync between phones.

## Before installing
- Run `supabase/migrations/002_recurring_events.sql` and `003_ntfy.sql` in Supabase → SQL Editor, if you haven't already. Running them twice does no harm.

## Known limits
- Only 64-bit (arm64) Android phones.
- The Android app is signed with a debug key: fine for installing directly on a phone, but not for the Play Store.
- Notifications go through ntfy.sh. The list title and the sender's name pass through its servers (kept for 12 hours). Each person's topic is a long random name, so nobody outside the family can guess it.
- Notifications built into Huddle itself (no ntfy) need an Expo project, plus Firebase for Android and a paid Apple Developer account for iPhone (see the README).
- The iPhone app is unsigned and must be re-signed every 7 days with a free Apple ID. For a permanent install, TestFlight or the App Store, you need a paid Apple Developer account and an EAS build (see the README).
