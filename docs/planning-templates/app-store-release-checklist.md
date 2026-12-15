<!--
Run before AND during any app-store submission (Apple App Store / Google Play).
Unlike the per-screen checklists, this one is per-RELEASE — run it once per
version bump, not per feature. Distilled from real CalcEI submissions,
including a real 4-point rejection and its fixes.
-->

# App Store / Play Store release checklist

## A. Before building

- [ ] **Version/build number bumped on every platform you're submitting to**
      (iOS build number, Android version code, `app.json`/`package.json`
      version string) — check these are consistent with each other, a
      mismatch is a common source of confused submissions.
- [ ] **iOS: the marketing version string (`CFBundleShortVersionString`,
      `expo.version`/`expo.ios.version`) must be higher than the last
      *approved* version, not just the last one you submitted — Apple
      closes a version's "pre-release train" to new build uploads the
      moment any build under it gets approved, even if you only want to
      ship a bug-fix build with the same marketing version.** Confirmed
      real failure on CalcEI: version 1.5.0 build 34 was approved, a later
      build 35 (same 1.5.0, higher build number, auto-incremented by EAS's
      `appVersionSource: "remote"` + `autoIncrement: true`) uploaded fine
      via `eas submit` with no error — the rejection only surfaces later,
      in App Store Connect's TestFlight tab, as two errors together:
      `90186: Invalid Pre-Release Train — The train version 'X.Y.Z' is
      closed for new build submissions` and `90062: This bundle is invalid
      ... must contain a higher version than ... the previously approved
      version`. `eas submit` reporting "Submitted" successfully does NOT
      mean Apple accepted it long-term — it only confirms the upload step;
      the train-closed rejection happens during Apple's own processing
      afterward and has to be checked for separately (TestFlight tab, or
      the email Apple sends). Fix: bump just the marketing version (e.g.
      `1.5.0` → `1.5.1`) — the build number can keep auto-incrementing
      independently. **If only one platform needs the bump** (the other's
      build hasn't been submitted/approved yet and doesn't need to match),
      Expo supports a per-platform override: set `expo.ios.version` (or
      `expo.android.version`) in `app.json` — it takes precedence over the
      shared top-level `expo.version` for that platform only, confirmed via
      `@expo/config-plugins`' own `ios/Version.js`
      (`expoConfigProperty: 'version | ios.version'`) and `android/
      Version.js` (`config.android?.version ?? config.version`) — no need
      to bump both platforms' marketing version in lockstep just because
      one of them hit this.
- [ ] **`expo-doctor` (or platform equivalent) clean** before kicking off a
      build — a patch-version mismatch here can silently break a production
      build in a way a dev sandbox never shows.
- [ ] **Native config audited**, not guessed — grep `app.json`/`app.config`
      and installed package manifests for anything that changed since the
      last build (new permissions, new config plugins, changed deep-link
      schemes). Never trust a build to "just work" off memory of the last
      release.
