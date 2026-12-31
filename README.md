# PactPay — Accountability & Habit Stakes

Turn promises into real streaks. Create habit pacts backed by a **virtual stakes pot** and a **friend-witness pledge**, validate with live photo dares, GPS check-ins, or morning wake-up windows, and share verified proof cards with your accountability partner.

- `core.js` — Pure habit pact rules (deadlines, streaks, virtual pot totals, GPS radius, reminders).
- `monetization.js` — Free tier (2 active pacts, AdMob banner, monthly rewarded-ad bonus Joker) & PactPay Pro subscription (€3.99/mo or €24.99/yr + 3-day trial, Restore Purchases).
- `app.js` — Bilingual FR/EN mobile UI, live camera/GPS proof capture, Verified Proof Card canvas export, Streak Analytics, and in-app Privacy Policy & Terms.
- `PRIVACY_POLICY.md` & `PrivacyInfo.xcprivacy` — Apple App Store & Google Play privacy compliance.
- `APP_STORE_METADATA.md` — FR & EN store listings, keywords, privacy labels, and UGC marketing hooks.

## Tests
```bash
node --test tests/*.test.js
```
