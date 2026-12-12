# Known limitations and production readiness

## Known limitations

### Security and privacy

- **No encryption by the app.** Data is stored in a plain SQLite database inside the app
  sandbox. It is protected only by the OS sandbox and device-level encryption.
- **No app lock.** There is no passcode or biometric lock. Anyone with access to the
  unlocked device can open the app.
- **No authentication or user accounts.**
- **Backups are plain JSON.** Exported files are readable by anyone who obtains them, and
  the app warns about this. They are not encrypted or password-protected.
- **"Hide balances" is cosmetic.** It masks figures on screen only.
- **Web preview uses `localStorage`.** It is for development only and is not suitable for
  real data.

### Data and integrations

- No bank connections, card feeds or open-banking APIs. All data is entered by hand or
  imported from a Foresight JSON backup.
- No cloud sync or multi-device support. Deleting the app deletes the data.
- No payment processing.
- One currency per workspace, with no conversion and no exchange rates.
- The category list is fixed (no custom categories yet).
- CSV import is not supported. CSV export is (transactions and forecast).

### Forecasting

- Everyday spending is a monthly estimate, not learned from history.
- Interest on savings and investment growth is not projected. Asset values change only
  when you update them.
- Taxes are not modelled. Income is entered after tax.
- Variable bills use the amount you enter, not a range.
- Financing calculations use standard amortisation from the APR or total cost you supply.
  Lender-specific rules (deferred interest, promotional periods, compounding conventions)
  are not modelled.

### Platform and verification

- **Not run on a physical device, iOS simulator or Android emulator.**
- **No native build** has been produced (Xcode, Gradle or EAS). Only the JavaScript bundles
  for iOS and Android were exported, which shows the code bundles, not that the app
  installs or runs.
- UI checks were done in the web preview at phone-sized viewports using Playwright and
  Chromium.
- No screen-reader testing with VoiceOver or TalkBack.
- English only. Dark theme only.
- No local notifications.
- Bundle identifiers are placeholders (`com.example.foresight`). Icons and splash are
  placeholders.

## Production-readiness checklist

Items that should be done before real users store real finances in the app.

### Must have

- [ ] Run on real iOS and Android devices across small and large screens and OS versions.
      Fix keyboard, safe-area, back-navigation and date-picker issues.
- [ ] Produce native builds (EAS Build or local Xcode/Gradle) and test release builds, not
      only Expo Go.
- [ ] Decide on at-rest protection. Options include SQLCipher (or an encrypted SQLite
      build) with a key held in the Keychain or Keystore via `expo-secure-store`. Update
      every storage statement in the app once it is implemented, and not before.
- [ ] Optional app lock with `expo-local-authentication` (Face ID, Touch ID, fingerprint,
      device passcode fallback).
- [ ] Encrypted or password-protected backup export, or a clear opt-in warning flow (a
      warning exists today).
- [ ] Accessibility audit with VoiceOver and TalkBack: focus order, labels on charts,
      dynamic type, contrast on glass surfaces, reduced motion.
- [ ] Crash reporting with no financial data in payloads, with consent and a privacy policy
      that matches it.
- [ ] Final product name, bundle identifiers, icons, splash and store listing assets.
- [ ] Privacy policy and terms. Include store privacy labels stating that data is not
      collected.
- [ ] Legal review of the "not financial advice" positioning and verdict wording for target
      markets.

### Should have

- [ ] Local notifications for upcoming bills, reserve breaches and missed income.
- [ ] Custom categories (add, rename, merge, archive) with migration of existing records.
- [ ] Usability testing of verdict thresholds and wording. Tune defaults with data.
- [ ] Data migration tests for every future schema version (the runner exists; there is
      only version 1 so far).
- [ ] Performance profiling on low-end Android with large histories (thousands of
      transactions, 24-month horizon).
- [ ] End-to-end tests on device (e.g. Maestro or Detox) for onboarding, add transaction,
      mark paid, simulate and commit.
- [ ] CI pipeline running typecheck, tests and an EAS build.

### Could have

- [ ] Multi-currency with user-entered rates, clearly labelled.
- [ ] Learned everyday-spending estimates from recorded history.
- [ ] Light theme and localisation.
- [ ] Optional sync with end-to-end encryption, if ever in scope. This would be a separate
      project with its own security review.