- [ ] **No dependency- or config-implied `<uses-feature required="true">`
      restricting install availability.** Android's manifest merger
      auto-adds a *required* hardware-feature declaration whenever it can
      infer one, even if nobody in the project wrote it and the app doesn't
      actually need that hardware. Two distinct triggers seen so far:
      (1) a library declaring an Android permission (e.g.
      `ACCESS_WIFI_STATE`) implies the matching hardware feature; (2) the
      app's own `app.json`/manifest config can imply one too — a fixed
      `"orientation": "portrait"` (or `"landscape"`) implies
      `android.hardware.screen.portrait`/`.landscape` as required, which
      blocks tablets/desktops/Android XR even though the app just renders
      fine in whatever orientation the device provides. Google Play flags
      this at upload ("Required hardware feature declarations are
      restricting your app's availability") rather than at build time, so it
      won't show up until you try to send the release for review. Real
      examples: CuanDesk's `@react-native-community/netinfo` dependency
      (network-state only) implied `android.hardware.wifi` is required
      (would've blocked cellular-only devices); CalcEI's portrait-locked
      `app.json` implied `android.hardware.screen.portrait` is required
      (would've blocked tablet/desktop/XR devices). Fix is a small config
      plugin adding an explicit `<uses-feature android:name="..."
      android:required="false"/>` for the implied feature — your own
      explicit declaration overrides the implied one, *if* no library
      explicitly declares its own conflicting `required="true"` tag (check
      the library's manifest for that before assuming the override will
      win). Verify via `expo prebuild` (not a full Gradle build) and grep
      the generated `AndroidManifest.xml` for the feature tag before
      spending a build on it, especially when monthly build quota is tight.
- [ ] **Store metadata URLs point at the current canonical domain** —
      Privacy Policy URL, Support URL, Terms of Service URL (if any) — in
      both App Store Connect and Play Console, for every locale listed, not
      just the default one. If the backing pages moved to a new domain
      recently, this is the easiest thing to forget to update.
- [ ] **Screenshots are current** — if any UI changed since the last
      screenshot set was taken, retake them before submitting; a visibly
      stale screenshot is a common source of user confusion/complaints even
      when it doesn't block review outright.
- [ ] **iOS screenshot pixel dimensions match the exact display class App
      Store Connect lists, not just "looks close enough."** Apple's iPhone
      screenshot slots split into two *unrelated* aspect-ratio families, not
      one scaled-down pair: "Medium display" (6.1"/6.3", Dynamic Island)
      accepts 1179×2556 *or* 1206×2622; "Large display" (6.5"/6.7"/6.9")
      accepts 1290×2796, 1320×2868, *or* 1260×2736. 1179×2556 pairs with
      1290×2796 (the non-Pro iPhone line's aspect ratio); 1206×2622 pairs
      with 1320×2868 (the Pro line's, a different ratio). Pick the Medium
      size that shares an aspect ratio with whichever Large size your
      screenshots were actually designed at — check the existing artboard's
      own w:h ratio first, don't default to Apple's first-listed option.
      Picking the wrong family stretches/crops the phone-mockup screenshot
      inside the frame. If the screenshots come from a Design-canvas
      artifact (Claude's canvas/appifact "Design" type), its PNG export
      always equals the artboard's own `w`×`h` in `canvas.json` — there is
      no size-picker in the export menu, and that menu's code is part of
      the type's locked files, so it can't be extended. To get an exact
      target size via "PNG 1x," duplicate the artboard onto its own page
      sized to the exact target pixel value: scale every inline `px` value
      by the exact width ratio (regex over `(-?\d+(?:\.\d+)?)px`, round to
      nearest int), then force the frame's own width/height to Apple's
      *official* number even if the scaled-and-rounded value is 1px off
      (the resulting sub-pixel stretch is invisible; an off-spec export can
      fail App Store Connect's exact-size check). Watch for a `.dc.html`
      file's `$preview` metadata (`data-props='{"$preview":{"width":N,
      "height":N}}'`) — it's bare numbers with no `px` suffix, so a regex
      scanning only for `px`-suffixed values silently leaves it stale; read
      one generated file back before publishing the rest to catch this.
      See [[project_calcei_store_screenshots_sizing]] for the real example.

## B. Guideline-compliance pass (the recurring rejection categories)

Apple/Google's reviewers are inconsistent but these categories recur. Check
each explicitly rather than waiting for a rejection to teach you:

- [ ] **Forced account registration (Apple 5.1.1(v)).** The app must be
      usable, and any non-account-based purchase must be purchasable,
      *without* requiring account creation first. If the app has accounts,
      consider a guest-first flow (local profile auto-provisioned on first
      launch, account creation as an opt-in "secure my account" step later)
      rather than gating the home screen behind a login wall.
- [ ] **Third-party sign-in parity (Apple 4.8).** If the app offers Google
      Sign-In (or Facebook, etc.) as a login option, it needs an equivalent
      privacy-respecting option alongside it — typically Sign in with Apple
      on iOS. Missing this is an automatic rejection, not a judgment call.
- [ ] **OAuth/social-login flows actually complete on every device class
      tested**, including tablets if `supportsTablet`/equivalent is true —
      an auth webview that can hang indefinitely on one specific device
      class is a real, previously-hit rejection reason. Put an explicit
      timeout on any `openAuthSessionAsync`-style call so a stuck webview
      fails loud instead of hanging forever.
- [ ] **Demo/reviewer account credentials in the submission notes actually
      still work**, tested fresh right before submitting — don't assume
      last release's credentials are still valid, and if the app no longer
      requires login at all (e.g. after a guest-first fix), say so explicitly
      in the review notes instead of leaving stale credentials in the field.
- [ ] **In-app purchases/subscriptions actually verify end-to-end** against
      a real device build, not just a sandboxed test — including the
      no-account case if accounts are optional.

## C. Platform-specific declarations

- [ ] **EU DSA "trader" declaration** (Apple + Google both ask for this) is
      filled out consistently across both platforms — same legal name,
      address, email, phone. If the business is a registered trader at all,
      declare every app as trader-status "yes," even one not currently
      monetized, rather than having to redo the declaration later when that
      app's monetization ships.
- [ ] **Data-safety / app-privacy forms match what the app's code actually
      does**, not a generic template — re-check this every release if data
      collection changed (new SDK, new analytics, new third-party API call).
- [ ] **Account-deletion URL (if required) is live and actually deletes
      data** — don't let a Data Safety form point at a page that doesn't
      exist yet or doesn't do what it claims.

## D. Submission tracking

- [ ] Track per-platform status somewhere durable (submitted / waiting for
      review / in review / approved / rejected) — a release that needs
      coordinated action on both stores (e.g. matching screenshots, or a
      fix that must ship to both) is easy to lose track of if only tracked
      in your head.
- [ ] On rejection: read every cited guideline number, fix the root cause
      (not just the symptom — a forced-login rejection can hide a *second*
      enforcement point server-side, e.g. a purchase-verification endpoint
      that also demands an account even after the client-side login wall is
      removed), and write the review-reply notes addressing each cited point
      directly before resubmitting.
- [ ] After approval: confirm the live store listing actually reflects what
      you expect (screenshots, description, pricing) — a delayed propagation
      or a forgotten locale can leave a stale listing live even after
      approval.

## How to use this

Section A-B run before/during the build of any release intended for
submission. Section C is mostly one-time-per-account setup, revisited only
when a new app is added or a declaration's underlying facts change (new
legal address, new monetization). Section D runs for the life of that
specific submission.
