## Install (Android)
Download **Huddle-x.y.z.apk** below on the phone and open it. Allow "Install unknown apps" if asked. It installs over an earlier version and keeps you signed in.

## What's in this release
- Shared family calendar. Events can be all day or have a start and end time, and can repeat daily, weekly, monthly or yearly, forever or for 1 month, 3 months or 1 year.
- **This week** repeat option for work schedules: pick the days of the week, and each day gets the same shift times.
- To-do lists you send to each other, with streaks, a weekly leaderboard and confetti.
- Live sync between phones.

## Before installing
- Run `supabase/migrations/002_recurring_events.sql` in Supabase → SQL Editor once, if you haven't already.

## Known limits
- Only 64-bit (arm64) Android phones.
- Signed with a debug key: fine for installing directly on a phone, but not for the Play Store.
- Push notifications aren't set up yet. They need an Expo project ID and a Firebase `google-services.json` (see the README).
- No iPhone build yet. That needs a paid Apple Developer account.
