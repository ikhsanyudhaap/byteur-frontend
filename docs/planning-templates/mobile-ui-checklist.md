<!--
Companion to milestone-template.md. That file's 8-point checklist is the
backend/engineering quality gate (code review, security, deps, crash
reporting, tests, CI, vuln scanning). This file is the frontend/mobile-UI
equivalent — the interaction, visual, and accessibility conventions that make
an app feel consistent and "finished" screen to screen, distilled from real
incidents across two shipped apps (generalized, not tied to either one).

Two different rhythms, don't blur them:
- Section A-C: run on EVERY new screen/sheet/dialog, during the build (not a
  final-pass audit — most of these are cheap to get right the first time and
  annoying to retrofit).
- Section D: shipped ONCE per app as a native config plugin. Nothing to
  re-check per screen — every screen inherits it automatically once it's in a
  real build. Track status per app in one place, not per feature.
-->

# Mobile UI/UX checklist

## Quick reference

Read this section in full before building/auditing anything this file might
cover — one terse line per rule, no backstory, meant to actually get read
start to finish instead of skimmed past. Sections A–D below link to their
real headers for the "why"/exact details; the many thematic groupings under
"Known gotchas worth re-checking on a new app" don't have their own `##`/`###`
headers in that section (it's one long flat list) — all of them live under
that single section, searched by keyword rather than linked individually.
Added 2026-12-14, same reasoning as `ui-foundation-checklist.md`'s own Quick
reference — see `feedback_memory_is_not_prevention_verify_on_device.md` in
memory: this index makes the file skimmable, it does not substitute for
actually rendering and looking at the result before calling work done.

**A. Visual design & consistency** — [§](#a-visual-design--consistency)
- Define design tokens (colors, spacing, type scale) once and import everywhere — no hardcoded hex/px per screen.
- Check WCAG AA contrast in BOTH light and dark mode — tuning one mode doesn't guarantee the other was re-checked.
- Make an enabled/disabled icon pair actually distinguishable at real render size — jump the enabled state to a high-contrast token rather than the next step down from disabled.
- Don't reuse a screen's accentColor/gradient variable (tuned for white-on-saturated-color) directly as text/icon color on a neutral surface — that needs the opposite blend, toward the theme's text color, not toward black; once found once, grep every other use of that variable and fix them together.
- Draw a user-picked/arbitrary color icon as tinted background (color+alpha) + full-saturation icon, never solid-fill background + fixed icon color — the self-contrasting pattern holds in both themes with no per-combination checking.
- Give a shared text style reused across rows its own sensible default color — don't rely on every call site to override it, since one miss is invisible in light mode and unreadable in dark mode.
- Apply one app-wide font system through a single wrapper component, not ad-hoc fontFamily strings per screen.
- Use tabular (monospace) digits for anything column-aligned; switch to proportional digits for a large standalone hero number.
- Keep button/CTA labels short, one action verb, no "X & Y" concatenation — check length in every supported language.
- Sort any type/category picker or management list alphabetically by the TRANSLATED label at render time, never insertion/seed order — exception: a feature that gives the user manual reorder control, where alphabetical is only the default/backfill; this also applies to hardcoded static feature/perk lists shown to the user.
- Render a logomark/icon under ~150px as inline SVG/vector, never raster — large/full-bleed surfaces (splash, banners) are fine as baked PNG.
- Make every place the logo/brand mark appears match the canonical app icon's background, shape, and icon color — regenerate every derived asset from one canonical source, set an explicit monochromeImage for Android 13+ icon theming, and verify on a real device rather than assuming the source PNG is enough. Exception: in an app with a theme color picker, the logo tile on the app's own screens follows the picked color.
- Give any status conveyed by color a second cue (icon, text, position) — never color alone.
- Use one consistent color for a given semantic action app-wide — a deliberate deviation should be a recorded decision, not silent drift.
- Run an alignment/spacing pass before shipping any visual refresh.
- Split a row combining 2+ variable-length meta fields into separate numberOfLines={1} lines instead of one wrapping string, especially next to a vertically-centered fixed element.
- Re-check every text color inside a card/row whose background swaps by state — a shared text color tuned for one state can go unreadable in another.
- Reserve space for the longest state's content in a card whose content differs by state, so it doesn't visibly grow/shrink on state change.
- Default a pill/chip label to numberOfLines={1} so a longer translation doesn't silently wrap to a second line.
- Give any auto-growing multiline field an explicit maxHeight, not just minHeight, or unbounded paste/typing stretches the field and fights the outer scroll gesture.
- Keep a field's visible label and placeholder text as separate i18n keys — never share one, even across different screens.
- Use sentence case for placeholder text and Title Case for titles/labels/buttons.
- Never let placeholder text mirror the exact value it's confirming against (e.g. a "type X to confirm" field whose placeholder is literal X) — use a generic format hint instead.
- Give every row in one visually uniform list the same leading-icon treatment, and re-check divider indents calculated from icon width once an icon is added.
- Use justifyContent:'space-between' (not a fixed gap) for a label-value stat row so the value pins to the right edge regardless of row width.

**B. Per-screen interaction completeness** — [§](#b-per-screen-interaction-completeness)
- Cover every discard-trigger path (close button, hardware back via onRequestClose, any toggle doubling as exit) with the same confirm — route them all through one shared function, not duplicated per site.
- Memoize that shared discard function and list it in the hardware-back effect's dependencies — a stale handler can miss cleaning up a draft item created silently (e.g. on first file attach).
- Apply haptic feedback consistently on every interactive element, including buttons inside confirm dialogs — fire it directly in onPress (not nested inside a conditional callback), and don't forget external Linking.openURL links sitting next to buttons that have haptics.
- Give every password field an eye-toggle icon with a state-flipping accessibility label.
- Add an explicit paste button with haptic to code/OTP/verification-code fields specifically — don't rely solely on the OS clipboard-suggestion banner, and don't add it to general text inputs.
- Give every search box a search icon (magnifying glass) at its left end: 16-18px in the same secondary text color as the clear icon, always shown, decorative (no press action), from the app's own icon set, with the same small gap to the text on every search box in the app. Set `paddingHorizontal: 0` (or `padding: 0`) on the `TextInput`: Android adds 4dp of its own on each side, which makes the gap too wide (measured on a phone, CalcEI). Keep the placeholder short enough to fit in EN and ID, especially when sort/select buttons share the row; a single-line `TextInput` ends a too-long placeholder with "..." by itself (React Native 0.88), so don't cut the string by hand. Reference: ByteUR `per-app.tsx`. Missed on CalcEI's Activity tab, 2026-12-25.
- Give every search box a clear icon at its right end: a filled circle with an X, 16-18px in secondary text color, shown only while there is text, with `hitSlop` 10, a light haptic and its own "Clear search" label in EN and ID. Keep enough right padding so long text never runs under it. Reference: ByteUR `per-app.tsx`. Missed in a mockup, 2026-12-24.
- Never use a bottom-sheet Modal for anything with text input — use a full route screen instead; a simple centered no-input popup is the one exception.
- Scope hardware-back interception with useFocusEffect, not a plain useEffect — a plain effect's listener stays active while merely mounted and can hijack a different screen pushed on top.
- Reuse the app's one existing modal/push transition preset rather than inventing a new one per screen; gate content render on the transition finishing (not just the fetch resolving) if the screen fetches data on mount.
- Build all three of loading/empty/error states; clear any busy flag in a finally, not only on error; gate multiple independent async sources behind one combined loading state rather than a staggered reveal; give a permission-gated screen its own explicit isLoading distinct from a derived empty check; show a busy spinner the instant the flag flips rather than waiting on a press-release animation; pair with a justSucceeded hold for any button whose success path navigates away.
- Give every failed fetch a retry affordance (pull-to-refresh or a visible button).
- Show a clear visible message on offline/no-connection failure, never a silent one.
- Dismiss the keyboard on scroll or tap-outside for any form.
- Handle safe areas on every full-screen route, especially ones bypassing normal header/tab-bar chrome.
- Add bilingual coverage for every new string as part of building the feature, not as a follow-up — a standalone surface (web page, marketing site) needs its own locale mechanism from scratch.
- Require re-authentication (password/biometric, separate from the intent-confirm) before any irreversible already-committed action, for every account with a real credential to check.
- Show a visible, non-haptic success confirmation for any action that finishes without navigating away, matching whatever pattern a sibling action on the same screen already uses — doubly true for destructive actions.
- Add a search + sort control to any list of 10+ homogeneous items — client-side filtering, a sort-trigger icon that reflects the active mode, and a default sort matching the list's prior natural order.
- Debounce the derived filter computation, not the input itself — bind the TextInput to raw keystrokes, filter off a debounced copy (~300ms); the same debounce applies when search drives a server request instead of a local filter; skip it only for a genuinely tiny list.
- Guard any setInterval poll against a real backend with a sequence-number check against its own overlapping requests, not just a cancelled-on-unmount flag — unnecessary for a local SQLite/native-module poll with no real network latency.

**C. Accessibility (per element, not per screen/file)** — [§](#c-accessibility-per-element-not-per-screenfile)
- Audit per interactive element, not per file/screen — a screen-level pass can miss individually unlabeled controls.
- Give every icon-only control an explicit accessibility label.
- Give a button whose accessible name comes from a visible Text child a label that survives every visual state — it loses that name the instant the Text is swapped for a bare spinner.
- Merge a composite row (several text nodes describing one item) into one accessible block with a single composed label.
- Give toggles, checkboxes, and pickers a real role and live state, not just a label.
- Make sure sensitive data respected by a "hide amounts"-style privacy mode is also masked inside accessibility labels.
- Add a regression-guard test scanning every touchable for a missing label once the backlog is clear.

**D. Native platform capabilities (shipped once per app)** — [§](#d-native-platform-capabilities-shipped-once-per-app)
- Ship Android's high-refresh-rate config plugin AND iOS ProMotion separately — don't assume shipping one covers the other.
- Verify faster modal/transition timing on a real build only, never a dev-client/Expo-Go sandbox.
- Don't assume a `slide_from_right` push on plain `'card'` only animates the incoming screen — it animates both, and an override touching only the `_right`-named files leaves the outgoing screen at stock duration (a real mismatch); use `presentation:'transparentModal'` instead so the screen underneath never animates at all.
- Keep the native window background synced to the resolved in-JS theme (`expo-system-ui`'s `SystemUI.setBackgroundColorAsync` in a useEffect) — otherwise Android paints the OS-driven color during transitions regardless of the app's own theme; a dependency sitting in package.json isn't the same as it being wired up, grep for the actual call.
- Set `app.json`'s `userInterfaceStyle` to `"automatic"`, never hardcoded, on any app with in-JS dark mode, and sync it back at runtime via `Appearance.setColorScheme()`.
- Pass `"unspecified"`/`"auto"` to `Appearance.setColorScheme()` to release the override when mode is "system" — never a concrete light/dark value in that mode, and never null/undefined (crashes the native bridge).
- Add a back-button exit confirmation on every true root screen (tab navigator's Home, signed-out login) via `BackHandler` inside `useFocusEffect` — doesn't carry over to a new app automatically, must be ported explicitly every time.
- Call `SplashScreen.setOptions({ duration: 0 })` right after `preventAutoHideAsync()` — the library's native Android exit handler always fades the splash 400ms by default regardless of the (iOS-only) `fade` option.
- Build a cold-start splash→content fade as a flat cover view fading its own opacity out (matching the app's own background), not by fading the real content's opacity in — animating the first paint pass is janky.
- Re-run this whole native-capabilities section explicitly on every new app — being standard elsewhere doesn't make it present by default; when porting a transition-override plugin, check what it actually overrides rather than carrying over dead resource files.

**Known gotchas worth re-checking on a new app** — all of the below live in
that one section further down, grouped here by theme (not an existing
sub-structure in the source — the real section is one flat list):

*Date/period pickers*
- Make a picker's "earliest available" bound match the picker's own granularity, not a coarser proxy (e.g. a month-level floor derived only from a year, not the real earliest month).
- On a backend-driven app, don't assume a client-computed "earliest record" bound is free — check for a cheaper existing proxy (an account/tenant creation date) before adding a new query.
- Thread the same earliest-bound value into EVERY picker variant in a multi-granularity filter (day, month, year, custom range), not just the one fixed first, and clamp the anchor to that bound in the type-switch handler itself.
- Audit every OTHER independent picker elsewhere in the app for the same hardcoded-floor bug — fixing one picker doesn't fix the others.

*Floating/absolute tab bars & layout clearance*
- Give any bottom-pinned element (a sticky footer, a side panel) the same bottom clearance the screen's main scrollable content already uses to clear a `position:"absolute"` floating tab bar — pure-flexbox-correct layout can still land hidden behind it.
- Reserve space for a floating/absolute tab bar in any screen that vertically centers its content (`justifyContent:'center'`) — centering against the full screen height (including the hidden area behind the bar) visibly pulls content low.

*Icon/asset viewBox, padding & brand consistency*
- Don't reuse a different icon's viewBox/padding by copy-paste across contexts — only an Android adaptive launcher icon needs the ~33-40% safe-zone padding; notification icons, iOS app icons, favicons, shortcut icons, and in-app logomark components all display the full canvas and go visibly undersized if padded the same way.
- Measure a glyph's real bounding-box-to-canvas ratio before trusting any inherited viewBox, especially for a reusable logomark component where the bug breaks every call site's `size` contract, not just one asset.
- Verify the logo inside the app is always a white mark on a solid tile, never the ordinary icon-chip tint. The tile doesn't change between light and dark mode; in an app with a theme color picker it follows the picked color (user's decision, 2026-12-25), otherwise it stays the app icon's color.
- Treat a semantic/identity color (a media-kind badge, a status chip) as a fixed hue sourced from a separate palette, never the user's selectable theme accent — only chrome elements (buttons, active-tab tint) should follow the accent.

*Modals, keyboards & cross-window coordinates*
- Open the keyboard on every text field on a real phone and check that both the field and the main button stay visible — Android's `resize` setting didn't shrink the layout in Mumet (SDK 58); pad the screen by the keyboard height and scroll the focused field into view.
- Don't assume a container measurement and a system event's coordinates (e.g. the keyboard's position) share a coordinate space just because they're nearby in code — a transparent/overlay Android modal renders in its own native window.
- Don't add the ScrollView's current scroll offset on top of an already-absolute `measureLayout` result — that double-counts the offset and overshoots on a form scrolled deep already.
- Check the real sibling-app source before matching a shared "popup backdrop" padding value — different popup *shapes* (a compact picker menu vs. a content dialog) use different values even within one app; grep every `<Modal>` usage and classify each by shape before fixing.

*Cross-app code duplication & dependencies*
- Grep every sibling app for the same independently-ported file/pattern before calling a bug fully closed — a component copied (not shared via a real package) across apps drifts silently once fixed in only one.
- Check whether a dependency flagged "unused" is actually a transitive runtime requirement before deleting it — usage-detection tools have a real false-positive rate here.

*Saving, sharing & re-opening files (Expo)*
- Keep a "Download / Share" popup open underneath the system folder picker or share sheet; on iOS, presenting one while a Modal is closing can silently fail.
- Detect a cancelled folder picker by its error message, not its code — R8 renames the class the Android code is derived from.
- Never pass an app-made filename's URI through route params as-is; copy the file to a plain cache name first.
- Never delete a "thumbnail" without checking it isn't the real file itself.
- Make a tappable card's main area a sibling of its icon buttons, not a button wrapped around them.

*Gesture & press handling*
- Never conditionally swap a press-and-hold button's child icon for a different component based on pressed state — swapping component types unmounts the touched native view mid-gesture and can silently break onPressOut; toggle opacity on permanently-mounted stacked views instead, and memoize handlers with useCallback.
- Block a new press while an async confirm step from a press-and-hold release is pending — dragging out then back in re-fires onPressIn for the same unlifted touch and can start a second action underneath the still-open confirm.
- Render an independent touchable (e.g. per-row arrow buttons) as a SIBLING of a GestureDetector-wrapped view, not a descendant — the outer gesture can intercept the inner Pressable's touch.
- Move any border (`borderTopWidth`/`borderBottomWidth`) off a PressScale's own `style` and onto a static wrapping View — baking it into the same prop the scale transform applies to visibly distorts the line on press.
- A drag gesture's view-relative touch coordinate (`e.y`/`e.x`) can be unreliable at a delayed-activation transition — pair the absolute coordinate with a real `measureInWindow()` call, not Reanimated's synchronous `measure()`.
- Don't treat a layout constant explicitly documented as a generous upper-bound estimate as pixel-accurate for index-based position math — measure the real value once instead.
- Render a dragged list element as a floating overlay fully decoupled from the list's own relayout, not as a compensating transform trying to cancel an inherently asynchronous reposition.
- Disable a scrollable list's native scroll responder (`scrollEnabled={false}`) during an active drag if a programmatic auto-scroll is also firing — the two compete for the same touch and Android can read it as a lift.
- Anchor a "one unit of grace past a limit" budget to a fixed reference point for the whole gesture, not a counter reset by every entry/exit of the triggering condition — a condition that flickers true/false/true will exploit a resettable counter indefinitely.
- Prefer simple tap-based up/down reorder controls over a full press-and-hold drag gesture with auto-scroll, unless the product genuinely needs free-form drag-anywhere positioning — the simple version avoids an entire class of auto-scroll/platform-specific bugs.

*Shared components & state-driven styling*
- Don't give a component reused in more than one container a static unconditional background tuned for only one of them — gate it on the specific interactive state that actually needs it.
- Keep a manual-transform-driven element's motion on the same timeline (same duration) as a separate automatic layout-transition animating its siblings, or it visibly snaps ahead of/behind them.
- Don't derive a screen's display values directly from a live auth/session context that clears before the screen unmounts on logout — freeze the last known-good values in a ref and fall back to that snapshot.
- Give a busy row only ONE loading indicator for its action — don't show a spinner on both the triggering row and the actual confirm button.
- Give a row label `flexShrink: 1` (plus an explicit row `gap`), not just `justifyContent:'space-between'` — without it, a wrapping label pushes a trailing chevron out past the row's padding instead of wrapping in place.
- Wire a footer Cancel button to actually close/navigate back through the same discard-confirm path the X/back button uses — don't just reset local form state while leaving the screen open.

*Animations & transitions*
- Opening a mode that adds controls to every row of a long FlatList (checkboxes, arrows): give them to the on-screen rows first and to the other mounted rows about 400ms later. Reanimated starts its clock before the new views are on screen, so adding 100+ rows' controls at once can use up a 200ms `entering` animation before its first frame, and it only shows "sometimes" (CalcEI Activity, 2026-12-24; found by reading the code, not measured on a phone yet).
- Use `presentation:'transparentModal'` for a secondary screen that should read as sliding in over a screen that stays put — it never runs any enter/exit animation on the screen underneath, sidestepping the `_left`/`_right` anim-file-pairing question entirely.
- Add `android:zAdjustment="top"` to a custom pop/close animation resource for a shift+cross-fade "both screens move" transition, or the reappearing screen draws over the closing one during the pop.
- Reserve the "both screens move" shift+cross-fade treatment for a screen that should read as genuine two-screen motion; keep POS/fast-input contexts on the lightest/fastest preset instead.
- Watch for a stale-binary false negative when testing a transition-plugin change on an existing dev-client build — a live Metro JS reload still resolves against whatever anim resources were compiled into that older binary.
- Replace a prop-mirroring `useEffect(() => setState(propValue), [propValue])` with a `key` on the component instead — it's the textbook anti-pattern and gets flagged by React Compiler's own lint rule.
- Use a dependency-free `useEffect(() => { ref.current = false; })` (no array) to reset a one-shot "suppress this render's animation" ref — resetting it via an effect keyed on a specific value gets stuck permanently true if a concurrent change leaves that value unchanged.
- A deliberate one-row move (arrow tap) may slide: turn `LinearTransition` on for only the two rows involved, change the data one frame later, then turn it off.
- Gate any animation/behavior scoped to one specific trigger (a search filter) against every OTHER state change the same shared row component re-renders for, or it fires on all of them — but treat the gating technique itself as unsafe: a suppress-ref resets after the triggering render while FlatList/FlashList fill in further rows across later internal batches that read the flag after it's already reset, producing ghosting/stutter either way.
- Standing rule: do not add `entering`/`exiting`/`layout` row animation to a FlatList/FlashList row for filter/search/sort-driven changes in any app — it has failed on both list types; swap the list instantly instead, and use a different mechanism (animating only visible rows, or a library with first-class move support) if smooth reflow is wanted later.
- Reordering by timestamp must handle entries that share the same time (space them out) — never let an enabled arrow silently do nothing.
- Give dark mode its own (smaller) shadow/glow opacity values rather than assuming one number works for both themes — a brand-color glow that's a brighter shade in dark mode compounds against the darker surface behind it.

*Loading/empty states & async data*
- Add `flexGrow: 1` to a ScrollView/FlashList's `contentContainerStyle` before a centering wrapper (`flex:1, alignItems/justifyContent:'center'`) can actually center a loading spinner — those containers size to content by default and silently collapse the wrapper to zero height; also check for a separate early-return `if (loading) return (...)` branch that a ternary-pattern grep would miss.
- Write a day-bucketed history/analytics store's "today" row explicitly on every screen focus if it's populated by a backfill loop that by design never reaches today — otherwise the most-recent entry lags one real day behind forever, which looks like (but isn't) a timezone bug.
- Add an `AppState` "active" listener alongside `useFocusEffect` on any screen that deep-links out to an external system Settings screen for a permission grant — `useFocusEffect` alone doesn't fire on app foreground/background, only in-app navigation.

*Session, navigation & routing*
- Defer a second `router.x()` call to the next frame (`requestAnimationFrame`) when it's issued right after a first one in the same synchronous handler — same-tick navigation intents get batched into one blended transition instead of running as two clean ones.
- Never let a deep link into a `transparentModal`-presented screen resolve as a Stack navigator's own cold-start initial route — route it through a made-up path with a manual Linking listener, staged until a real default route has rendered, since automatic linking resolution can't be told to wait.
- Re-sync a screen's state derived from route params via a `useEffect` keyed on that param, not only a `useState` initializer — the initializer only reads params once at mount, so a repeat deep link/shortcut tap landing on the same already-mounted instance with different params silently does nothing.
- Make a home-screen widget's deep-link target a REAL matched route rather than a deliberately-unmatched path — expo-router's own linking resolution intercepts an unmatched path independently of any app-level Linking listener and resets to its generic Unmatched Route screen, winning the race regardless of listener order.
- Pair a live notification-tap listener with a one-time `getLastNotificationResponseAsync()` check (and clear it after handling) — a genuinely cold (fully killed) launch caused by the tap never fires the live listener at all.
- Persist a PIN/biometric lock's "last unlocked at" timestamp to disk and check it on any fresh lock-context mount, not just the live `AppState` listener — an in-memory grace-period ref doesn't survive a process cold-started by an external path like a widget button.
- Set `statusBarStyle` explicitly on the root navigator's `screenOptions` to match the app's own theme — native-stack manages iOS status bar style itself and can silently follow the OS appearance instead of `expo-status-bar`'s component. On iOS also set `UIViewControllerBasedStatusBarAppearance: true` in `ios.infoPlist`.
- Register a quick-action/shortcut listener at module scope as the very first import in the root layout (ahead of heavier imports) on iOS SDK 58+ — the scene lifecycle delivers a cold-launch shortcut tap before any React-effect-based listener exists, and the synchronous "initial" constant isn't a safe fallback either.

*Android native config: resources, permissions & background services*
- Test any long job (video export, upload, big import) on a real phone while opening several other apps, not just the home screen — Android can freeze the app, and a hardware video encoder may never recover (Mumet, 2026-12-24: stuck at 0% for good). A long job the user may walk away from needs a foreground service, but on Xiaomi/HyperOS that isn't enough: opening a second app after leaving froze it anyway (check `dumpsys greezer`). Also detect a stalled job when the app comes back (compare the position reached, not whether events arrive), stop it, run it again and say so.
- Start a foreground service with `startService` when the app is on screen; `startForegroundService` crashes the app if the job ends before the service is up. Android 15+ also needs `onTimeout` handled, and Play Console needs a declaration per service type.
- iPhone progress outside the app (Live Activity): from SDK 58, Expo's own `expo-widgets` builds it from TypeScript, no hand-written Swift extension (read from its source for Mumet, 2026-12-24; not built yet). Don't list it in the plugin's `widgets`; exclude `expo-widgets` and `@expo/ui` from Android autolinking if Android doesn't use them; set a stale date so it can say "Paused" while iOS has the app suspended; end leftovers at app start; never show a file name. It does not keep the app running. The new extension needs its own signing profile and app group, so expect to sign in to Apple for the first build.
- Add a static `AndroidManifest.xml` `<meta-data>` reference for any resource looked up dynamically by string name at runtime (app shortcuts, a notification icon by ID) once resource shrinking is enabled — a `tools:keep` rule alone is not reliably honored; verify by inspecting the actual built `.aab`/`.apk`, not just a prebuild dry run.
- Explicitly force a reconnect (e.g. `requestRebind`) the moment a special-access permission (Notification Access, Accessibility Service, VPN, Device Admin) transitions from not-granted to granted — the OS doesn't reliably reconnect a long-lived background service/listener on its own, and the permission-check API reporting "granted" doesn't mean the live connection came back.
- Guard a config plugin's read of a file generated by ANOTHER plugin with `fs.existsSync()` and skip gracefully — EAS evaluates every plugin in the array during cross-platform fingerprinting regardless of the platform flag actually being built, so an Android-only plugin's file read can crash even an iOS-only build.
- Don't assume two plugins' `withDangerousMod` calls for the same platform execute in `app.json`'s array order — move a dependency on another plugin's dangerousMod-written output into a "safe"/typed mod instead, which always runs after the whole dangerousMod phase.

*React Compiler quirks*
- Add `'use no memo';` as the first line of any Android home-screen-widget component file under React Compiler — a library that invokes the component function directly outside a real render pass trips the compiler's auto-injected `useMemoCache` hook with no dispatcher active, regardless of whether it's called as JSX or a plain function.
- Don't infer a sibling app is exempt from these lint rules just because `reactCompiler` isn't set in its app.json — the compiler-aware hooks-lint rules can ship as plain static lint in a bundled ESLint config independent of whether the Babel transform itself is on; check the installed lint plugin version or just run the linter.
- Use `useState(() => value)`'s lazy initializer instead of `useRef(value).current` during render, and avoid mutating a module-level flag during render — both are rejected outright under these lint rules; often the module-level flag isn't needed at all if the component only ever mounts once by construction.
- Don't memoize a Reanimated/RNGH gesture builder whose worklets mutate SharedValues — the rule rejects every mutation line textually inside a hook-factory function even though the identical mutations are lint-clean in a plain unmemoized builder; revert to unmemoized rather than fighting it per-file.

*Android home-screen widgets*
- Pair `flex: N` with an explicit `width: 0` on every text sibling sharing a row — this library's `flex` only sets layout weight, never implicitly zeroes width the way CSS/RN flexbox does, so an unconstrained sibling can squeeze the flexed one to zero width with nothing visible at all.
- Don't rely on `adjustsFontSizeToFit` for any multi-column row where sibling content length varies row to row — there's no bound/unbound split of two columns that makes both immune to inconsistent autosize-shrinking across rows; use a fixed font size with `truncate="END"` instead, and know the autosize floor is 1sp (can collapse to a near-invisible sliver, not a graceful truncation).
- Give a larger widget tier its own dedicated component with its own bigger base sizes rather than relying on `adjustsFontSizeToFit` to "grow" a smaller tier's layout into the extra space — it only ever shrinks; parameterize any shared child component's font sizes as props too, or it silently keeps the smaller tier's hardcoded sizes.
- Use `justifyContent` on the row itself plus an explicit `width:'match_parent'`, not a parent's `alignItems:'center'`, to reliably center narrower row children in this library.
- Compute a logomark icon's real transparent padding and apply a negative margin to compensate — a grounded/non-full-bleed icon's built-in padding makes box-model-symmetric container spacing look visually asymmetric.
- Pre-render any icon to a white PNG and display it via `ImageWidget` — this library's headless RemoteViews tree has no icon-font glyph rendering support at all.
- Push an explicit refresh (`requestWidgetUpdate`) from event-driven moments in the host app (screen blur, a displayed value changing) on top of the OS's own hard 30-minute `updatePeriodMillis` floor, which can't be configured shorter.
- Treat each size tier (small/medium/large) of a multi-size widget as its own separately registered provider with its own name — refreshing "the widget" means one call per provider, and `maxResizeWidth`/`maxResizeHeight` are needed per tier to keep resize ranges from overlapping into the next tier's territory.
- Write every rgba color literal with the exact `", "` channel spacing this library's type requires — a CSS-habit no-space `rgba()` fails `tsc` even though it's valid CSS.
- Call this library's Android-only native module unconditionally from cross-platform code — its own shim already no-ops on iOS internally, confirmed by reading the source rather than adding a redundant `Platform.OS` guard.
- Import a shared React Context's module only via `import type` inside a widget's headless snapshot loader to avoid a circular-import crash, while reusing its storage keys/setters directly for runtime values.
- Read a "hide amounts"-style privacy toggle in a widget's data snapshot before formatting — a widget is a MORE public-glance surface than the app itself, not an exception to the masking rule.
- Re-raising a widget's registered `minWidth`/`minHeight` to fix a cramped smallest size must be paired with updating any JS-side "default size" baseline constant used for scale math, or the two drift out of sync.
- Check what happens to a widget's resting (unstretched) size, not just its stretch range, whenever multiple individually-correct resize/scale fixes are stacked together — they can combine into an unintended default-size change that reads as an unrelated regression.
- Use `eas build:view <id> --json`'s commit-hash/message fields to settle a disputed "did this revert?" question, rather than attempting to decompile a Hermes bundle (no usable disassembler in a sandboxed environment).
- Set a widget provider's `previewImage` to a real mockup of that tier's actual component tree (same icons, rows, placeholder data, correct aspect ratio) — an unset field falls back to a generic launcher-icon preview, and a generic branded card (even if on-brand) still doesn't show what the widget will actually display once placed.
- Clear the LAUNCHER's own icon cache (not the app's), or reinstall, before concluding a shipped icon fix didn't take — a launcher maintains an icon cache fully independent of any app's own storage.
- Compute both `maxResizeWidth/defaultWidth`'s real reachable ratio and the code's `maxScale` cap before "fixing" a widget that doesn't seem to grow when stretched — if the real ratio falls short of the cap, raising the cap does nothing; a multiplier applied before the cap is the actual lever.
- Size a scrollable region's own top padding visibly larger than any static gap above it to prevent an abrupt early crop on first scroll — but recognize this only delays the identical crop if the element above is genuinely fixed/pinned; the real fix there is structural (make it scroll away, or give its edge a real visual boundary).
- Treat an identical regression appearing simultaneously in a second, completely untouched sibling app as a signal to stop auditing either app's code — it rules out an app-level bug and points to something shared externally (an OS/device setting).
- Re-fit a "fixed-size" widget's fonts/icons/gaps once per render against `widgetInfo.width`/`.height`, not just the registered minimum — `resizeMode:"none"` only removes drag-resize, it doesn't guarantee the live box equals the registered default once a launcher rounds up to its own grid cell.
- Check which axis already has a centering/auto-distribution mechanism (e.g. `justifyContent:'center'` with `match_parent` height) before scaling every fixed spacing constant uniformly — an axis with no such mechanism needs its padding to scale, one that already auto-distributes doesn't.
- Inject `android:previewLayout` (API 31+) via a custom config plugin alongside `previewImage` to eliminate preview letterboxing on launchers that support it — but don't assume every launcher actually inflates it; some (e.g. a non-stock OEM launcher) silently fall back to the bitmap regardless of API level, with no code-side fix available.
- Match an in-app cover-fade's color exactly to the native splash's own background, not the app's theme background, once the native splash's own exit fade is disabled — otherwise the handoff jumps between two different colors with no animation possible across that instant.
- Re-tune an in-app cover-fade's duration once the native splash's exit fade is disabled — the shipped duration was very likely never actually validated standalone if a longer native fade was masking it the whole time.
- Re-derive a hand-rendered widget-picker preview mockup from the real component's own source constants/formulas (not a hand-copied snapshot) — otherwise it silently drifts every time the real widget's content, size, or scale multiplier changes.
- Watch for same-filename collisions between a real shipped asset and an unrelated design-mockup file in different directories — a regeneration script invoked with a bare relative path can silently resolve to the wrong one; always view the actual output before copying it over a real asset.
- Split a translucent SVG fill into `fill="rgb(...)"` + `fill-opacity` instead of a single `fill="rgba(...)"` attribute for any SVG→PNG preview rasterizer (e.g. Inkscape) — plain SVG doesn't support the rgba() functional-notation inside a presentation attribute and silently renders opaque black instead.
- Budget for widget visual polish as an iterative by-feel tuning loop against real on-device screenshots, not a derive-once-from-a-formula exercise.
- Treat a native widget's first tap right after placement/resize/rotation being silently consumed (no navigation) as the library's own deliberate size-correction behavior, not a bug in your own component code.

*Checking on a phone: Expo Go or a development build*
- Expo Go only runs apps whose native modules it includes. Without a fallback, a missing one stops the app at launch (Mumet's `react-native-audio-api`), so use a development build there. SQLCipher through `op-sqlite` (Amankeun) isn't included either.
- A sign-in that returns through a verified App Link (`https://...`) can't finish in Expo Go when the real app is installed: Android opens the installed app instead (CuanDesk's Google sign-in, 2026-12-25). Use another sign-in method for the check.
- Before opening a development build for the first time, let the dev server finish the bundle. A slow first bundle can end in a connection timeout that closes the app.

*SQL writes & dedup races*
- Wrap N sequential individual SQL writes in a loop inside one transaction, not N bare round trips — each round trip is its own commit/fsync cycle.
- Reset a "don't repeat this" dedup flag only when the tracked value actually changes, not unconditionally on every save, or re-saving the same value re-arms an alert that already fired.
- Make a "notify once" dedup flag's claim atomic via a conditional `UPDATE ... WHERE <not-already-claimed>` checked before the externally-visible action, not a plain read-then-later-write — two independent triggers (a poll, a background task) can otherwise both see "not yet done" and both act.
- Reset a budget/overrun tracker only at the point that logically owns starting over (a brand new gesture) — not inside a cleanup function shared by multiple different stop conditions, or it gets silently re-armed by one of the other triggers.

*PDF / HTML export*
- Use the class-based `File.move(destination)` API to rename `expo-print`'s already-usable output file — no need for a manual base64 round-trip unless targeting the legacy filesystem API specifically.
- Add `white-space:nowrap` to a narrow numeric export-table column whenever the formatted value can contain a literal space (a byte-size unit) — but check the actual rendered string first, since a currency format with no embedded space isn't at risk even with the identical CSS.
- Mark only the atomic unit that must not split (`tr{page-break-inside:avoid}`), never an outer multi-row table container — wrapping the whole section in `avoid` can make some PDF print engines duplicate the entire block across a page break instead of flowing it.
- Verify an HTML→PDF chart reimplementation against the actual on-screen chart it claims to mirror — a code comment stating the intent is not a guarantee it stayed in sync.

*Build tooling, lockfiles & debugging*
- Regenerate `package-lock.json` under the CI/EAS build worker's own npm version (not whatever's ambient locally) after any command that touches it — differing npm majors can resolve the lockfile differently enough to fail `npm ci` on CI while passing locally.
- Guard any module-scope code calling a browser/native-only API with a `Platform.OS !== 'web'` check or move it into an effect — Expo Router's default web static-export pass evaluates the root layout in a plain Node context even for an Android-only build, and can crash the entire build.
- Pull a failing EAS build's `logFiles` via `eas build:view <id> --json`, decode with Brotli (not gzip), and reproduce locally with `npx expo export:embed --eager` before burning another cloud build.
- Switch `onChange` to `onValueChange`/`onDismiss`/`onNeutralButtonPress` on `@react-native-community/datetimepicker` v9.2+ — the single `onChange` prop is deprecated and logs a runtime warning; check every app using the library, not just the one reported.

*i18n, forms & copy*
- Confirm a hand-rolled (non-library) `t()` function actually supports `{{placeholder}}`-style interpolation before writing a key that uses it — a plain path-lookup implementation often doesn't, and renders the literal unsubstituted text.
- Set an explicit `accessibilityLabel` on any new tappable chip/pill/input component from the moment it's written, even with a visible Text child — copying an existing component's visual structure without its accessibility props is how this slips through.
- Don't repeat a unit in a numeric input's placeholder example that's already shown as a separate fixed label next to the input.
- Check a fixed-copy label capped at `numberOfLines={1}` against the LONGER-running language's real rendered string, not just the one that happened to be eyeballed when the cap was added — the opposite failure mode from a chip sized to its own text: a container sized to the shorter language's text clips the longer one.
- Treat "this app already has the right component/convention" as a separate claim from "every screen that needs it actually uses it" — a dedicated sweep across every qualifying screen (not just recently-built ones) is what catches a convention that was never ported onto older screens.
- Name the baseline of every relative/comparative figure in the same phrase ("average over the last 7 days") — a bare number next to another value invites the reader to guess what it's measured against.

*Visual taste findings (charts, KPI tiles, hero cards)*
- Don't repeat an icon-in-a-tinted-circle on every KPI card — put the good/bad signal in the value's own text color instead of a decorative glyph beside it.
- Give a nav tile styled like a KPI card a real derived headline figure (or count) instead of leaving it blank just because its destination has no obvious single number.
- Average each item's own ratio for an aggregate progress tile (`avg(item.saved/item.target)`), not `sum(numerators)/sum(denominators)` — summing lets one large barely-started item mathematically drown out another that's nearly finished.
- Apply a "hide amounts"-style masking check directly to any derived/computed display value (a percentage, a count) — it bypasses the shared currency formatter that normally carries the masking, so it can silently leak real progress.
- Keep a full-saturation multi-stop gradient on a hero card limited to a pale tint, or drop its darkest stop — a large saturated gradient reads as decoration spent on chrome, not data.
- Give every line/trend chart at least a few scale references (y-ticks, or for a small glanceable widget, a single reference line + label at the data's own max) — a chart with literally no axis is an outright violation, not a style nitpick.
- Compute a chart's y-axis label margin from the actual longest formatted tick label, not a fixed guessed constant — a margin tuned for a short number clips a wider currency-formatted tick.
- Add a fade-edge (e.g. a trailing LinearGradient) to any horizontally-scrolling chip row with no other scroll affordance — it otherwise reads as cut-off content, not "scroll for more."
- Sort items/categories with real configured data ahead of empty/unconfigured placeholders as the primary sort key, with the user's chosen sort mode as the secondary key within each group.
- Drop a literal typed "- " used as a bullet in body text — it reads as unstyled/raw; use a real bullet character or stacked lines instead.
- Add `numberOfLines={1}` + `adjustsFontSizeToFit` + a `minimumFontScale` to any large numeric display that can keep growing — use a LOWER minimum font scale for a money value than a text label, since truncating a currency amount reads as actively misleading, not just a cosmetic nit.

*Platform quirks & misc*
- Stack sibling Views by `elevation` on Android, not `zIndex`/render order — a view with no elevation can be drawn underneath a sibling that has elevation regardless of JSX order or zIndex; give a floating element elevation higher than any shadowed sibling it needs to sit above.
- Give a FlatList/FlashList row a two-part `justifyContent:'space-between'` layout (label left, value right), not an inline "Label: value" string — a single sentence defeats column alignment even with tabular-nums digits, since the value's x-position still depends on the label's own width.
- Draw a custom hand-drawn icon's active/focused tab state as a genuinely filled counterpart, not just a recolor of the same thin outline — paint any required interior hole/line in the tab bar's live base-surface color (never hardcoded white, which breaks dark mode).
- Don't try to run an arm64-v8a Android emulator image on an x86_64 dev host — it's a hard platform limitation, not a config mistake; use a real ARM device over USB for anything architecture-sensitive instead.
- Read `Dimensions.get("window")` only inside a component/hook (or use the reactive `useWindowDimensions()` / a percentage string) — reading it at module scope can return a stale value on iOS at cold launch, background resume, or a Stage Manager/Split View resize.
- Extract a FlashList/FlatList row into a real `React.memo`'d component (and wrap every object/callback prop it receives in `useMemo`/`useCallback`) before relying on a "reuse previous object reference" optimization in the data-loading code — the optimization does nothing if the row JSX is still built inline inside `renderItem`; split any live-ticking relative-time value into its own self-ticking child so memoizing the row doesn't freeze it.
- Standardize the gap above AND below a header divider explicitly across every screen, rather than trusting whatever margin a first content element already has for its own unrelated purpose — override the margin only on that one first-rendered instance to avoid also shrinking the spacing between every other item sharing that style.
- Set `showsVerticalScrollIndicator={false}` (and the horizontal equivalent) on every ScrollView/FlatList/SectionList app-wide by default, including inside shared modals/sheets — the default scrollbar thumb's low contrast blends into a light background but reads as a bright, seemingly dark-mode-only bug against a dark one.
- Trim/scrub player: throttle seeks while dragging and seek exactly on release, pause when the screen loses focus, and fit a default End time to the clip's real length once it loads.
- Every save and delete the user confirms needs a visible failure message, and the screen stays
  open. When several things are deleted one by one, don't say "nothing was deleted": reload the
  list so it shows what is left (Amankeun, 2026-12-24).
- Before queuing a new build to test JS changes, check whether the installed development build
  still fits: diff `package.json`, `app.json` and `plugins/` since its commit. With no native
  module added and only patch updates it usually still runs; opening it is the real test.
- A denied permission (camera, microphone, notifications) must show a message with an Open
  Settings button. A silent return looks like a dead button. Say to save first when a form is
  open: iOS can restart the app when the permission changes (Amankeun, 2026-12-24).
- Add `keyboardDismissMode`/`keyboardShouldPersistTaps` to every scroll container with a text input as a day-one convention on a new app — it's cheap to apply while writing a screen and easy to simply never port into an entire new app otherwise.

## A. Visual design & consistency

- [ ] **Design tokens defined once** (colors, spacing, type scale) and imported
      everywhere — no hardcoded hex/px values sprinkled per screen.
- [ ] **WCAG AA contrast checked in BOTH light and dark mode**, not just one —
      it's easy to tune one mode, ship, and find the other was never actually
      re-checked against the new tokens.
- [ ] **An enabled/disabled pair of the same icon or control is actually
      distinguishable at its real render size**, not just numerically
      different tokens on paper. Confirmed real bug: CalcEI's per-row
      up/down arrange arrows used `onSurfaceSecondary` (enabled) vs.
      `onSurfaceTertiary` (disabled) — two adjacent grey tones in the token
      scale, genuinely hard to tell apart at a 14px icon size in dark mode,
      so a disabled arrow at the top/bottom of a reorderable group didn't
      read as disabled at all. Fix: jump the enabled state all the way to a
      high-contrast token (`onSurface`, not the next step down), so the gap
      to the disabled tone is obvious at a glance, not just technically
      different.
- [ ] **A screen's existing `accentColor`/gradient-derived variable is not
      automatically safe for a *new* icon or text element just because it's
      already in scope.** Once a screen has solved the gradient-contrast
      problem (per the gotcha above — a darken-toward-black blend, tuned for
      *white text/icon on a colored fill*, e.g. a selected chip, a hero card,
      an accent stripe), it's tempting to reach for that same variable for
      any new colored icon/text the next feature adds — but an icon or label
      sitting directly on the screen's own neutral card/surface is the
      opposite contrast direction (colored content on a light-or-dark
      neutral, not white-on-saturated-color) and needs the *other* blend
      (toward the current theme's own text color, not toward black) or it
      goes unreadably dark in whichever mode the raw gradient color is
      already dark in. The two blends are easy to conflate since both
      produce "a shade of the accent color" — the difference is which
      target they blend toward (black vs. the theme's text color) and it's
      invisible from reading the call site alone, only from actually
      looking at the rendered result in dark mode. **Once this bug is found
      in one spot, grep the whole file/feature for every other place the
      same `accentColor` variable is used as text/icon color, don't fix
      them one bug report at a time** — it's the same mistake repeated at
      each call site, not independent bugs. Confirmed real bug, found
      twice in the same session on ByteUR's History screen: first in
      `UsageRow`'s icon, Settings' `SectionTitle` icon, and a filter
      chip's value text (all fixed together), then again in a sibling
      popup's selected-option text/checkmark that was added in the same
      round but not caught until a second user report — it had the
      identical shape and would have been caught by one targeted grep
      instead of two separate fix-and-report cycles.
- [ ] **Any "icon drawn on a user-picked/arbitrary color" pattern (a debt,
      asset, category, or tag's custom color swatch) uses a tinted background +
      full-saturation icon, never a solid-fill background + fixed theme icon
      color.** A solid fill paired with one fixed icon color (e.g. a single
      `onBrandTertiary` token) has no contrast guarantee against an arbitrary
      hex from a free color-picker — some combinations will wash out
      completely in one theme even though the same combo looks fine in the
      other. The self-contrasting fix: background = `color + '22'` (~13%
      opacity) layered over the surface, icon = the same `color` at full
      strength — the icon is always drawn in a more saturated version of its
      own background, so contrast holds in both light and dark mode with zero
      per-combination checking. Confirmed real bug: CalcEI's Debts and Net
      Worth list rows used solid `item.color` fill + fixed
      `colors.onBrandTertiary` icon color (inlined per-screen, not the app's
      shared tinted-icon component) — pastel palette colors like mint/teal
      produced a near-invisible icon in dark mode. Every other list in the app
      (categories, payment methods, transactions) already used the
      shared tinted-icon component and was unaffected — when a shared
      contrast-safe icon component exists, grep for any screen that renders a
      user-colored icon *without* going through it.
- [ ] **A shared text style reused across multiple rows, where most call sites override
      `color` inline but the style object itself never sets one, silently falls back to the
      platform's default text color (black) at the one call site that doesn't override it** —
      invisible in light mode (black-on-white reads fine) and completely unreadable in dark
      mode. Confirmed real bug: CalcEI's Insights screen reused `leaderAmt` (no `color` in its
      own definition) for three different rows — Category Leaders and Debts both pass an inline
      `color` override, Payment Method Breakdown doesn't, so only that one row's amounts
      vanished against the dark surface. Fix: give the shared style its own sensible default
      color (e.g. `colors.onSurface`) rather than relying on every call site to remember an
      override — inline overrides still win where a row needs a different color (income green,
      overdue red). When auditing a shared style for this, check every call site's styles array,
      not just the ones that already look colored.
- [ ] **One app-wide font system**, applied through a single wrapper component
      (not ad-hoc `fontFamily` strings per screen) so a font swap or weight fix
      is a one-file change.
- [ ] **Tabular (monospace) digits for anything column-aligned** — tables,
      lists of amounts, repeated stat rows. Switch to proportional digits for
      a large standalone number (a goal-ring total, a hero stat) — tabular
      digits can look like a typewriter font at big sizes.
- [ ] **Button/CTA labels: short, one action verb, no "X & Y" concatenation**
      (e.g. "Reset Password", not "Reset Password & Sign In") — check length
      in every supported language, since translations often run longer than
      English and will wrap/overflow a fixed-width button first.
- [ ] **Any type/category picker or management list sorts alphabetically by
      displayed label**, not insertion/seed order — a hardcoded default list
      (debt types, asset types, transaction categories, payment methods, or
      any future taxonomy like them) is written in a logical/narrative order
      for readability in code, which reads as broken/random once shown on
      screen, especially once users can add their own custom entries (whose
      insertion order is even less predictable). Sort by `localeCompare` on
      the *translated* label at render time — in every place the list
      appears (an inline picker row AND a dedicated "Manage X" list screen if
      one exists) — not on the stored array, so a rename/edit never needs to
      reshuffle storage. Exception: a feature that deliberately gives the
      user manual control over display order (e.g. a reorderable catalog)
      uses alphabetical only as the default/backfill, with an explicit
      opt-in reorder mode layered on top — that's a conscious design choice
      for that specific feature, not a contradiction of this rule. This
      isn't only user-data pickers — a **hardcoded static feature/perk list**
      shown to the user (a paywall's "what you unlock" list, a success-screen
      summary) is written in whatever order reads best in the source file,
      which is just as much an arbitrary insertion order once rendered.
      Confirmed real instance: CalcEI's post-purchase success screen listed
      its 8 AI perks in the order they were declared in a constant array;
      sorted alphabetically by translated label at render time instead
      (re-sorts automatically on language switch, same `localeCompare`
      pattern as the picker case above).
- [ ] **Logomark/icon under ~150px renders as inline SVG/vector**, never a
      raster `<Image>`/`<img>` — raster downscale visibly pixelates at small
      sizes even from a clean source file. Large/full-bleed surfaces (splash
      screens, banners, login backgrounds) are fine staying baked PNG; the
      downscale ratio there doesn't show aliasing.
- [ ] **Every place the app's logo/brand mark appears renders with the same
      background color, shape, and icon color as the canonical app icon**
      (home-screen icon / adaptive-icon foreground+background) — push/local
      notification icons, in-app splash, favicon, etc. Regenerate every
      derived asset (notification icon, favicon, splash mark, adaptive-icon
      foreground) from the app's single canonical logo source directory
      (CalcEI: `~/calcei/docs/logo/`) rather than hand-exporting a one-off
      variant, so they can't silently drift from each other. On Android 13+,
      system-level icon theming (Material You "themed icons") can repaint an
      adaptive icon's auto-derived monochrome layer in a wallpaper-based
      accent instead of the brand color if the icon config has no explicit
      `monochromeImage`; set one explicitly (reuse the existing notification
      silhouette asset) so the shape stays locked even when the OS recolors
      it, and don't assume a notification badge you haven't looked at on a
      real device matches the brand just because the source PNG does.
- [ ] **Status conveyed by color always has a second cue** (icon, text label,
      position) — never color alone, both for accessibility and because
      color-only status is easy to misread at a glance (e.g. a budget bar
      going amber/red should also say "Near limit"/"Limit reached").
- [ ] **One consistent color for a given semantic action app-wide** — every
      destructive/delete icon the same red, every primary CTA the same fill —
      and if one screen deliberately deviates, that's a recorded design
      decision, not a silent drift to catch and "fix" later.
- [ ] **Alignment/spacing pass before shipping a visual refresh** — icon
      vertical-center vs. label baseline, consistent chip/row height, even
      padding — small misalignments are what make a screen look "off" even
      when every individual element is technically correct.
- [ ] **A list row combining 2+ variable-length meta fields into ONE line
      (e.g. "Interest Rate: X · Min. Payment: Y") next to a fixed right-
      aligned amount risks that line wrapping unpredictably** once a value
      is long enough (a big number, a longer translated unit/label) — and
      when the row also vertically centers its children (`alignItems:
      'center'`), the amount centers against whatever height the wrapped
      text happens to produce that render, landing between the wrapped
      lines and reading as if it collided with the text, even though the
      two are in separate flex columns and never literally overlap pixel-
      for-pixel. Fix: split each field onto its own explicit `Text` line
      with `numberOfLines={1}` (truncates instead of wrapping) so the left
      column's height is fixed and deterministic — only then is
      `alignItems: 'center'` safe again; centering against a block that can
      still wrap is what causes the illusion in the first place. Confirmed
      real bug: CalcEI's Debts list row combined interest rate + minimum
      payment into one wrapping string beside the balance amount — fixed by
      giving each its own capped line.
- [ ] **A card/row whose background swaps color based on state re-checks
      every text color inside it for that state too** — a "default" text
      color tuned for the card's normal (e.g. white/light) background can
      become unreadable once an active/success/error state swaps the
      background to something darker or saturated. Don't assume a shared
      style class (e.g. a generic "sub text" style reused across states) is
      still legible — check each state's actual background against the text
      color it's paired with, and give the active state its own color
      variant if not. Confirmed real instance: CuanDesk's Attendance status
      card had its clock-in timestamp drop to near-invisible once the card
      turned green (active state), because it kept the same gray tuned for
      the white idle-state card.
- [ ] **A card/container whose content differs by state reserves space for
      the LONGEST state's content in every state**, not just the one
      currently showing — otherwise the card visibly grows/shrinks the
      moment the state changes, which reads as a layout bug even though
      each state's layout is individually correct. Render the
      longer-state's extra element in every state (an invisible/opacity-0
      placeholder with the same font metrics, hidden from screen readers via
      accessibilityElementsHidden/importantForAccessibility) rather than
      conditionally omitting it. Confirmed real instance: CuanDesk's
      Attendance status card only rendered its big elapsed-timer line while
      clocked in, so tapping Clock In visibly stretched the card taller.
- [ ] **A pill/chip label (feature tag, filter chip, badge) defaults to
      `numberOfLines={1}`** — a chip's background/border is sized to wrap its
      own text by default, so a longer translated label silently wraps to a
      second line inside the pill instead of looking like a clipped short
      tag, which reads as broken on a row of otherwise-uniform chips.
      Confirmed real instance: CalcEI's paywall success screen's perk chips
      (`AI Insights and Summary`, `Pendampingan Target Tabungan`, …) had no
      `numberOfLines`, so the longer labels could wrap.
- [ ] **An auto-growing multiline text field (a paste-box, notes, a "describe
      what happened" field) gets an explicit `maxHeight`**, not just a
      `minHeight` — without a cap, pasting or typing a long passage keeps
      stretching the field (and the card/section around it) taller
      indefinitely, which both looks broken and fights the surrounding
      ScrollView for the drag gesture (touches land on the still-growing
      input instead of scrolling the page). Past the cap, the native
      multiline input scrolls its own content — no extra wiring needed.
      Confirmed real instance: CalcEI's AI Batch Add paste-text field had
      `minHeight: 180` and no `maxHeight`, so a long paste made the card
      stretch and made the outer screen hard to scroll; capped at
      `maxHeight: 220` (same pattern already used by the AI chat input).
- [ ] **A field's visible label and its placeholder text are separate i18n
      keys**, never the same string reused for both — they read differently
      (a label is a heading, a placeholder is an example/hint) and need to
      be editable independently without touching both. Reusing one key for
      both is a tell that one of them was never actually written on
      purpose. This isn't only a same-screen check: a screen can reuse
      *another* screen's field-label key as its own placeholder, which is
      the same coupling even though the two uses are far apart in the
      codebase — and it can hide for a long time if the shared value
      happens to look fine in both roles (a single capitalized word like
      "Username" reads correctly as either a label or a placeholder, so
      nothing looks visibly wrong until the wording actually needs to
      diverge). Confirmed real instances: CalcEI's `forgot-password.tsx`
      reused `change-credentials.tsx`'s own `new_password`/
      `confirm_new_password` label keys as placeholders on a screen with no
      visible label at all (did look wrong — Title Case placeholder text);
      `login.tsx`/`secure-account.tsx` reused the generic `username`/
      `password` label keys the same way (didn't look wrong, single words,
      found only by grepping every placeholder key against every label
      usage app-wide).
- [ ] **Placeholder text is sentence case; titles/labels/buttons are Title
      Case** — a placeholder capitalizes only its first letter, every other
      word stays lowercase unless it's a genuine proper noun ("Payment
      method name", not "Payment Method Name"); a screen title, field
      label, or button/action label capitalizes every word's first letter,
      unchanged. Easy to blur since both start with a capital letter, so a
      Title-Case placeholder doesn't look obviously wrong at a glance.
      Confirmed real gap: CalcEI's 4 "Manage X" add/edit screens' name
      placeholders ("Payment Method Name", "Category Name", "Debt Type
      Name", "Asset Type Name") were Title Case, and several example-style
      placeholders ("e.g. Family Car") started lowercase entirely — both
      fixed to sentence case ("Payment method name", "E.g. Family Car").
- [ ] **Placeholder text never mirrors the exact value it's confirming
      against** — a "type X to confirm" field whose placeholder *is* literal
      X (or a "new email" field whose placeholder is the account's *current*
      email) makes an empty field visually read as already correct/filled.
      Harmless on a low-stakes field, genuinely risky on a destructive-action
      confirm gate (delete-account/business "type the name" box) since the
      field looks satisfied at a glance even though it's empty and the
      submit button is actually still disabled. Use a generic format hint
      instead ("Type business name", "you@example.com"), or no placeholder
      at all when the field already has its own clear label. Confirmed real
      instance: CuanDesk's Delete Business confirm-name field and My
      Account's New Email field both did this.
- [ ] **Every row in one visually uniform list uses the same leading-icon
      treatment** — if every other row in a settings/nav list has an icon
      circle + chevron, a toggle-row or text-only row dropped into the same
      list reads as inconsistent/unfinished even though it's functionally
      fine. Give it a matching icon (and double-check any row-divider whose
      indent is calculated from the icon's width, since a divider tuned for
      an icon-less row will be mis-aligned once the icon is added).
- [ ] **A label-value stat row (e.g. "Mobile Data: 0 MB   Wi-Fi: 378 MB")
      uses `justifyContent: 'space-between'`, not a fixed `gap`.** A fixed
      gap leaves both values clustered on the left with a dead zone on the
      right, however wide the row actually is — `space-between` pins the
      first value to the left edge and the second to the right, the
      expected label-left/value-right convention for a two-column stat
      line. Cheap to default to from the start since it costs nothing when
      the row happens to be narrow enough that both layouts look similar.

## B. Per-screen interaction completeness

Run this on every new screen, sheet, dialog, or picker before calling it done:

1. **Discard/lost-work confirmation.** Any action that can silently lose
   in-progress input, a selection, or captured data (photos, a draft) needs a
   confirm-before-discard prompt — and it has to cover **every** way the
   discard can trigger, not just the visible close button. A Modal's
   `onRequestClose` is also what the hardware back button calls while it's
   open; a silent handler there discards just as much as the X button does.
   **Confirmed real gap**: a mode that grows more than one exit path over
   time (a dedicated close/X button, AND a separate header toggle that
   doubles as the same mode's on/off switch, AND hardware back) needs the
   confirm on *every* one of them — CalcEI's Activity "Selection Mode" had
   the Alert wired to hardware back only; the X button and the mode-toggle
   button's own "turn off" path both called the bare exit function directly,
   silently dropping a multi-item selection. When a feature's "off"/"close"
   logic lives in more than one place, extract it into one shared function
   that does the confirm check, and route every exit control through that
   one function — don't duplicate the bare exit call at each site.
   **Confirmed real bug (stale back handler)**: sharing the function isn't
   enough if hardware back is registered in an effect with missing
   dependencies. Amankeun's Add Item silently creates the item when a file is
   attached; its back handler depended on `dirty` alone, so editing a field
   and then attaching a file left it holding the old, empty item id, and
   Discard kept the item and its file in the vault (fixed 2026-12-20,
   `app/add-edit-item.tsx`). Memoize the discard function on everything it
   reads and list it in the effect's dependencies; treat a silenced
   `exhaustive-deps` warning on a back handler as a likely bug.
2. **Haptic feedback on every interactive element.** Pick one convention and
   apply it everywhere — e.g. light impact on Cancel/secondary actions,
   medium impact on Confirm/destructive actions, distinct success/warning/
   error notifications for async outcomes. Include buttons *inside*
   confirmation dialogs, not just the screen's primary actions. Fire the
   tap-acknowledgment haptic directly in the button's own `onPress`, not
   nested inside a conditional callback (e.g. a discard-confirmation
   handler) — nesting it means it silently stops firing on every tap and
   only fires after a confirmed discard instead. Also grep for the quiet
   outlier: an external `Linking.openURL` link (Terms, Privacy Policy) sitting
   next to other buttons that all have the haptic is easy to miss since it
   still "works" with no haptic — don't assume one's covered just because its
   sibling links on the same row are; check each one individually. Confirmed
   real instance: CalcEI's paywall's Privacy Policy link had no haptic while
   every button above/below it on the same screen did; its neighboring Terms
   of Use link (iOS-only) had the identical gap, caught in the same pass but
   initially left unfixed since only Privacy Policy was asked for — fixed
   once flagged and confirmed.
3. **Eye-toggle icon on every password/passphrase field**, with its own
   accessibility label that flips with state ("Show password"/"Hide
   password") — don't ship a password field without one, and don't ship one
   that's icon-only with no label.
4. **Explicit paste icon on code/OTP/verification-code fields** — don't rely
   solely on the OS's native "paste from clipboard?" suggestion banner, which
   is inconsistent across devices and easy to miss. Add a visible paste
   button with haptic feedback. Scope this to actual code/OTP fields, not
   general text inputs (name, email, free text) — those don't need it.
5. **No modal-sheet-with-keyboard pattern.** A framework "bottom sheet" Modal
   renders in its own native window and does not reliably follow the
   on-screen keyboard. For anything involving text input, use a full route
   screen instead (pushed normally, with its own back/close handling) — a
   simple centered popup with no text input is the one case a lightweight
   modal is still fine for (e.g. a 2-3 option choice menu).
6. **Back-button / hardware-back warning prompt**, scoped correctly. Any
   screen where backing out loses something should intercept the hardware
   back button the same way it intercepts the visible close/cancel button —
   and that interception should be scoped to when the screen actually has
   focus (e.g. gated on a focus-effect), so it doesn't accidentally also fire
   on a *different* screen pushed on top of it later. This specifically means:
   a plain `useEffect` registering a `hardwareBackPress` listener stays active
   for as long as the screen is *mounted*, not just while it's *focused* — in
   a native-stack navigator the screen underneath stays mounted when another
   screen is pushed on top of it, so its stale listener can intercept a back
   press meant for the new top screen. Use `useFocusEffect` instead. Confirmed
   real bug, found and fixed twice on the same pattern: CalcEI's `add.tsx`
   (Add Transaction, when "All Categories"/"Manage Categories" was pushed on
   top), then again later on `edit-debt.tsx`/`edit-asset.tsx` (when the
   "Manage Debt/Asset Types" shortcut was added) — the second instance was a
   regression of the exact same already-documented pattern, not a new kind of
   bug, which is why this item now spells out the mechanism instead of just
   naming the symptom.
7. **Standard transition/navigation mechanism, reused, not reinvented.** New
   screens use the app's one existing modal/push preset rather than a custom
   one-off animation per screen — consistency here is what makes the whole
   app feel like one product. Two house presets, pick by what the screen
   needs: `slide_from_right`+`transparentModal` (new screen slides in, the
   one underneath stays put — the default) for most screens, or the
   shift+cross-fade `'default'`-animation preset (both screens move, see
   the matching "Known gotchas" entry below for the exact setup and its
   `zAdjustment` gotcha) for a screen that should read as genuine
   two-screen motion — except POS/fast-input screens, which stay on the
   plain preset (or no animation) for the fastest possible feel. If a
   screen fetches data on mount, gate its content render on the navigation
   transition actually finishing (not just the fetch resolving) so an
   unlucky-timed re-render doesn't visibly jank the slide animation.
8. **Loading / empty / error states**, all three — a data-driven screen that
   only renders correctly in the populated happy-path case isn't done. Any
   async submit/save handler with a busy/loading boolean must clear it in a
   `finally` (or equivalent covering every outcome), not only in the error
   branch — a success path that relies solely on a follow-up navigation to
   visually cover the spinner leaves it stuck forever if that navigation is
   ever slow or doesn't fire (confirmed real bug: CalcEI's Secure Account
   screen). A screen with more than one independent async data source (e.g.
   a primary form/generator plus a separate "past items" list fetched in
   parallel) should gate **all** of its content behind one combined loading
   state, matching how a single-fetch sibling screen already behaves, rather
   than showing the primary content immediately and letting the secondary
   section pop in later with its own separate inline spinner — the staggered
   reveal reads as inconsistent once the app already has an established
   "wait, then show everything" pattern elsewhere. Confirmed real example:
   CuanDesk's Loyalty Push screen revealed its campaign-generator form right
   away and its Past Campaigns list a beat later; reworked to gate the whole
   screen on both being ready, matching the QR Self-Orders screen's own
   single-gate shape. A **permission-gated** screen needs its own explicit
   loading flag distinct from "genuinely empty," not just a derived check
   like `list.length === 0` — a synchronous permission check can flip
   `hasAccess` true well before an async data load (a sequential backfill
   loop, a multi-day range query) actually populates that list, so
   `hasAccess && list.length === 0` is also true during the in-between
   window, not only once loading has genuinely finished with nothing found.
   Confirmed real bug: ByteUR's History tab flashed "No completed days yet"
   on every fresh permission grant, before the backfill resolved and the
   real view replaced it. Fix: a dedicated `isLoading` state, true until
   that first load actually resolves (success or not), checked ahead of
   the empty-state branch; once resolved, leave it `false` for the rest of
   the screen's life so a later background refresh doesn't re-flash it.
   A submit button's spinner swap has its own timing lesson beyond the
   `finally` rule above — see `ui-foundation-checklist.md`'s "Press
   feedback" section, confirmed on CalcEI's register/claim-account/save
   flows. Short version: don't gate the spinner's appearance on waiting
   for the button's own press-release animation to finish, whether via a
   guessed-duration timer or a real animation-completion event — both
   were tried and both were reverted after on-device testing showed the
   press animation is too subtle to visually overlap a spinner in
   practice, so the gate only ever added a dead-air gap. Just show the
   spinner the instant the busy flag flips true. Separately, pair that
   with a `justSucceeded` hold for any button whose success path
   navigates away, so a fast action's `finally`-driven busy reset doesn't
   flash the idle label for a stray frame before the navigation starts —
   and if the action finishes before the spinner would even register,
   there may be no spinner frame at all before the screen is gone, which
   is correct, not a bug worth forcing a minimum visible duration for.
9. **Retry affordance on failure** — pull-to-refresh or a visible retry
   button when a fetch fails, so the user isn't forced to force-close or
   navigate away and back just to try again.
10. **Offline/no-connection handling** — a clear, visible message on a
    request that fails due to no connectivity, not a silent failure that
    looks like the app is broken.
11. **Keyboard-dismiss on scroll or tap-outside** for any form — standard
    mobile ergonomics; don't leave the keyboard pinned over content the user
    is trying to see.
12. **Safe-area handling** on every full-screen route, especially ones that
    don't go through the app's normal header/tab-bar chrome — check content
    doesn't collide with a notch, status bar, or home-indicator area.
13. **Bilingual (or full locale set) coverage for every new string**, added
    to all locale dictionaries as part of building the feature, not as a
    follow-up pass. A feature built as a *separate* codebase/surface from the
    main app (a standalone web page, a future marketing site) needs its own
    locale-switching mechanism from scratch — it won't inherit the main app's.
14. **Re-authentication before an irreversible, already-committed data
    action** (wipe all local data, delete the account, anything with no
    undo) — a "type DELETE to confirm" or two-tap arm/confirm pattern alone
    only proves intent, not identity: anyone holding an unlocked phone can
    tap through either. Require the account's current password (or
    biometric/PIN re-prompt) as a *separate* step from the intent-confirm,
    for every account that actually has a password to check — skip it only
    for a profile with no real credential to verify against (e.g. a
    silent/guest account with no human-known password), and let the
    existing intent-confirm stay as that profile's only gate. Confirmed
    real gap: CalcEI's Clear All Data and Delete Account both shipped with
    no password check at all until a dedicated pass added one.
15. **Visible (non-haptic) success confirmation on every action that
    finishes without navigating away** — a haptic alone is not feedback a
    user can look back at a second later, and is invisible entirely if
    their phone is on silent/vibrate-off. If a screen has a sibling action
    nearby that already shows a visible result (an inline checkmark +
    text row, a toast), match that same pattern for every other action on
    the same screen rather than leaving some of them haptic-only — an
    inconsistent mix reads as "did that work?" even when it did. Applies
    doubly to a destructive/irreversible action: the user needs explicit
    confirmation it actually completed, not just that the tap registered.
    Confirmed real gap: CalcEI's Settings screen had this exact pattern
    (`regenSuccess` → inline checkmark row) already built for "Regenerate
    Recovery Code," but "Clear All Data" right below it in the same Data
    section only fired a success haptic with no visible row at all — found
    by the user manually testing after Clear All Data finished.
16. **Search + sort control on any screen listing more than ~10 items of
    the same kind** (apps, transactions, categories — any homogeneous
    list). The house shape: a search box (icon + `TextInput`, filtering
    client-side on the already-fetched data, no new query) paired with a
    compact bordered sort-trigger button *whose icon changes to reflect
    the currently active sort mode* — not a static "sort" glyph that looks
    identical, and therefore stuck, no matter what's selected — opening a
    centered fade-in modal listing every option with a checkmark on the
    active one. Default sort mode should match whatever the list's
    "natural"/most-useful order already was before sort was added (e.g.
    highest-value-first for a usage/spend list), so adding the feature
    doesn't silently reorder what users already see on first load. Ported
    from CalcEI's `src/components/SortMenu.tsx` (used across
    Activity/Budgets/Goals) into ByteUR's App Usage screen — same
    interaction shape, re-implemented against each app's own icon set
    (MaterialCommunityIcons + Phosphor there, MaterialCommunityIcons +
    Ionicons here) rather than copied verbatim, since icon packages aren't
    guaranteed consistent across apps. The modal itself is plain
    `react-native`'s `Modal`, not a route — correctly so, since it holds no
    text input of its own (see item 5's keyboard-modal rule above); the
    *search box* sits inline in the screen's own header, never inside the
    popup.
17. **Debounce the search box's filter, not the input itself.** Bind the
    `TextInput`'s own `value`/`onChangeText` straight to the raw keystroke
    state (so typing never visibly lags), but run the actual client-side
    filter/sort off a *debounced* copy of that string (~300ms via a small
    `useDebouncedValue` hook), and put the debounced value — not the raw
    one — in that `useMemo`'s dependency array. Only the filtering waits;
    the box itself doesn't. Skip the debounce only for a genuinely tiny
    list (a handful of items) where refiltering on every keystroke is free;
    for anything list-sized (a transactions list, a category picker) do it
    by default rather than waiting for a visible stutter to justify it. Any
    other check on the screen that needs to react to typing *instantly*
    (e.g. disabling a same-day reorder control the moment a filter becomes
    active) should still read the raw, non-debounced state — only the
    expensive recompute itself needs the delay. Confirmed applied in
    CalcEI: the Activity tab's transaction search and the All Categories
    picker's search both filter a `useMemo` keyed off the debounced value.
    **The same mechanism applies when a search box drives a server
    request instead of a local filter** (a `?q=` query param, not a
    client-side `.filter()`) — debounce before firing the request, same
    hook, same reasoning (one request per pause instead of one per
    keystroke). Ported to CuanDesk: `inventory.tsx` (3 separate local
    searches — stock items, toppings, option groups, each its own
    debounced state) and `pos.tsx`'s menu search both got the shared hook;
    `orders-history.tsx` already had its own correct hand-rolled version
    of the server-request variant (a `useEffect`+`setTimeout` pair) predating
    this pass — left as-is rather than refactored onto the shared hook, since
    it was already correct.
18. **A `setInterval`-driven poll against a real backend needs a sequence
    guard against its own overlapping requests, not just a `cancelled`
    flag on unmount.** A plain `let cancelled = false` (the standard
    stale-response-after-unmount guard) does NOT protect against two
    *overlapping* ticks of the same still-mounted poll: on a slow/degraded
    connection, an older tick's response can resolve after a newer tick's
    already applied, silently reverting the screen to stale data for one
    cycle. Fix: an incrementing `useRef(0)` sequence number, bumped at the
    start of each poll; after the response resolves, bail if the captured
    value no longer matches the ref (`if (seq !== loadSeq.current) return;`)
    before applying any state. Confirmed real gap in CuanDesk: two screens
    poll a live backend every 5s (`kitchen.tsx`'s ticket board, a kitchen
    tablet — plausibly the worst WiFi in the building; `awaiting-payment.tsx`'s
    payment queue) with no such guard, while a third screen in the same
    codebase (`orders-history.tsx`) already had the identical pattern. Added
    to both. **This only applies to a real network round-trip** — a poll
    backed by a local SQLite query or native-module call (confirmed in
    ByteUR: every data hook already used the unmount-only `cancelled` flag,
    and the one continuously-polling hook, `useNetworkUsage.ts`, calls a
    native Android API, not a server) doesn't have meaningfully variable
    latency to reorder in the first place — don't add this guard
    reflexively anywhere a `cancelled` flag already exists; check whether
    the thing being awaited is actually a network request first.

## C. Accessibility (per element, not per screen/file)

- [ ] Audit **per interactive element**, not per file/screen — a file-level
      "does this screen have accessibility labels anywhere" check can pass
      while individual controls inside it are still unlabeled. Scan every
      touchable/pressable element and flag any missing a label or role,
      excluding ones explicitly marked decorative (e.g. a backdrop-only
      touchable that exists purely to catch taps, not to be a control).
- [ ] **Icon-only controls** (no visible text) get an explicit label — a
      screen reader announcing just "button" with no name is a real gap, not
      a minor one.
- [ ] **A button that relies on a visible `Text` child for its accessible
      name loses that name the instant the Text is conditionally swapped for
      a bare spinner/icon** (e.g. a submit button showing just an
      `ActivityIndicator` while busy) — either add an explicit label that
      survives every visual state, or accept this as a known, deliberate gap
      and don't let it block shipping; just don't let it happen silently.
- [ ] **Composite rows** — a list row built from several separate text nodes
      describing one logical item (name/date/amount, etc.) — are merged into
      one accessible block with a single composed label, so a screen reader
      hits it once with full context instead of as several disjointed stops.
- [ ] **Toggles, checkboxes, and pickers get a real role and live state**
      (switch/checkbox/radio + checked/selected), not just a plain label —
      the state needs to be announced, not just the name.
- [ ] **Sensitive data never leaks into an accessibility label** — if the app
      has a "hide amounts" or similar privacy mode, labels built from that
      same data must respect it too, not bypass the masking.
- [ ] Once the backlog is clear, consider a **regression-guard test** (a
      script/test that scans every touchable in the codebase and fails CI on
      a new unlabeled one) so this doesn't quietly regress as new screens get
      added.

## D. Native platform capabilities (shipped once per app)

These are app-level native config, not per-screen work — once built and
shipped in a real build, every screen gets it automatically. Track status per
app in one place; these three claims are NOT the same thing, keep them
distinct:
- "plugin written" (exists in code)
- "verified via a native prebuild/compile step" (compiles, but never run)
- "confirmed working on a real device" (actually shipped and seen working)

- [ ] **High refresh rate (90Hz/120Hz) support.** Android: a config plugin
      that opts into the device's highest available display refresh rate at
      the native-activity level (dynamic per device — a 60Hz-only phone just
      stays 60Hz). iOS ProMotion is a *separate* mechanism (frame-rate-range
      APIs) and commonly gets missed/left unbuilt even after Android ships —
      check both platforms explicitly, don't assume parity.
- [ ] **Faster modal/screen-transition timing**, if the platform default feels
      sluggish. This is a native resource-file override (Android) paired with
      an explicit transition-duration option (iOS) — it only takes effect in
      a real build, never in a dev-client/Expo-Go-style sandbox, so it's easy
      to "ship" and never actually verify. **This override alone is not
      sufficient for a plain push (`presentation: 'card'`, the default) —
      see the matching "Known gotchas" entry below.** A `slide_from_right`
      push presented as a plain `'card'` genuinely animates *both* screens
      (confirmed in `react-native-screens`' own `FragmentTransactionKt`:
      opening pairs `rns_slide_in_from_right` with `rns_slide_out_to_left`,
      a file most hand-written override plugins never touch, since they
      copy only the `_right`-named trio by pattern-matching the preset's own
      name) — the untouched file keeps playing at the stock duration while
      the overridden one runs fast, a real duration *mismatch*, not just a
      partial speed-up. For a secondary/detail screen that should read as
      "slides in over a screen that stays put" (the common app-wide
      convention), use `presentation: 'transparentModal'` (Android) instead
      — the screen underneath then never runs any enter/exit animation at
      all, sidestepping the whole file-pairing question.
- [ ] Both of the above are **invisible until a real build** — don't trust a
      dev-sandbox test as confirmation; schedule an explicit on-device check
      against an actual release/preview build.
- [ ] **Native window background kept in sync with the resolved theme**
      (`expo-system-ui`'s `SystemUI.setBackgroundColorAsync()`, called in a
      `useEffect` keyed on the resolved scheme/background color). Android
      draws its Activity's native `windowBackground` in the gap during any
      screen transition (push/pop slide, a dismissed modal) — without this
      call it just stays whatever color the Activity booted with, which
      follows the *system's* dark/light mode (via `userInterfaceStyle:
      "automatic"` in app.json) independently of the app's own in-JS theme
      state. Confirmed real bug, twice over: CalcEI and CuanDesk both hit
      and fixed this already (their `ThemeContext.tsx`s both call it); a
      4th app (ByteUR) had `expo-system-ui` sitting in `package.json` as an
      unused default Expo SDK dependency the whole time — installed, never
      called — and only surfaced the gap when its own default theme
      preference was separately changed from "follow system" to "always
      light," which exposed a mismatch that had been invisible before
      (device in system dark mode + app defaulting to system too = both
      sides dark, gap blends in; device in system dark mode + app forced
      light = black flash behind every transition). A `package.json`
      dependency existing is not the same as it being wired up — grep the
      actual `src/` for the call, not just the lockfile, before assuming
      this is already covered on a new app.
- [ ] **`app.json`'s `userInterfaceStyle` must be `"automatic"`, never a
      hardcoded `"light"`/`"dark"`, on any app with an in-JS dark-mode
      theme — and the JS theme should sync it back at runtime via
      `Appearance.setColorScheme()`.** A hardcoded value pins iOS's native
      layer (UIKit's own dynamic system colors, and the blank native frame
      a screen/tab transition briefly shows before RN content paints over
      it) to that one appearance regardless of what the app's own theme is
      doing — confirmed real bug, CuanDesk: `app.json` had
      `userInterfaceStyle: "light"` left over from before dark mode was
      built (CalcEI's own `app.json` already had `"automatic", this was a
      real divergence between the two, not an intentional choice), so
      every screen/tab transition briefly flashed white in dark mode on
      iOS specifically (never reported on Android, which doesn't have this
      native-layer/JS-layer split the same way). Fixing `app.json` alone
      only covers the case where the OS's own appearance setting happens
      to match the app's resolved theme — an app whose theme toggle lets
      someone pick dark independently of the OS setting (every app in this
      workspace) also needs `Appearance.setColorScheme(scheme)` called in
      `ThemeContext` itself (or equivalent) whenever the resolved scheme
      changes, so native appearance follows the *app's* choice, not just
      the OS's. This is a native-config change (baked into Info.plist at
      build time) — it can't be verified by a JS reload, only a real build.
- [ ] **That same `Appearance.setColorScheme(scheme)` call must release the
      override — pass the literal string `"unspecified"` (or `"auto"`) —
      whenever the theme mode itself is "system"; never call it with a
      concrete `"light"`/`"dark"` value in that mode, and NEVER pass
      `null`/`undefined` to release it — `null` is not a supported value and
      crashes the native bridge outright (confirmed on a real device, not a
      theoretical concern).** `setColorScheme` doesn't just set the native
      layer; RN also makes `useColorScheme()` (and `Appearance.getColorScheme()`)
      echo back whatever was last forced, system preference or not, until
      released. So a naive `useEffect(() => { Appearance.setColorScheme(
      scheme) }, [scheme])` — applying the checklist item above literally —
      forces an override on *every* mode including "system," using whatever
      value `scheme` currently resolved to. The first time a user explicitly
      picks Light or Dark, that override sticks; if they then switch back to
      "System," the mode's own `scheme` calculation reads `useColorScheme()`
      to find the real OS preference, but that hook is now permanently
      echoing the stale forced value instead — the effect re-applies that
      same stale value, and "System" can never recover the true OS setting
      again for the rest of the app's life (until the override happens to
      get released some other way). Confirmed real bug, CuanDesk (2026-12-06):
      exactly this shape, introduced by the white-flash fix documented in the
      item above, caught when the user reported "change appearance to system
      in the Settings menu is not working." **First fix attempt released with
      `null` and crashed on a real device** — exact crash: "Attempt to invoke
      virtual method 'java.lang.Class java.lang.Object.getClass()' on a null
      object reference" inside `setColorScheme`, because this RN version's
      `ColorSchemeOverride` type is `'light' | 'dark' | 'auto' | 'unspecified'`
      (no `null` case) and Android's native method takes a non-nullable
      `String` — `tsc --noEmit` actually flags passing `null` here
      (`TS2345`), so re-running the type checker right after the edit would
      have caught it before the device even needed to. Correct fix: branch on
      `mode`, not just `scheme` — `Appearance.setColorScheme(mode === "system"
      ? "unspecified" : scheme)`, with `mode` added to the effect's dependency
      array. Any app wiring up this pattern needs the `"unspecified"`-on-
      "system" branch from the start, not just the literal one-liner the item
      above shows — and never `null` in its place.
- [ ] **Back-button exit confirmation on every true root screen** (a tab
      navigator's initial/Home tab; a signed-out app's login screen too, if
      it has one) — Android's hardware back button/gesture exits the app
      *instantly*, with zero warning, the moment there's nothing left
      underneath it in the stack. This is a distinct concern from section
      B item 6's per-screen "backing out loses in-progress data" prompt
      (same underlying mechanism — `BackHandler` + `useFocusEffect` — but
      guarding against the app itself closing unexpectedly, not a form's
      data). Standard shape: `BackHandler.addEventListener('hardwareBackPress',
      ...)` inside a `useFocusEffect` (not a plain
      `useEffect` — a tab navigator keeps every tab's screen mounted when
      switching tabs, so a plain-effect listener registered once would
      keep firing even while a *different* tab has focus, hijacking that
      tab's own back-press) shows the app's themed confirm popup (see
      `ui-foundation-checklist.md`, "Confirmation popup"; older code used
      the native `Alert.alert`) with Cancel/Exit,
      `BackHandler.exitApp()` on confirm, haptics on each of the three
      interactions (open the prompt, Cancel, Exit). Only attach it to the
      actual root screen(s) — attaching it anywhere else either does
      nothing (a non-focused screen's listener never fires) or wrongly
      intercepts a back-press that should just navigate up/back instead.
      Confirmed real gap: ByteUR (4th app) had zero `BackHandler` usage
      anywhere in the codebase — pressing back on Home exited instantly —
      despite both CalcEI (inline in its Home screen) and CuanDesk (a
      dedicated, reusable `useExitConfirmation` hook, used on both its
      Home and login screens) already having this exact pattern. Found
      only when the user asked directly whether it had already been
      applied, not from this checklist being run proactively — same shape
      as the 120fps/transition-plugin gap above: an established
      cross-app standard doesn't carry over to a new app automatically,
      it has to be ported in explicitly, every time.
      **2026-12-14 — Amankeun (6th app) had the identical gap**, found the
      identical way (user asked "have you checked... exit warning when
      pressing back in the Vault menu" directly, not caught by any
      proactive pass — the earlier m9 design-critique that session was
      explicitly scoped to visual design only, not interaction-level
      conventions, so it never would have caught this). Zero `BackHandler`
      usage anywhere in Amankeun's codebase before the fix. Fixed by
      extracting the same shared `useExitConfirmation` hook shape (ported
      from ByteUR's/CuanDesk's, adapted to Amankeun's flat i18n-key
      convention instead of dot-paths) and wiring it into the Vault Home
      tab only. Three real apps in a row (CalcEI inline, then CuanDesk/
      ByteUR/Amankeun as a reusable hook) confirms this is worth building
      as a day-one hook on the *next* new app too, not rediscovered again.
- [ ] **`SplashScreen.setOptions({ duration: 0 })` called right after
      `preventAutoHideAsync()`.** `expo-splash-screen`'s own native Android
      exit handler always fades the splash view's own alpha 1→0 over
      `duration` (400ms default, confirmed via the library's native source,
      `SplashScreenManager.kt`'s `setOnExitAnimationListener` — not an
      Android-12-specific OS animation, the library's own universal
      implementation) on *every* cold launch, independently of the `fade`
      option (iOS-only, per `SplashScreenOptions`' own JSDoc — easy to
      misread as covering Android too). Confirmed real bug, visually, on two
      apps (CalcEI, ByteUR — user-screenshotted), applied as the identical
      fix on a third (CuanDesk, same library, same always-on default, fixed
      on request without needing its own separate visual confirmation):
      invisible landing on Home (its own branded background blends with the
      fading logo), but reads as a broken "ghost logo over real content"
      overlay the moment a shortcut/deep-link routes straight to a busier,
      differently-colored screen with nothing to mask it — and if the app
      also has its own cold-start fade (the item above), the two
      independent fades compound into the same glitch. Default `duration`
      left unset is a silent trap: nothing in app code is wrong, the splash
      config just never overrides the library's own default.
- [ ] **Cold-start splash→content fade**, instead of a hard cut straight from
      the native splash screen to the first real screen. Don't fade the real
      content's own opacity in — it's doing its very first layout/paint pass
      at the exact same moment, and animating opacity on top of that is
      expensive to composite and confirmed janky on a real device (CalcEI).
      Instead: render content at full opacity immediately (one clean paint),
      and place a flat-colored cover (`View` matching the app's own
      background color, not the splash's own background color) on top that
      fades *its own* opacity from 1→0 over ~250-280ms — cheap to animate
      regardless of how heavy what's underneath is. Gate it to only the
      genuine first reveal, not every screen transition. An app with no
      login/lock-screen state to branch through (ByteUR) needs zero explicit
      "is this a cold start" tracking — the fade component only ever mounts
      once per app lifetime by construction, so a plain `useState(true)` is
      enough; an app that conditionally re-renders through an auth/lock
      branch (CalcEI) needs an explicit ref/flag checked once on the first
      render that's actually ready to show real content, so the same fade
      doesn't retrigger on every return from a lock screen.
- [ ] **These don't carry over to a new app automatically — run this section
      explicitly on every new app, even the 4th or 5th one.** Being an
      established standard across sibling apps doesn't make it present by
      default; it has to be copied/ported in each time. Confirmed real gap:
      ByteUR (4th app) had shipped three separate feature rounds (history,
      widget, per-app flagging) with neither plugin in place — found only
      when the user asked "do we already have 120fps support and so on?"
      prompted an explicit check, not from the checklist being run
      proactively earlier. When porting, check what the source app's
      transition plugin actually overrides before copying it wholesale —
      CalcEI's `withFasterModalSlide.js` also overrides `slide_from_bottom`
      and `fade` (used for its own modal sheets and login/Home transition);
      an app with no bottom-sheet modal and no fade transition anywhere
      (ByteUR, for instance) only needs the `slide_from_right` half of that
      file — the rest is dead resource files shipped for no reason.
      **Correction, 2026-11-21: that "half" is two files, not three.** An
      earlier version of this note (and of ByteUR's own trimmed plugin)
      kept `rns_no_animation_medium.xml` alongside the two `slide_from_right`
      files, under the assumption it was the mechanism holding the screen
      underneath still. Checked directly against `FragmentTransactionKt`:
      that file is only ever referenced by `SLIDE_FROM_BOTTOM`/
      `FADE_FROM_BOTTOM`, never by `SLIDE_FROM_RIGHT` — it was dead weight
      in ByteUR's plugin from the start, carried over by pattern-matching
      CalcEI's file rather than checking what `slide_from_right` itself
      actually needs. See the new "Known gotchas" entry below for what
      *does* make the screen underneath hold still.

## Known gotchas worth re-checking on a new app

- **A date/period picker's "earliest available" bound must match the
  granularity the picker itself operates at, not a coarser proxy.**
  Confirmed real bug, found in both CalcEI's original `MonthPickerPopup`
  and ByteUR's direct port of it: both only received the earliest *year*
  with any data (`minYear: number`) and only disabled *future* months —
  nothing disabled a month that's simply before the real data started
  within that same earliest year, so every month of the earliest year
  stayed selectable even with zero transactions in most of them. The
  day-level picker next to it (native `DateTimePicker`'s own
  `minimumDate`) didn't have this gap, which is what made the mismatch
  obvious — user: "I can pick any date or any month with the same year
  even though there are no transactions." Fix: pass the actual earliest
  *month* (a `Date`, not a bare year number) down, and disable both
  "future" and "before the earliest month" in the same comparison. Before
  touching this, verify the transaction/entry-creation date picker is a
  *separate* component with no such bound (it should be — you need to be
  able to log a transaction for any date, including one with no existing
  data yet, that's how the first entry for a new month gets created) —
  confirmed via grep before changing anything, not assumed.
  **On a backend-driven app** (orders/transactions fetched per-period from
  a real API, not a fully-loaded local dataset), computing a real "earliest
  record" bound client-side isn't free the way it is for a local-SQLite
  app — don't assume the identical fix ports directly. Confirmed real case:
  a sibling backend-driven app's own "earliest" bound was an explicitly
  documented *fixed* constant (a generous multi-year window, never
  data-driven), so the client-side portion of the fix alone would have been
  a complete no-op. Before reaching for a new dedicated "earliest record"
  query/endpoint, check for a cheaper, already-correct proxy: an account's
  or tenant's own creation date is a safe (if conservative) lower bound,
  since no record can predate the account itself — and if that date is
  already stored server-side but never returned to the client, exposing it
  is often just one more field on a response the client already fetches on
  login (no new endpoint, no new round-trip), not a bigger change.
  **Addendum, confirmed real bug in both CalcEI and CuanDesk**: fixing the
  Month/Year picker's lower bound does not mean every picker in the same
  Type/Value filter (Day, Month, Year, Custom range) is bounded — the
  single-day native dialog and the Custom Range popup's From field had no
  `minimumDate` at all in either app, so a user could still pick an
  out-of-range date through either path even after the Month picker was
  fixed. Worse, a stale out-of-range value picked that way didn't get
  corrected just by switching the filter's Type to Month/Year afterward —
  the type-switch handler copied the existing anchor across unchanged
  rather than re-validating it against the bound, so the invalid date
  silently carried over (user: "if we chose the filter day to the earliest
  and then change the filter to month, the bug still happen"). Fix applied
  to both apps: thread the same `minimumDate`/earliest-bound value into
  every picker variant in the filter (not just Month/Year), and clamp the
  anchor to that bound in the Type-switch handler itself as a defensive
  backstop. Audit every variant of a multi-granularity date filter for the
  same bound in one pass, not one picker at a time.
  **2nd addendum, confirmed real bug in CalcEI**: this also reaches past a
  single filter bar's own sibling pickers — a completely separate SCREEN's
  independent month/period picker (CalcEI's Home tab has its own month-chip
  popup, unrelated to the Activity tab's filter bar the earlier fix landed
  on) can carry the exact same hardcoded-floor bug indefinitely, because
  nothing connects the two screens' pickers to each other or to one shared
  utility automatically. After fixing this bug anywhere in an app, grep the
  whole codebase for every other place a month/period/date picker opens
  (not just the screen you were asked about) and check each one's lower
  bound individually — "fixed the picker" almost never means "fixed every
  picker."
- A custom "floating pill" tab bar (rounded corners, margin from the screen
  edges, its own backdrop/shadow — as opposed to the platform's stock
  edge-to-edge tab bar) is almost always implemented as `position:
  "absolute"` so it can float over content with transparent gutters around
  it. That means it does **not** reserve layout space the way a normal tab
  bar does — every screen's own content has to know to manually clear it,
  and this is easy to get right for the screen's own primary scrollable
  content (where it's an obvious, visible gap) and then forget entirely for
  something added later that sits in its own side pane or footer area. A
  bottom-anchored element (a sticky "Total + proceed" footer in a flex:1
  column, say) can render **completely correctly from a pure-flexbox
  standpoint** — bottom-anchored exactly as designed — while still landing
  pinned right behind the floating bar instead of above it, because nothing
  told its container to stop short of the real screen edge. If a
  bottom-pinned element in a new layout (especially a tablet-landscape side
  panel, a newly added sticky footer, anything that wasn't part of the
  screen's original scrollable content) seems to render with no visible
  error but its bottom edge is missing/unreachable, check for a
  `position: "absolute"` tab bar in the navigator's layout file *before*
  chasing ScrollView/flex-sizing theories — add the same bottom clearance
  (padding/margin) the screen's main content already uses to clear it.
  Confirmed real bug: CuanDesk's tablet-landscape POS cart panel
  (`CartSummaryPanel`) had its Total/"Proceed to Payment" footer
  consistently invisible behind `FloatingTabBar` — two wrong fixes were
  tried first (`height: "100%"` on the panel, which made it worse by
  resolving against the full screen instead of the tab-bar-aware bound; a
  `minHeight: 0` ScrollView fix that had no effect, because the ScrollView
  was never the actual problem) before the real fix (matching the existing
  screen's own tab-bar-clearance constant) was found.
- When generating a derived single-purpose icon asset (notification icon,
  iOS app icon, favicon, a shortcut icon, etc.) from the app's logo source,
  don't reuse a different icon's viewBox/padding by copy-paste without
  checking whether that padding still applies to the new context. An
  Android **adaptive launcher icon** needs real padding (~33-40% of the
  canvas) because the OS crops/zooms it into a ~66.7% safe zone — but
  **nothing else does that crop**: a notification small icon, an iOS app
  icon, a favicon, or a shortcut icon all display the full canvas as-is. A
  glyph padded for the adaptive-icon case, dropped into one of those other
  contexts, reads noticeably smaller than intended with no error or warning
  — it just looks "small" or "off." This exact mistake happened twice in
  the same day on CalcEI: once for the iOS app icon (reused
  `adaptive-icon.html`'s viewBox verbatim) and once for the Android
  notification icon (committed as a raw PNG with no tracked source at all,
  turned out to have the same padding ratio as the adaptive icon). Verify
  by actually measuring the glyph's bounding-box-to-canvas ratio (alpha
  channel coverage), not by eyeballing it — compare against another asset
  in the same source directory that's clearly built for a non-cropping
  context (a transparent/white "mark" variant, if one exists) rather than
  assuming any existing file is correctly proportioned for a new use case.
  **2026-12-13 — a third occurrence, this time not a static exported
  asset at all**: CuanDesk's `LogoMark.tsx` (an in-app `react-native-svg`
  component, `size` prop controlling its rendered box) copied
  `icon.html`'s viewBox verbatim for the same reason as the two CalcEI
  cases above — but here the padding broke a *component API's contract*,
  not just one PNG: every call site passing `size={N}` rendered a glyph
  visibly smaller than `N` implied, anywhere the component was used, not
  just on the one screen being built. Caught when the user said the logo
  "is too small, not the same as before... check carefully" — checking
  carefully meant computing the glyph's exact bounding box from its own
  path/circle/line coordinates (not eyeballing), which showed it filled
  only ~54% of the inherited viewBox, then fixing the component's viewBox
  itself (to the measured bounds + a small margin, ~91% fill, matching the
  ratio of this project's own pre-cropped "tight" PNG variant) instead of
  just bumping the `size` number at the one call site — the latter would
  have silently left every other use of the component still under-sized.
  **How to apply, generalized**: this isn't only a PNG-export mistake —
  any reusable logomark *component* built by copying an app-icon source's
  viewBox needs the same bounding-box check before its first use, since a
  component's whole point is a consistent, predictable `size` contract
  across every call site.
- A transparent/overlay-style modal presentation on Android renders in its
  own separate native window — don't assume a container measurement taken on
  one screen and a system event's coordinates (like the keyboard's reported
  position) are in the same coordinate space just because they're nearby in
  code. Cross-window coordinate math is a real, repeatable bug class. A
  second bug hides right behind the fix for the first: once a focused
  field's position is correctly measured via `measureLayout` against its own
  ScrollView (same native window — the right fix), that result is already
  absolute/scroll-offset-independent, the same space `scrollTo({y})` itself
  targets. Adding the ScrollView's *current* scroll offset on top of it
  double-counts that offset — harmless on a short form where the offset is
  near zero, but on a long page or a form scrolled deep already, the view
  flies far past the actual field the moment it's focused. Confirmed real
  bug, same shape, two different apps: CalcEI's Settings screen (Clear All
  Data's password field, reached after scrolling well past it) and later
  CuanDesk's Checkout screen (Phone/Discount/Promo Code fields jumping to
  the very bottom of the form on every tap, via a `scrollToEnd()` band-aid
  layered on top of the same underlying bug) — see
  [[project_calcei_keyboard_overlap_fix]] and
  [[project_cuandesk_checkout_keyboard_jump_fix]].
- **A component/utility independently ported into more than one sibling app
  (not shared via a real package — CalcEI, CuanDesk, and WOAssist each have
  their own copy of things like keyboard-handling, FormScreen,
  confirmDiscard) can drift silently.** Fixing a bug in one app's copy has
  zero effect on the others — nothing connects them, so the identical bug
  stays live in every sibling until someone happens to hit the same symptom
  there independently. When closing out a bug in a file whose header comment
  says "Ported from ~/&lt;other-app&gt;/...", grep the other apps for the
  same file/pattern before calling the bug fully closed, not just the one
  app where it was reported.
- Before deleting a dependency a tool flags as "unused," check whether it's a
  transitive requirement some other installed package calls at runtime (an
  internal `require()` inside a charting/auth/font library, for example) —
  usage-detection tools have a real false-positive rate on this.
- A press-and-hold button (`onPressIn`/`onPressOut`, e.g. hold-to-record)
  must never conditionally render a *different component* as its child icon
  based on the pressed/active state — swapping component types unmounts the
  touched native view mid-gesture, which can silently break `onPressOut` if
  the finger happened to be resting on that child specifically (works fine
  everywhere else on the button, fails only over the icon — that split is the
  tell). Keep every visual state's icon permanently mounted, stacked via
  absolute-fill, and toggle with `opacity` instead; or change a prop on one
  stable component (e.g. an icon library's `name` prop) rather than swapping
  between two different icon imports. Related: if the handlers themselves are
  plain consts (not memoized) and something re-renders the screen rapidly
  while the press is still active (a 100ms state poll during a recording,
  say), the Pressable's props churn constantly mid-gesture, which can also
  desync the native touch responder — memoize with `useCallback` and read any
  fast-changing state (e.g. "is it still recording") from a stable ref/object
  instead of a polled hook snapshot. Neither of these reproduces on a quick
  tap or from reading the diff — only on a genuine sustained hold, and the
  first only when the touch point is over the swapped child.
- A press-and-hold button whose release can lead to an async confirm step
  (a Cancel/Confirm `Alert`, a review screen — anything the user must
  explicitly resolve before the action is truly done) must block a new press
  while that confirm is pending. Dragging a held finger OUT of the button's
  hit area fires `onPressOut` exactly like releasing, but the finger never
  actually left the screen — dragging it back IN re-fires `onPressIn` for
  that same unlifted touch (standard responder re-entry, not a bug), and by
  then the underlying action has already finished stopping, so it silently
  starts a *second* one underneath the still-open confirm dialog for the
  first. Fix with a `pending` boolean: set it when the confirm UI appears,
  clear it in every one of its buttons' handlers, check it at the top of
  `onPressIn`, and also pass it as the Pressable's own `disabled` prop (which
  gets `accessibilityState.disabled` for free). Only reproduces via a
  deliberate drag-out-then-drag-back-in on a real device — invisible from a
  quick tap, a deliberate hold-then-lift, or reading the diff.
- A component reused in more than one container (a list row rendered both
  standalone and inside a card with a different background shade, say) should
  not paint a static, unconditional background color tuned for only one of
  those containers — it looks fine wherever it was built/tested against and
  shows up as a mismatched rectangle/seam everywhere else it's reused. If the
  background is only actually needed for a specific interactive state (e.g.
  backing an element while it's mid-drag so whatever's underneath its
  elevation shadow doesn't show through), gate it on that state instead of
  applying it unconditionally. Confirmed real bug: CalcEI's `TransactionRow`
  (reused standalone in Activity and inside a card on Home) got a static
  `colors.surface` background meant only for its dragged state, which then
  painted every row on Home with a visibly different shade than its card.
- When one element's position is driven by its own manual transform (e.g. a
  drag gesture's residual offset, updated every frame) at the same time a
  SEPARATE automatic layout-transition animation is repositioning its
  siblings around it (e.g. a list-reorder opening a gap), keep both motions
  on the same timeline. Assigning the manual offset's discrete jumps
  *instantly* while the automatic one interpolates over real duration makes
  the element visibly snap ahead of (or behind) the motion happening around
  it, even though each animation is individually correct. Animate the manual
  offset too, with the same duration as the automatic one, instead of
  assigning it directly. Confirmed real bug: CalcEI's Activity-tab
  drag-to-reorder subtracted a newly-crossed row's height from the dragged
  row's offset the instant the hover slot changed, while sibling rows took
  150ms to animate into the opened gap — the dragged row visibly snapped a
  full row-height ahead of them every time it crossed a slot, until the
  offset itself was changed to animate over the same 150ms.
- A screen whose displayed data comes from an auth/session context, but which
  doesn't navigate itself on logout (relying on a root-level effect that
  reacts to the auth state change one render later, instead), will re-render
  with that context's now-cleared values before React Navigation actually
  unmounts it. Confirmed real bug: CalcEI's Settings screen briefly showed a
  zeroed/undefined profile ("U" avatar, "Logged in as @undefined", "0 Total
  Transactions", "0 Categories") for a frame or two right after tapping Log
  Out, reading exactly like a freshly created empty account — found via
  frame-by-frame extraction of a user-provided screen recording, not visible
  from reading the code alone, and not caused by whatever transition
  animation plays afterward (same number of stale-data frames regardless of
  slide vs. fade). Fix: freeze the last known-good display values in a ref
  while the session is active, and fall back to that frozen snapshot once
  the session clears, instead of deriving display values directly from the
  live (now-cleared) context — same shape of fix as the hardware-back
  `useFocusEffect` item above: a ref survives exactly the gap an effect
  can't close in time.
- A full-screen "loading" state built as a bare
  `<ActivityIndicator style={{ marginTop: N }} />` reads as stuck near the
  top of the screen instead of centered — a fixed `marginTop` offset isn't
  vertical centering, it's just a nudge down from the header. The obvious
  fix — wrap it in a `View` with `flex: 1, alignItems: "center",
  justifyContent: "center"` — only actually centers when that `View`'s
  *immediate parent* is itself a flex container with real height to give it
  (a `flex: 1` `SafeAreaView`/root `View`, e.g. a loader rendered as a direct
  sibling of a screen's header). The identical wrapper silently collapses
  back to zero height — and the spinner snaps right back to the top — when
  the parent is actually a `ScrollView`'s `contentContainerStyle`, a
  `FormScreen`-style wrapper's own scroll body, or a `FlatList`/`FlashList`'s
  `contentContainerStyle`/`ListEmptyComponent`: none of those stretch their
  content container to the viewport's height by default, they size to
  content, and an empty/loading state's content is naturally tiny. Add
  `flexGrow: 1` to that `contentContainerStyle` (co-located with its padding,
  not optional) before the centering wrapper has anything real to flex into.
  Also check for a separate `if (loading) return (...)` early-return branch
  elsewhere in the same file — it's easy to grep only for the inline
  `loading ? <Spinner/> : <Content/>` ternary shape and miss this one
  entirely. Confirmed real bug, same app, two different root causes found on
  two separate passes: CuanDesk's loading spinners across every
  `FormScreen`-based screen and `app/(tabs)/reports.tsx`'s `ScrollView`
  (missing `flexGrow: 1`), `app/kitchen.tsx`'s `FlashList`
  `ListEmptyComponent` (same `flexGrow: 1` gap on its `contentContainerStyle`
  specifically), and `app/(tabs)/inventory.tsx` (a separate `if (loading)
  return` branch missed on the first sweep because it didn't match the
  ternary grep pattern) — the user re-tested after the first "fix" and found
  Kitchen/Stock/Reports still broken, which is what surfaced both gaps.
- A screen's footer Save/Cancel button pair must have Cancel actually
  close/navigate back out of the screen (through the same discard-confirm
  path the X/back button already uses), not just locally reset the
  in-progress form state back to its loaded values while leaving the screen
  open. The latter looks like a no-op to the user — if they hadn't touched
  anything yet, tapping Cancel visibly does nothing — and doesn't match what
  every other Cancel button in the app does. Confirmed real bug: CuanDesk's
  QR Code screen (ordering-hours form) had its footer Cancel wired to
  `setHoursForm(hoursInitial)` instead of calling the screen's own
  `closeScreen()`.
- On Android, any native module that looks up a bundled image/icon resource
  **by string name at runtime** (`Resources.getIdentifier(name, "mipmap", ...)`
  or equivalent — app shortcuts/quick actions, a notification icon picked by
  ID, anything similar) is invisible to the resource shrinker
  (`enableShrinkResourcesInReleaseBuilds`, see
  `app-performance-size-checklist.md` section B) once it's enabled, because
  the shrinker only traces static `R.xxx.yyy`-style references compiled into
  code/XML, not a dynamic string argument. The resource gets silently
  stripped from the release/preview APK and the runtime lookup returns
  nothing, with no build error — the feature falls back to whatever default
  the OS/library uses instead (e.g. the default launcher-robot icon) and
  looks like the custom asset was simply never applied. Confirmed real bug:
  CalcEI's Android app-shortcut menu (`expo-quick-actions`' `androidIcons`
  config, looked up via `icon: 'add_expense'`/`'add_income'` at runtime)
  built and shipped correctly in code and was confirmed present in the
  prebuild-generated native resources, yet the installed preview APK still
  showed the default shortcut icon — found by downloading the actual
  installed APK and confirming `add_expense`/`add_income` were missing from
  `resources.arsc` while `ic_launcher` (referenced directly in
  `AndroidManifest.xml`, so staticly traceable) survived.

  **First fix attempt failed twice in real builds**: adding an Android
  resource-shrinker keep rule (`res/raw/keep.xml` with
  `tools:keep="@mipmap/foo,..."`, textbook-correct per Android's own docs)
  was *not* enough on its own — confirmed by downloading two separate
  production `.aab` builds made after this fix landed and finding
  `add_expense`/`add_income` still completely absent from `base/resources.pb`
  in both. **Working fix**: add a static `AndroidManifest.xml` reference
  instead/in addition — `<meta-data android:name="..."
  android:resource="@mipmap/foo"/>` for each dynamically-looked-up resource.
  The manifest is a hard reachability root the shrinker always honors (the
  same reason `ic_launcher` survives), independent of whatever is making
  `tools:keep` unreliable for this project's specific AGP/R8 pipeline. In a
  managed/CNG Expo project both mechanisms have to be injected via a config
  plugin (`withDangerousMod` for the raw keep file, `withAndroidManifest` for
  the meta-data entries), since there's no committed `android/` folder to
  edit directly.

  **Verification trap**: re-running `expo prebuild` and confirming the keep
  file/manifest entry lands correctly only proves the *input* to Gradle is
  right — it says nothing about whether R8/the resource shrinker actually
  honors it, which is exactly where `tools:keep` silently failed here twice.
  Don't trust a prebuild dry-run or "looks right in code" as confirmation.
  The only real verification: download the actual built `.aab`/`.apk`
  (`eas build:list --json` for the artifact URL) and `unzip -l` /
  `strings base/resources.pb` (bundle) or inspect `resources.arsc` (APK) for
  the resource names directly, or get genuine on-device confirmation of a
  build that actually went through the release/shrinking pipeline — not a
  debug/dev-client build, which skips shrinking entirely and will show the
  icon correctly either way, giving a false sense the fix worked.

  **Confirmed a 3rd time, ByteUR 2026-11-19**: applied the manifest
  `<meta-data>` fix pre-emptively from the start (ByteUR's `app.json` already
  had `enableShrinkResourcesInReleaseBuilds: true` before its first shortcut
  icon existed) rather than rediscovering it after a broken build, and a
  scratch `expo prebuild` confirmed `keep.xml` + all 4 manifest `meta-data`
  entries + all 4 mipmap XMLs generated correctly on the first attempt — this
  is the intended way to use this gotcha going forward: skip straight to the
  manifest fix on any new app with resource shrinking enabled, don't treat
  `tools:keep` as worth trying first.

- On Android, any feature built on an OS-toggleable special-access permission
  **plus a long-lived background service/listener** (Notification Access +
  `NotificationListenerService`, but the same shape applies to Accessibility
  Service, VPN Service, Device Admin, etc.) must not assume the OS
  automatically reconnects the service the moment the user flips that
  permission off and back on in system settings. On some Android
  versions/OEMs it doesn't — the service callback (`onNotificationPosted` and
  equivalents) silently stops firing until the device reboots, with no error,
  no crash, and no signal visible from app code alone. If the permission-check
  function (e.g. `NotificationManagerCompat.getEnabledListenerPackages`)
  reports granted, that only means the OS *thinks* it's bound — not that the
  live connection actually came back. Fix: explicitly force a reconnect
  (`NotificationListenerService.requestRebind(componentName)`, or the
  equivalent re-bind call for whichever service type) from app code the
  moment a permission-status check observes a not-granted → granted
  transition — don't rely on the OS to do this on its own, and don't call it
  unconditionally on every check (some of these rebind calls are
  rate-limited/throttled if invoked too often). Confirmed real bug: CuanDesk's
  payment-notification auto-detect feature (a `NotificationListenerService`
  watching for bank-app payment notifications) worked correctly on first
  grant, then stopped detecting anything after the merchant toggled
  Notification Access off and on again while testing — found only by the user
  manually re-testing the toggle, not from code review, since nothing in the
  code path threw or logged anything.

- A day-bucketed local history/analytics store that's populated by a
  "backfill everything before today" loop, paired with a separately-sourced
  live "today" view (a Home screen reading a fresh/live total directly from
  a native API or server, say, rather than from the same store), needs an
  explicit write of today's own row — or the store's most-recent entry
  silently lags one real calendar day behind forever, since the backfill
  loop by design never reaches today. This reads exactly like a timezone bug
  (the displayed "most recent" date always looks off by one) but isn't one —
  checking `Date`/`Calendar` local-vs-UTC usage will come back clean, because
  the actual bug is that no code path ever inserts today's row at all until
  it becomes "yesterday" the next day and gets backfilled normally. Confirmed
  real bug: ByteUR's History tab day-chip picker (`useUsageHistory.ts`) — its
  backfill loop stopped at `cursor <= yesterday` while Home's "Today" card
  read `getTodayTotals()` live and never touched the `daily_usage` table.
  Fixed by also upserting today's running totals into the table on every
  screen focus, not just relying on the next day's backfill to eventually
  catch up.
- Once a project turns on React Compiler app-wide (`"reactCompiler": true`),
  any Android home-screen-widget library (`react-native-android-widget`, and
  the same shape applies to any other library that builds a UI tree by
  walking JSX statically rather than mounting it through React's real
  reconciler/dispatcher — widget libraries are the common case, since Android
  widgets are RemoteViews, not real Views) will crash the first time that
  widget actually renders, with an "Invalid Hook Call" error pointing at the
  widget's own component. React Compiler auto-injects a `useMemoCache` hook
  into every PascalCase-named, JSX-returning function it treats as
  component-shaped — even ones with zero explicit hooks written — and a
  library that invokes that function directly (outside any real React render
  pass) trips the injected hook with no dispatcher active. This reproduces
  identically whether the calling code passes the component as JSX
  (`<MyWidget {...props} />`) or calls it as a plain function
  (`MyWidget(props)`) — switching to JSX looks like a plausible fix (some
  libraries' own internal tree-walker re-extracts and re-invokes the function
  either way) but doesn't actually resolve it, and chasing that path first
  wastes a full fix-and-retest cycle. The real fix, and the one most of these
  libraries document explicitly in their own thrown error message: add
  `'use no memo';` as the literal first line of the widget's component
  file(s) to opt them out of React Compiler transformation — this is a
  file-wide directive, so one line covers every component defined in that
  file. Confirmed real bug: ByteUR's `UsageWidget.tsx`
  (`react-native-android-widget`) — crashed on first render via both the
  task-handler path and the context-triggered `requestWidgetUpdate` refresh
  path (theme/language change), confirming it wasn't specific to one call
  site. tsc/lint catch nothing here — this only surfaces on a real device at
  actual widget-render time.
- An Android home-screen widget's OS-driven periodic refresh
  (`updatePeriodMillis` in `react-native-android-widget`'s config, or the
  native `AppWidgetProviderInfo.updatePeriodMillis` it maps to) has a
  **hard-coded 30-minute floor enforced by the OS itself** — any shorter
  value configured is silently clamped up to 30 minutes. This is a
  platform-wide Android limitation, not specific to any one library or app,
  and it's not fixable by configuration; if a user reports/asks for a widget
  that "doesn't update on its own," check this isn't just an expectations gap
  before assuming something's broken. The standard pattern every real widget
  uses to feel fresher than that floor, instead of standing up a persistent
  background service (real battery cost and Play Store scrutiny, usually not
  worth it for a glance-only widget): push an explicit refresh
  (`requestWidgetUpdate`) from event-driven moments already happening in the
  host app — a relevant screen losing focus/backgrounding, a value the
  widget displays changing, a settings change (theme/language) that affects
  its rendered output. Confirmed real example: ByteUR's usage widget already
  had `updatePeriodMillis: 1800000` (the 30-min floor) configured and the
  user asked if auto-refresh was already set up — added a push in
  `useNetworkUsage.ts`'s `useFocusEffect` cleanup (fires when the Home
  screen, which polls live totals, loses focus) so the widget catches up the
  moment the user's done looking at the app, on top of the 30-min OS
  backstop for whenever the app wasn't opened at all.
- A custom Android-widget text library's "shrink to fit" prop (e.g.
  `react-native-android-widget`'s `TextWidget` `adjustsFontSizeToFit`, which
  maps to Android's native `setAutoSizeTextTypeUniformWithConfiguration`)
  only has something to shrink *into* once its container has a real measured
  width — a text element sitting directly in a row with siblings sized
  purely by their own content (an unconstrained `wrap_content`-equivalent
  layout) gives the auto-sizer no bound to work against, so it silently does
  nothing useful under real squeeze. Give the text's wrapper an explicit
  `flex` share (even an equal `flex: 1` split between a row's label and
  value, if neither should dominate) so there's an actual width to fit text
  into, *then* apply `adjustsFontSizeToFit` + `maxLines={1}` on the text
  itself. This is the right tool specifically when a widget's default size
  is deliberately small (e.g. matching a stock widget's compact default
  footprint) and/or user-resizable — designing one fixed layout for one
  assumed size breaks the moment the real size differs, while size-adaptive
  text holds up at any size without needing to know it in advance. Also:
  double-check prop placement when wiring this up — in
  `react-native-android-widget` specifically, `adjustsFontSizeToFit` is a
  `style` property, while `maxLines`/`truncate` are top-level props on the
  same component; mixing them up fails `tsc` immediately
  ("`adjustsFontSizeToFit` does not exist on type `TextWidgetProps`"), easy
  to get backwards since all four feel like they belong in the same place.
- A `useFocusEffect`/`useCallback` pair that deliberately leaves a
  frequently-changing value out of the dependency array (to avoid
  re-running expensive work — a data backfill loop, a network refetch —
  every time that value changes) must read that value through a ref inside
  the closure, not the state variable directly. The closure is only
  recreated when something *in* the dependency array changes; once nothing
  in that array ever changes again (stable `db`/stable memoized functions,
  a common case), the closure is created exactly once and reading the
  excluded state variable inside it returns whatever it was at that one
  creation moment, forever — typically whatever the initial/default value
  was. This doesn't show up as an error or even a lint warning (the
  exhaustive-deps rule is deliberately silenced with a comment explaining
  the omission), and it won't reproduce on first use, only on whatever
  later interaction re-triggers the focus effect (navigating away and back
  is the common one) — the state change itself (e.g. the user picking a
  different value) works fine each time, it's specifically the *next*
  focus-effect re-run that reverts it. Confirmed real bug: ByteUR's History
  tab — tapping "View App Usage" then pressing back reset the selected day
  back to today every time, even from a deliberately-selected past day,
  because `useUsageHistory.ts`'s focus effect (memoized on `[db, loadDay]`,
  both stable) read `selectedDate` directly and that closure was captured
  once at first mount while `selectedDate` was still `null`. Fixed with
  `const selectedDateRef = useRef(selectedDate); useEffect(() => {
  selectedDateRef.current = selectedDate; }, [selectedDate]);`, then reading
  `selectedDateRef.current` inside the focus effect instead.
- A multi-size Android widget (small/medium/large presets, the way Weather
  and most system widgets offer a swipeable picker sheet with more than one
  starting size) is **not** one resizable widget with multiple size
  options — in `react-native-android-widget` (and the underlying Android
  `AppWidgetProvider` model it wraps) each size tier is its own separately
  registered widget provider, with its own `name`, each showing as its own
  distinct pickable preview tile in the OS widget picker. One resizable
  widget (`resizeMode: "horizontal|vertical"` on a single provider) is a
  different, narrower feature — the user drags one default size onto the
  home screen and can stretch it afterward, but never sees multiple presets
  to choose between up front. Practical consequences once there's more than
  one provider: `requestWidgetUpdate({ widgetName, renderWidget })` only
  ever targets the one `widgetName` passed to it — refreshing "the widget"
  on a theme/language/data change now means one call per registered
  provider name, not one call that happens to cover all of them; and the
  headless task handler (`registerWidgetTaskHandler`) receives
  `props.widgetInfo.widgetName` on every invocation, which is how a shared
  handler picks the right component per instance instead of always
  rendering the same one. `maxResizeWidth`/`maxResizeHeight` (alongside the
  existing `minWidth`/`minHeight`/`targetCellWidth`/`targetCellHeight`) keep
  each tier's resize range from overlapping into the next tier's territory
  — without them, a "small" preset stretched far enough looks identical to
  "medium" placed directly, undermining the point of having distinct
  presets at all. A smallest tier (e.g. a 2×1 single-row footprint) usually
  can't fit the same content as the default/larger tiers — budget for a
  genuinely trimmed-down layout (dropped labels, icons/emoji standing in
  for text that no longer fits, especially in a longer-than-English
  translation) rather than just shrinking the same layout's font further.
- `react-native-android-widget`'s color props aren't plain `string` —
  its (unexported) `ColorProp` type is a hex template literal OR
  `` `rgba(${number}, ${number}, ${number}, ${number})` ``, which
  requires the exact `", "` spacing between channels. A CSS-habit
  `'rgba(255,255,255,0.85)'` (no spaces) fails `tsc` even though it's
  valid CSS. Fix: write every rgba literal with spaces, and type any
  color prop passed through a helper component as a local union type
  (e.g. `` `#${string}` | `rgba(${number}, ${number}, ${number}, ${number})` ``)
  rather than `string` — a `string`-typed prop erases the literal
  narrowing even once the spacing is correct.
- Before wiring a widget-refresh call (`requestWidgetUpdate`/
  `refreshAllWidgets()`) into a context/hook that's shared across
  platforms (e.g. a finance/data context used on both iOS and
  Android), check the library's own native-module shim rather than
  assuming it needs a `Platform.OS` guard at the call site.
  `react-native-android-widget`'s `AndroidWidget` module is already
  `Platform.OS === 'android' ? realModule : noopModule` *inside the
  library itself* — calling it unconditionally from cross-platform
  code is safe and no-ops cleanly on iOS, confirmed by reading
  `AndroidWidget.ts`'s source directly rather than guessing.
- A widget that reads a setting from storage (language, hide amounts) must
  be refreshed AFTER that write finishes: `storage.setItem(...).then(
  refreshAllWidgets)`, not two calls side by side. Otherwise it can read
  the old value, and because the module-level setters are shared, put the
  old value back in the running app too (CalcEI, 2026-12-23).
- When a widget needs to read the same data a React Context otherwise
  owns (transactions, settings, auth session, a privacy/mask toggle),
  reuse that context's own storage keys and module-level setters
  (e.g. `setAmountsHidden()`, `setRates()`) in the headless snapshot
  loader rather than re-deriving the logic — but import the context
  module itself only via `import type` for any type it needs. A
  runtime import of the context file risks a circular import if that
  context in turn imports the widget's refresh helper (to trigger
  updates on data changes) — `import type` is erased at compile time
  and breaks the cycle for free.
- A privacy/mask toggle that affects displayed amounts anywhere in the
  app (e.g. a "hide amounts" setting) must also be read by a
  home-screen widget's data snapshot before formatting — a widget is a
  *more* public-glance surface than the app itself, not a reason to
  skip the check.
- A config plugin that reads a file *generated by another plugin*
  (not a committed asset) — e.g. the provider XML
  `react-native-android-widget`'s own plugin writes — must not assume
  that file exists by the time its own mod callback runs, even with
  correct cross-plugin ordering (a later `withDangerousMod`, or a
  `withStringsXml`/other "safe" mod guaranteed to run after the whole
  dangerousMod phase finishes). `eas build` evaluates **every** plugin
  in `app.json`'s `plugins` array during a cross-platform
  fingerprinting pass regardless of the `--platform` flag actually
  being built, and a CNG project (no committed `android`/`ios` folder)
  has no real native tree on disk at that point — an Android-only
  plugin's file read then throws `ENOENT`, crashing config resolution
  even for an iOS-only build. Confirmed on CuanDesk's
  `withWidgetPreviewLayout.js` (patches
  `react-native-android-widget`'s generated
  `widgetprovider_<name>.xml` to add `android:previewLayout`):
  `eas build --platform ios` failed local config resolution with
  exactly this error, then silently fell back to EAS CLI's own
  bundled `@expo/config` resolver rather than surfacing as a
  build-blocking failure — easy to miss unless the build output is
  actually read, since the build still queued and succeeded anyway.
  Fix: guard any such read with `fs.existsSync()` and skip gracefully
  (not throw) when the generated file isn't there yet — a permanent
  guard, not a one-off workaround, since this cross-platform
  fingerprinting pass is standing EAS behavior, not something that
  might get "fixed" upstream.
- When a new screen is explicitly asked to match an existing reference
  screen/component ("style this like X"), **read the reference's actual
  source before building a simplified version from memory of how it
  looks** — a plausible-looking shortcut (e.g. "this type selector only
  has 2 options, so just toggle it directly instead of opening a popup
  like the reference does") reads as a reasonable simplification but is a
  different interaction model than what was asked for, and won't be
  caught by tsc/lint since it's a design decision, not a type error. The
  gap only surfaces when the user compares it against the real reference
  again and says "still not the same" — which costs a full extra
  round-trip that reading the source up front would have skipped
  entirely. This applies even when porting between two apps that use
  different theming/icon libraries (CalcEI's Phosphor/`colors.brandPrimary`
  vs. a sibling app's Ionicons/`accentColor`) — re-implement the same
  *interaction shape* (what opens a popup vs. toggles directly, what's a
  separate chip vs. a sub-state of another, what fields a popup needs)
  against the sibling app's own tokens, rather than porting the pixel
  values or guessing the shape from a description/screenshot alone.
  Confirmed real case: ByteUR's History filter took 4 rounds to match
  CalcEI's `PeriodFilterBar`/`PickerPopups.tsx` — round 1 invented a
  direct-toggle type chip and an inline prev/next month stepper instead
  of reading that CalcEI's type chip opens a `ChoicePopup` and its month
  value opens a `MonthPickerPopup` with its own year-nav; a later round
  also missed that the reference wraps its 3-chip row in a horizontal
  `ScrollView` specifically because the row doesn't reliably fit (stated
  outright in the reference's own `compact` prop comment) — guessed as a
  plain `View` instead, which clipped off-screen until compared against
  the reference again.
- On Android, a card that needs both **`elevation` (a drop shadow) and
  `overflow: 'hidden'`** on the *same* view (the overflow typically there to
  clip a colored accent stripe or other child to the card's own rounded
  corners) will have its shadow silently clipped away to nothing — Android
  draws an elevation shadow *outside* the view's own bounds, and
  `overflow: 'hidden'` on that view clips exactly that region. This doesn't
  error or warn; the card just renders with no visible shadow at all, easy
  to mistake for "the shadow value is too subtle" rather than "it's being
  clipped" (especially right after porting a shadow constant from a
  reference app whose own cards don't have this clipping need — CalcEI's
  `cardShadow` is applied directly to a plain bordered card with no clipped
  child, so this gotcha never shows up there). Fix: split into two views —
  an outer, unclipped wrapper carrying just `elevation` + a matching
  `borderRadius` (for the shadow's own rounded silhouette), wrapping the
  existing inner card that keeps its `overflow: 'hidden'` for the accent
  stripe/content clipping. Confirmed real bug: ByteUR's `UsageRow` and
  Settings' `SectionCard`, both built with a left-edge accent-color stripe
  clipped via `overflow: 'hidden'`, needed this split when `elevation: 3`
  was added directly to the already-clipped card and produced no visible
  shadow at all.
- A ported drop-shadow alone is not sufficient for dark-mode card
  definition, and that's expected, not a bug to chase further: a shadow
  (effectively always some shade of black) has nothing to show against a
  screen background that's already near-black, so it reads as
  subtle-to-invisible in dark mode by design — confirmed this is also true
  of CalcEI's own `cardShadow`, applied with identical values in both
  modes, no dark-mode special-casing. The thing that actually carries
  card-vs-background definition in dark mode is the **border**
  (`borderWidth: 1` + a theme-aware `colors.border`) paired with the
  surface-color contrast between a card's background and the screen's own
  background — both of which should be checked/added *alongside* any
  ported shadow, not instead of it, since the border is what does the
  visible work specifically in dark mode while the shadow does it in
  light mode. Confirmed on a real device, both modes: ByteUR's cards
  looked right in light mode with just the ported shadow, but needed an
  explicit border added before dark mode looked equally clear — after
  which both modes were confirmed good.
- **`react-native-android-widget`'s `flex: N` doesn't behave like real
  flexbox, and that breaks further than it first looks.** Checked the
  library's own Android source
  (`builder/widget/BaseWidget.java#setMarginAndFlex`,
  `widgets/FlexWidget.js#convertFlexStyle`): `flex: N` only sets
  `LinearLayout.LayoutParams.weight` — it never also sets `width: 0` the way
  CSS flexbox (and RN's own flex) implicitly does. Without `width: 0`,
  Android's LinearLayout measures every child at its own natural
  `wrap_content` size *first*, and only distributes genuinely *leftover*
  space to weighted children afterward — a weighted sibling with real
  content keeps its full natural width regardless of weight. Always pair
  `flex: N` with an explicit `width: 0` to get real equal-share columns (the
  standard Android "equal weighted columns" recipe) — ByteUR's icon+label
  row overlapped the value column the first time this was missed.
- **The same mechanism bites harder when only ONE of two siblings gets the
  `flex: 1, width: 0` treatment — the other, left as a bare unconstrained
  TextWidget, can squeeze the flexed one all the way to a zero-width,
  all-ellipsis label with nothing visible at all, not just "inconsistent
  sizing."** Confirmed real bug on CalcEI's widget: a row's label was
  correctly wrapped `{flex: 1, width: 0}` (so it would truncate first,
  deliberately), but the row's *value* TextWidget (a currency amount) was
  left as a bare sibling with no `flex`/`width` at all — instinctively
  reasonable, since "the flexed label should just take what's left." But
  per the mechanism above, Android's LinearLayout measures the unweighted
  value at its full natural `wrap_content` width *first*; for a real
  currency string (e.g. "Rp12,15K", longer than whatever short demo value
  a preview mockup used) that alone exceeded the row's whole width on a
  narrow (110dp) widget tier, leaving the label's flexed box zero leftover
  space — it rendered as a bare truncation ellipsis, no characters at
  all. A static SVG preview of the same layout never caught this, because
  a plain SVG `<text>` has no actual width constraint to violate. Fix:
  wrap *every* text sibling sharing a row in its own `{flex: N, width: 0}`
  box, even the one that "shouldn't need it" — give the more important one
  (usually the value) more weight than the other instead of leaving it
  unconstrained, so both truncate gracefully under real-world content
  length instead of one disappearing outright.
- **A column whose width is driven by "leftover after a variable-length
  sibling" renders inconsistently across sibling rows if it also uses
  `adjustsFontSizeToFit`, even once `width: 0` is correctly applied —
  confirmed through two full rounds on ByteUR's widgets.** Round 1: both
  label and value columns were bound 50/50 (`flex: 1, width: 0` on both) —
  the *value* ("0 MB" vs. a longer "1.2 GB") autosize-shrank inconsistently
  between rows at the identical declared font size, since a longer string
  needed more of its fixed-width half than a shorter one did. "Fixed" by
  making `value` a bare, unwrapped `TextWidget` (no `width: 0` of its own)
  so it always measures at its own full natural width — this looked like a
  fix, but it just **moved the same bug to the label column**: the label's
  now-leftover width varies per row (driven by *that row's own value
  string's length*), so two different labels ("Mobile Data" vs. "Wi-Fi")
  independently autosize-shrank to different sizes in the same widget.
  Reapplying `width: 0` to the value to fix the label just reintroduces
  round 1's bug — there is no bound/unbound split of two sibling columns
  that makes *both* immune to `adjustsFontSizeToFit` inconsistency when
  either column's content length varies row to row. **The actual fix: drop
  `adjustsFontSizeToFit` entirely from both columns and use a fixed,
  explicitly-chosen font size (same multiplier at every row) with
  `truncate="END"` (a top-level `TextWidgetProps` prop, not inside `style`)
  as the too-tight fallback instead of a shrink.** This also closes a worse
  related bug: this library's autosize floor is **1sp**
  (`TextWidget.java`'s `setAutoSizeTextTypeUniformWithConfiguration(1,
  fontSize, 1, unit)`), so a squeezed-enough autosized column on a hard
  resize doesn't degrade gracefully — it can collapse to a near-invisible
  sliver instead of truncating or holding a sane minimum size. Bottom line:
  treat `adjustsFontSizeToFit` in this library as safe only for a
  **standalone** text element with no content-length-varying sibling in the
  same row; for any multi-column row where sibling content length can
  differ (which is almost every label+value row), use fixed sizes +
  `truncate` instead.
- **A Large widget tier sharing its exact component with Medium, relying on
  `adjustsFontSizeToFit` to "adapt" to the bigger footprint, renders as
  Medium's own layout stretched into dead space — `adjustsFontSizeToFit`
  only ever shrinks oversized text, it never grows text to fill extra
  room.** Confirmed independently on three separate apps built with this
  library (same mistake, same assumption, each time written before the
  other two's fix was checked) — give the larger tier its own dedicated
  component with its own, explicitly bigger base sizes instead of reusing
  the smaller one. **Narrower follow-up bug, easy to still hit after doing
  that correctly**: giving Large its own top-level component isn't enough
  on its own if that component still renders a *shared child* (e.g. a
  `Row`/`TotalRow` helper) whose font sizes are hardcoded inside the child
  rather than passed down as props — the child silently keeps rendering at
  the smaller tier's sizes regardless of which parent uses it. Parameterize
  every such shared child (default to the smaller tier's sizes, pass
  explicit larger ones from the bigger tier) and verify each one
  individually, not just the top-level wrapper component.
- **`alignItems: 'center'` on a column `FlexWidget` did not reliably center
  its narrower row children on-device**, despite tracing through this
  library's own gravity-mapping logic (`FlexWidget.js`'s `getGravity()` →
  `LinearLayoutWidget.java`'s `view.setGravity()`) and confirming the
  combination it computes (`CENTER_HORIZONTAL | CENTER_VERTICAL`) should be
  correct per standard Android `LinearLayout` behavior. Confirmed on-device
  the content stayed left-anchored anyway. Don't rely on a parent's
  cross-axis `alignItems` for this library — use the pattern that *does*
  reliably work instead: `justifyContent` set directly on the row that
  holds the actual content, paired with an explicit `width: 'match_parent'`
  on that same row.
- **A logomark-style icon (a grounded dot/shape with content that doesn't
  fill its own square viewBox — e.g. arcs fanning from a baseline point,
  not a tight full-bleed glyph) makes box-model-symmetric padding *look*
  asymmetric**, because the icon's own box carries meaningful built-in
  transparent padding a layout's `gap`/`padding` has no way to see or
  account for. Confirmed on both the in-app hero card (`react-native-svg`
  `LogoMark`) and widget title rows (`ImageWidget` from a pre-rendered
  PNG) — in both cases the gap from a container's top edge to the icon
  looked bigger than the gap from the bottom text to the container's
  bottom edge, even with genuinely symmetric CSS padding/gap on both sides.
  Fix: compute roughly how much of the icon's own box is transparent
  padding (measure the source SVG's real content bounding box against its
  nominal viewBox — ByteUR's mark's content filled only the middle ~55% of
  its box, ~22.5% padding top and bottom) and apply a negative margin
  (~20% of the icon's rendered size) on the side(s) carrying that hidden
  padding to pull the *visible* ink to where plain box-model math would put
  it. A tight icon-font glyph (e.g. Ionicons) generally doesn't need this —
  confirmed by compositing both icon types at the same box size side by
  side, the logomark read visibly smaller/more padded than the Ionicons
  glyphs.
- Headless RemoteViews widgets (`FlexWidget`/`TextWidget`) have no
  icon-font rendering support at all — there's no Ionicons-equivalent
  glyph available in that tree. To reuse an in-app icon (matching
  Home/History's real Ionicons, or the app's own logomark) inside a
  widget, pre-render it to a white PNG via the same Inkscape pipeline used
  for app icons/shortcut icons, bundle it under `assets/images/`, and
  display it via `ImageWidget`'s `image={require('./path.png')}` prop
  (a static `require()`, same as any other RN image source) — `ImageWidget`
  is the only way to show anything resembling an icon in this tree.
- Widget visual polish is fundamentally an iterative, by-feel tuning loop,
  not a derive-once-from-a-formula exercise — ByteUR's final widget sizing
  (icon/label/value font sizes, icon size, horizontal padding, per-tier
  ratios) went through 15+ rounds of small explicit numeric asks from the
  user ("adjust Medium's value to 12", "bump the icon a bit bigger"), each
  confirmed against a real on-device screenshot, not computed up front.
  Don't try to pre-optimize or guess a "final" set of numbers for a new
  app's widgets — implement a reasonable first pass, then expect (and
  budget time for) this kind of back-and-forth as the normal, expected
  path to a good-looking result; the user's own eye is the actual spec.
- An app with `"reactCompiler": true` in `app.json` (currently only
  ByteUR among the sibling apps — confirmed via grep, none of the others
  have it set) enforces two React Compiler hooks-lint rules that code
  copied from a sibling app *without* it can silently violate: (1) reading
  a ref's `.current` during render is rejected, including the common
  `useRef(someStableValue).current` one-liner for a value that should
  only be created once — use `useState(() => someStableValue)`'s lazy
  initializer instead, which the compiler accepts for the same "create
  once" semantics; (2) mutating a module-level (outside any
  component/hook) variable during render is rejected outright, even a
  plain `{ current: false }` object used as a manual one-time-flag. Hit
  porting CalcEI's `StackFadeIn` cold-start fade component — CalcEI's own
  version uses both patterns and compiles fine there (no React Compiler),
  but failed ByteUR's lint immediately. Often the real fix is to not need
  the module-level flag at all: if the component in question only ever
  mounts once per app lifetime by construction (no conditional
  re-render branch causing a remount, unlike CalcEI's auth/lock-screen
  tree), a plain `useState(true)` local to the component already captures
  "first mount only" without any external tracking.
- **Correction to the bullet above, confirmed 2026-11-24 — "not set in
  app.json" doesn't mean a sibling app is actually exempt.** CalcEI has no
  `reactCompiler` key in `app.json` at all, yet `npx expo lint` still
  produced the exact same ref-during-render and hook-argument-mutation
  errors described above, unprompted, on code nobody had touched (e.g.
  `const opacity = useRef(new Animated.Value(1)).current;` in its own
  long-standing `app/_layout.tsx`). Root cause: `eslint-config-expo`'s SDK
  58 version bundles these compiler-aware `eslint-plugin-react-hooks`
  rules as plain static lint, independent of whether the Babel
  `reactCompiler` transform itself is toggled on — the transform and the
  lint rule are two separate things that happened to ship together only in
  ByteUR's case before. Don't infer "this app's lint won't catch these
  patterns" from the `app.json` flag alone; check the actual installed
  `eslint-config-expo`/`eslint-plugin-react-hooks` version, or just run
  `npx expo lint` once on the specific file in question.
- **The same rule family also flags mutating a Reanimated `SharedValue`'s
  `.value` inside a worklet closure whenever that worklet sits inside a
  `useMemo`/`useCallback` factory — a real lint *error*, not a warning, for
  every single mutation line.** Hit trying to memoize a
  `react-native-gesture-handler` `Gesture.Pan()/.Tap()` chain on CalcEI's
  `TransactionRow` (standard RNGH advice: memoize gesture builders so the
  native handler isn't torn down and rebuilt every render) — every
  `someSharedValue.value = x` inside `.onStart()`/`.onUpdate()`/`.onEnd()`
  became "modifying a value previously passed as an argument to a hook" /
  "cannot access refs during render" once the whole `Gesture.Pan()...`
  chain was wrapped in `useMemo`. The exact same mutations, in the exact
  same worklet callbacks, are lint-clean when the gesture builder is a
  plain (non-memoized) `const` instead — the rule's objection is
  specifically about the SharedValue mutation happening textually inside a
  hook-factory function, not about the mutation itself. **Don't try to
  memoize a Reanimated/RNGH gesture builder whose worklets mutate
  SharedValues in a project enforcing these rules** (which per the
  correction above may be every sibling app now, not just ByteUR) — it
  isn't a gap to silence with `eslint-disable`, it's the rule actively
  disagreeing with a pattern this ecosystem's own docs recommend; revert
  to the unmemoized pattern instead of fighting it file-by-file.
- **A sibling column protected with a width bound (`flex`/`width: 0`) to
  guard against a rare extreme-content-length edge case can regress the
  *common* case** — bounding a widget row's `value` column (even with a
  label-favoring split like 1.5:1, not an even 50/50) to stop a
  pathologically long value from overflowing at an extreme squeeze ate into
  the label's own room enough to truncate a normal label ("Mobile Data") at
  the widget's *ordinary*, non-squeezed default size. Reverted per direct
  ask — the common case matters more than the rare one. General shape:
  before adding a safety bound for an edge case, check what it costs the
  typical case, and don't assume "more defensive" is strictly better.
- **`react-native-android-widget` doesn't expose Android's
  `minResizeWidth`/`minResizeHeight`** — checked the library's
  `config-plugin.type.d.ts`, it only has `minWidth`/`minHeight`/
  `maxResizeWidth`/`maxResizeHeight`. Android itself supports a *separate*
  "can be resized smaller than its initial placement size" floor via
  `minResizeWidth`/`minResizeHeight`, but this library has no way to set
  it — `minWidth`/`minHeight` serves as both the default placement size
  *and* the resize floor simultaneously. Practical effect: a widget can
  never be squeezed smaller than wherever it's first placed on the home
  screen with this library, only larger. If a request comes in for
  "let the user shrink this widget below its default," that's not
  buildable with this library's exposed config surface — the only lever is
  lowering `minWidth`/`minHeight` itself, which changes the default
  placement size too, not just the floor beneath it.
- **`react-native-android-widget` supports independent, nested click
  targets — a child element's own `clickAction` overrides whatever the
  parent/root has**, so a widget can split its interactions (e.g. tapping
  the card body opens the app, tapping one small icon on it refreshes
  instead) without any native code of its own. `clickAction="OPEN_APP"` is
  a library-special value handled entirely natively — it never reaches
  `widgetTaskHandler`/`registerWidgetTaskHandler` at all, unlike any other
  string value (including the common convention of using `"REFRESH"` as a
  self-documenting label for "trigger a re-render with fresh data" — there
  is no actual `"REFRESH"` keyword the library recognizes, any non-special
  string works identically, the task handler just always re-renders on
  every `WIDGET_CLICK`). Confirmed by reading the library's actual native
  source (`android/src/main/java/com/reactnativeandroidwidget/
  RNWidgetProvider.java` inside `node_modules`) before relying on either
  claim, not assumed from docs or memory. **Build-timing note, the
  opposite of the usual widget caveat**: unlike `minWidth`/`resizeMode`/
  `previewImage` (native `AndroidManifest`/widget-provider config, baked
  in at prebuild time, needs a real EAS/dev-client rebuild to test), a
  `clickAction` change is pure JS read generically per-render by the
  already-installed widget module — it's visible after a plain Metro
  refresh on an existing dev-client, no new native build required. Don't
  assume every widget change needs a rebuild; check whether it's touching
  native config at all first.
- **`react-native-android-widget`'s press/highlight ripple always matches
  the exact bounds of whatever element carries `clickAction`, not some
  separate hit-area or ripple-shape concept.** Confirmed from the
  library's own native source (`RNWidget.java`'s `addClickableArea()` —
  the clickable overlay is sized directly from `clickableWidget.
  getDrawingRect()`, the JSX element's own bounds). Putting `clickAction`
  on a layout spacer used for alignment (e.g. a `flex: 1, width: 0`
  element right-aligning an icon in a row) makes the *entire spacer* the
  visible press target — confirmed real case: a refresh icon's ripple
  covered half the title row because `clickAction` sat on the flex spacer
  used to push it to the row's right edge. Fix: keep the alignment spacer
  non-clickable, nest a small fixed-size element inside it, and put
  `clickAction` on that inner element instead. For a circular ripple
  specifically, also set `borderRadius` (to half the element's own
  width/height for a true circle) on that same clickable element — the
  library reads a *uniform* `borderRadius` (all 4 corners equal, via
  `getUniformBorderRadius(props)`) off the clickable view itself to clip
  the ripple's outline, but only on API 31+ (Android 12/S); on older
  Android the tap target still shrinks correctly, just without the
  rounded clip.
- A width/height-driven content-scale formula (see the `widgetScale()`
  gotcha further up) that uses `Math.min(widthRatio, heightRatio)` to avoid
  overflowing a dimension that didn't grow **permanently locks scale at 1
  once that provider's `resizeMode` (app.json) only allows one axis** —
  the un-resizable axis's own ratio is pinned at exactly 1 forever, so the
  `min()` never lets the other axis's growth through either. Once a
  provider is restricted to `resizeMode: "horizontal"` (or `"vertical"`),
  switch its scale calculation to use that one axis's ratio alone — safe
  specifically *because* the other dimension can no longer change, so
  there's no overflow risk left to guard against from it.
- **A permission granted in an external system Settings screen (not an
  in-app route) doesn't auto-refresh the screen that requested it, if that
  screen's refresh logic only uses `useFocusEffect`.** `useFocusEffect`
  (React Navigation/expo-router) only fires on an in-app route/tab change —
  it does not fire when the whole app is backgrounded (switching to e.g.
  Android's Settings app to grant a permission) and foregrounded again,
  since no in-app navigation occurred. Confirmed real bug: ByteUR's Home
  screen kept showing the "permission needed" card after the user granted
  Usage Access in Settings and returned, until manually switching tabs away
  and back. Fix: also listen for the app actually foregrounding
  (`AppState.addEventListener('change', state => state === 'active' && ...)`),
  registered/torn down inside the same `useFocusEffect` so it's only active
  while the relevant screen has focus. Worth checking on any screen in any
  app that deep-links out to a system Settings screen for a permission grant
  (location, notifications, battery optimization, etc.) and expects to
  reflect the result without the user manually navigating away and back
  first.
- **Raising a widget's `minWidth`/`minHeight` to eliminate a cramped
  smallest-size state must be paired with updating any JS-side "default
  size" constant used for that provider's own scale/layout math** — the
  two are easy to leave out of sync since one lives in native config
  (`app.json`) and the other in the component file. Confirmed real shape:
  a widget looked cramped when dragged to its registered minimum; the fix
  was raising that minimum (not patching the cramped state's spacing,
  which was tried first and explicitly rejected — "that's not what I
  meant") so the cramped zone becomes unreachable, the same way a smaller
  sibling tier that's already sitting at its own minimum can't be dragged
  narrower either. Once a provider's registered minimum changes, its
  scale-baseline constant has to change with it.
- **Stacking several legitimate fixes to a resize/scale range can each be
  individually correct while still changing the widget's *resting*
  (unstretched) size as a side effect — which then reads as an unrelated
  regression.** Confirmed real case: raising a cramped widget's registered
  minimum size (previous bullet) and separately adding a `boost` multiplier
  to use more of the gap between the real resize ceiling and `maxScale`
  (see the maxScale-vs-real-ratio gotcha below) were each made for a real,
  specific, approved reason
  — but together they also made the widget bigger/bolder *at rest*, not
  just across its stretch range, which the user later flagged as "suddenly
  different, did something get reverted." It hadn't — tracing it required
  pulling the actual build/commit history (see the gotcha below) to show
  both changes were real and deliberate, just with an unintended shared
  side effect. When changing a resize floor/ceiling/multiplier, explicitly
  check what happens to the *default*, non-resized render too, not just
  the new stretch behavior — don't assume "only the range changed."
- **If a user insists something changed after an explanation that found a
  real-but-incomplete cause, the fix is to go one layer deeper, not
  re-defend the first answer — and `eas build:view <id> --json`'s
  `gitCommitHash`/`gitCommitMessage` fields are a usable way to actually
  settle it**, even with no local git history (a repo can be deleted after
  a build without affecting that build's own already-recorded metadata).
  Pulling that data let a disputed "did the widget revert?" question get
  settled by correlating the referenced build's commit message against
  this app's own session notes, rather than re-asserting a prior
  pixel-measurement-based explanation that was true but incomplete. Don't
  try to go further by decompiling the build's actual JS bundle to check
  literal numeric constants — in a standard EAS/Hermes build the bundle is
  compiled Hermes bytecode, not readable source, and there's no
  disassembler (`hbcdump`) bundled with the Hermes npm packages or
  reliably installable in a sandboxed environment (no sudo/snap/pip). The
  commit metadata plus a direct on-device side-by-side ask is the
  practical ceiling here, not bytecode inspection.
- **A `react-native-android-widget` provider with no `previewImage` set
  falls back to Android's generic auto-generated preview** (the app's own
  launcher icon centered on a plain system-themed card) in the long-press
  widget picker, not anything resembling the widget's actual appearance —
  checked the library's `config-plugin.type.d.ts`, `previewImage` is an
  optional field with no default preview tailored to the widget's real
  background/content. If a widget's picker entry looks generic/mismatched
  with the app's brand, this unset field is the first thing to check —
  set it to a custom image (ideally matching the widget's real background
  color/gradient) at roughly the provider's own aspect ratio.
- **Setting `previewImage` isn't the same as making it depict the widget's
  real content.** Confirmed real case (ByteUR, after the above fix had
  already shipped): the preview images were a branded gradient card with
  the app's logo centered on it — looked intentional, matched the brand
  colors — but still just the bare mark, with none of the widget's actual
  rows/icons/refresh-button layout. The user's complaint ("the widget
  images are all wrong") was specifically that the picker gave no sense of
  what the widget would actually show once placed, not that the colors
  were off. Build the preview as a real mockup of that tier's own
  component tree (same icons, same row structure, placeholder data) rather
  than a generic branded card — and size each tier's canvas to its actual
  registered aspect ratio (`minWidth`/`minHeight` in app.json), not a
  rounder/more convenient one; a mismatch here is also what caused a
  second-pass re-render later in the same session, after the registered
  size itself changed. Before rasterizing, measure the mockup's own text
  (e.g. Python's `PIL.ImageFont.getlength()`) against the row's available
  width instead of eyeballing font sizes — a label+value combo that looks
  fine at a glance can still overlap once actually rendered.
- **Launcher-level icon caching is a separate layer from an app's own data
  and cache** — if an app icon (or any icon shown in launcher-owned UI,
  e.g. a widget-picker header) still looks wrong after a fix is shipped
  and the *app's* cache/data is cleared, that doesn't rule out a real
  code-level fix having worked; the *launcher app* maintains its own
  icon cache independent of any individual app's storage, and clearing an
  app's own data never touches it. Before concluding a shipped icon fix
  didn't take effect, re-verify the source asset directly (composite onto
  a solid background and visually inspect, same technique as the original
  icon work) — if it's genuinely correct in the source, the real next
  step is clearing the *launcher's* own cache or a full uninstall+reinstall
  of the app (which forces every launcher to drop any cached reference,
  since the package is gone in between), not re-doing the icon work.
- **A width/height-driven content-scale mechanism that's technically
  working can still look like "it doesn't grow when stretched" if its
  safety cap (`maxScale`) is set without checking the provider's *real*
  reachable ratio.** If `maxResizeWidth / defaultWidth` (the actual
  physical ceiling a user can ever drag into) falls short of the code's
  `maxScale`, growth stops at that lower real ceiling with headroom left
  unused under the cap — raising `maxScale` further does nothing in that
  case, since the cap was never the limiting factor to begin with. Before
  "fixing" a such a report, compute both numbers and compare them. The
  actual lever for "grow a bit more within the same physical resize
  range" is a multiplier applied to the raw ratio *before* the cap (e.g.
  `widgetScale()`'s `boost` parameter here), not a higher cap.
- **A scroll buffer that exactly matches the gap *before* a scrollable
  region can look fine at rest but crop the first item almost immediately
  on scroll.** If a list's top padding is the same small value as the
  static gap above it (e.g. both a search bar's own `paddingTop` and the
  list's `contentContainerStyle.paddingTop` using the same spacing token),
  a tiny scroll fully consumes that shared-size buffer and the first row
  starts clipping into whatever's above it right away — reading as an
  abrupt crop rather than a smooth scroll-through, even though nothing is
  structurally broken (no sticky-header overlap, no absolute positioning
  bug — just not enough buffer to scroll through before clipping starts).
  Giving the list's own top padding a visibly larger value than the
  static gap fixes both "looks tight at rest" and "crops abruptly on
  scroll" with the same change, since they're the same root cause.
- **Correction to the bullet above — a bigger buffer only delays the
  identical clip, it doesn't remove it, when the element above the list is
  genuinely static (not scrolling with the list).** Confirmed real case:
  the same screen's clip reappeared later with an even larger buffer
  already applied, because a *fixed* header never moves — list content
  always eventually scrolls underneath it regardless of how much empty
  space precedes the first row, so any finite buffer just pushes the same
  crop further down the scroll distance instead of eliminating it. "Bigger
  buffer" is the right fix only for the narrower case the bullet above
  actually describes (a buffer too small for a *normal resting view* to
  clear, so the crop shows almost immediately on the slightest scroll) —
  it is not a fix for "content scrolls underneath a pinned element" in
  general, and re-applying it a second time for that reason is itself the
  mistake to avoid. The real fix is structural: either (a) make the
  pinned element scroll away with the content (e.g. a `ListHeaderComponent`
  instead of a sibling above the list) so there's no fixed element left to
  clip under, or (b) if it must stay pinned, give its bottom edge a real
  visual boundary (a `borderBottomWidth` divider, matching however the app
  already marks section edges elsewhere) so content disappears under a
  deliberate line instead of slicing mid-row in open transparent space —
  which is what actually read as broken, not the scrolling-under itself
  (scrolling under a pinned header is completely normal UI behavior once
  there's a real edge marking where it happens).
- **If a second, completely untouched app regresses the exact same way at
  the same time as the one being worked on, stop looking at either app's
  code.** Confirmed real case: a shortcut/deep-link launch always showed
  a splash-then-navigate sequence even on what should've been a warm
  relaunch — every code-level check came back clean (`launchMode`
  correctly `singleTask`, the shortcut library correctly distinguishing
  cold vs. warm launches, splash-prevention only running once at
  module-eval time, fade state local to a persisting component instance)
  on the app being actively worked on. The same symptom then showed up on
  a *second*, completely unrelated sibling app that had zero code changes
  that session. Two independently-built codebases regressing identically,
  with no code change to one of them, rules out an app-level bug by
  construction — the real cause has to be something shared externally
  (most likely here: a device/OS setting like Android's Autostart
  permission being silently revoked, battery saver, or a recent OS update
  resetting per-app background permissions). Worth checking for this
  signal *before* spending more time auditing code: does a second app
  show the same regression with zero changes to it?
- **Setting `resizeMode: "none"` only removes the ability to drag-resize —
  it does not guarantee the live widget box matches the registered
  `minWidth`/`minHeight`.** Confirmed real case: after deleting a
  width/height-driven scale mechanism entirely on the assumption a
  fixed-size widget always renders at its registered default, every tier's
  text read noticeably smaller than before, on the *same physical card
  size* as prior screenshots (confirmed by comparing two on-device shots
  side by side — card dimensions identical, only text/icons shrank). Root
  cause: `WidgetInfo.width`/`.height` still reflects the launcher's
  *actual* placed dp box, which routinely exceeds the registered minimum
  once a launcher rounds up to its own home-screen grid cell — a
  non-resizable box isn't the same as a box that equals the design
  baseline. Fix: keep a one-time (not live-drag) fit — read
  `widgetInfo.width`/`.height` once per render and scale fonts/icons/gaps
  against the tier's own design baseline, same math as a live-resize
  scaler, just invoked once instead of on every `WIDGET_RESIZED`. Don't
  conflate "nothing can be dragged anymore" with "the rendered box will
  always match the design default."
- **Not every fixed spacing constant needs to scale with box size the same
  way — check what's already auto-compensating before scaling everything
  uniformly.** When restoring a width/height-driven scale mechanism (see
  the gotcha above), applying it to every fixed-number style including the
  outer card's padding would've been the easy default. But a container
  using `justifyContent: 'center'` with `height: 'match_parent'` already
  auto-distributes any extra box height above/below its content with no
  code needed — its `paddingVertical` constant only matters as a floor at
  the box's registered minimum, and doesn't need to scale. A row using
  `width: 'match_parent'` has no equivalent auto-compensation — its
  `paddingHorizontal` constant *is* the actual side margin, with nothing
  else absorbing extra box width, so it does need to scale or it reads as
  a vanishingly thin margin on a much wider card. Check which axis already
  has a centering/auto-distribution mechanism doing the job before scaling
  a spacing constant wholesale.
- **Two Expo config plugins' `withDangerousMod` calls for the same
  platform do not reliably execute in `app.json`'s `plugins`-array
  order.** Confirmed empirically (not from docs) by running a real
  `npx expo prebuild`: a second plugin registered *after* a widget
  library in the array, whose `withDangerousMod` callback tried to read a
  file the library's own `withDangerousMod` writes, crashed with ENOENT —
  the file didn't exist yet, despite the "reader" plugin being later in
  the array. Expo merges every plugin's `dangerousMod` registrations for
  a platform into one combined phase with no documented inter-plugin
  ordering guarantee. If a plugin's dangerousMod genuinely depends on
  another plugin's dangerousMod-written output, don't rely on array
  order — move the dependent step into a "safe"/typed mod instead (e.g.
  `withStringsXml`, even if strings.xml itself is untouched and it's only
  being used as a checkpoint) — Expo compiles every safe mod strictly
  *after* the entire dangerousMod phase finishes for that platform, which
  is the only part of this that's actually guaranteed.
- **A static widget-picker `previewImage` bitmap can never fully
  eliminate letterboxing against an unpredictable picker-determined
  preview-card shape — only a resizable preview can.** A bitmap has a
  fixed intrinsic aspect ratio the picker must preserve when fitting it
  into its own slot; tuning the image's own canvas ratio (see the
  widgetScale-adjacent gotchas above) only ever reduces a mismatch, never
  guarantees it away, since the real slot shape isn't reliably
  predictable per-launcher. Android's `android:previewLayout` (API 31+,
  `react-native-android-widget`'s own config schema doesn't expose it —
  needs a small custom config plugin to inject) has the picker inflate a
  *real* Android layout instead of a bitmap; built with `match_parent`
  root width/height (same as this app's actual RemoteViews widgets
  already use), it simply resizes to fill whatever slot the picker gives
  it, with no aspect ratio to preserve and therefore no letterboxing
  possible by construction. Keep `previewImage` registered too, as the
  pre-API-31 fallback — `previewLayout` and `previewImage` coexist in the
  same `<appwidget-provider>` XML, the OS picks whichever it supports. A
  previewLayout has no live data binding, same as previewImage — static
  placeholder content only.
  **Correction, confirmed on a real device**: `previewLayout` existing in the
  compiled APK (verified directly with `aapt2 dump xmltree` against the
  actual provider XML — not assumed from source) does not mean every
  launcher actually inflates it. It's opt-in *for the launcher*, not
  enforced by the OS just because the device's API level supports it —
  confirmed real case: a Xiaomi phone on Android 16 running Xiaomi's own
  launcher (MIUI/HyperOS, `com.mi.android.globallauncher`, not Pixel
  Launcher/stock AOSP) never inflated `previewLayout` at all and silently
  fell back to the plain `previewImage` bitmap, reproducing the exact
  letterboxing this fix was meant to eliminate — on the same build where
  this same launcher correctly picked up *other* updated provider metadata
  (a changed `minWidth`/`targetCellWidth`), ruling out a stale-cache
  explanation. No code-side fix exists for a launcher that doesn't read an
  attribute at all — treat `previewLayout` as "removes letterboxing on
  launchers that support it" (confirmed: Pixel Launcher), not as a
  universal guarantee, and don't assume a persisting letterboxing report
  means the fix didn't ship before checking the actual device/launcher.
- **Once the native splash's own exit fade is disabled (`duration: 0`,
  see the ghosting gotcha above), any in-app cover-fade's own color must
  match the splash's native `backgroundColor` exactly, not the app's own
  theme background.** Confirmed real bug: a `StackFadeIn`-style cover
  (fades a flat-colored overlay's opacity out over the first reveal) used
  the app's light-mode background color instead of the splash's — with
  the native splash now exiting instantly instead of fading, the handoff
  jumped straight from the splash's color to the cover's *different*
  color before the cover's own fade had run at all, reading as an abrupt
  snap at exactly the moment disabling the native fade was supposed to
  prevent one. The cover-fade only ever smooths the cover→content half of
  the transition; the splash→cover half needs the colors to already
  match, no animation possible across that instant a hide happens.
- **Once the native splash's exit fade is disabled, the in-app cover-fade
  that's meant to replace it needs its own duration re-tuned — the number
  it shipped with was very likely never actually seen on its own.**
  Confirmed real regression on CalcEI (`duration: 0` landed one session,
  the no-lock cold-start fade was reported "gone" a session later): before
  disabling it, the native splash's own exit fade (400ms default) ran
  *longer* than the in-app `StackFadeIn`-style cover's own fade (280ms) —
  since both start at roughly the same moment, the shorter JS-driven fade
  had already finished, invisibly, underneath the still-opaque native
  splash every single time. The native fade was doing 100% of the
  perceived smoothness; the "replacement" cover-fade was dead code as far
  as the eye could tell. Disabling the native fade for an unrelated reason
  (fixing a different screen's ghosting, see the bullet above) finally let
  the cover-fade run in the open for the first time — and at its
  never-actually-validated 280ms, it read as abrupt/absent by comparison.
  Fix: match the cover-fade's duration to whatever the native fade used to
  run for (400ms here), not whatever value it happened to already have.
  **The general lesson**: removing one of two animations that were
  layered on top of each other to "leave the other as the real one"
  doesn't guarantee the other was ever tuned as a standalone transition —
  test the survivor alone, don't assume its existing numbers were already
  calibrated for that role.
- **A row that opens its own busy/confirm sub-state should keep exactly
  one loading indicator for the action, not two.** Confirmed real bug in
  CalcEI's Settings: the "Regenerate Recovery Code" row swapped its own
  trailing chevron for a spinner while busy, while the dedicated Confirm
  button in the password-confirmation step below it *also* showed a
  spinner at the same time — two simultaneous loading indicators for one
  action. Fix: the triggering row keeps its static icon/affordance
  unchanged (it's already `disabled` while busy, so it isn't misleading)
  and only the actual action button — the one closest to where the request
  really fires — shows the spinner.
- **A row's trailing icon (chevron, caret) needs `flexShrink: 1` on its
  label `Text`, not just `justifyContent: 'space-between'` on the row.**
  Confirmed real bug in CalcEI's Settings "Backup & Restore" row: its hint
  text was long enough to wrap to 2 lines, but the label had no
  `flexShrink`/`flex` set, so it had nothing to constrain its width
  against and pushed the chevron out past the row's own padding instead of
  wrapping in place with the same gap the row's other (short, one-line)
  labels get for free from `space-between`. Fix: `flexShrink: 1` on the
  label plus an explicit `gap` on the row (space-between alone leaves no
  minimum gap once the label's own `flex`/shrink eats the slack).
- **A hand-rendered preview/mockup of a real UI component (a widget-picker
  thumbnail, an onboarding illustration, a marketing screenshot generator —
  anything that re-implements a real screen's layout in a separate script
  rather than rendering the real component) drifts out of sync the moment
  the real component's content or sizing changes, unless the mockup is
  re-derived from the same source constants rather than hand-tuned once.**
  Confirmed real bug, ByteUR's widget-picker preview mockups
  (`gen_widget_previews.py`): across one project's lifetime the real
  widgets' label text changed (a full label shortened), a tier dropped its
  labels entirely, and a tier's registered size changed — the mockup script
  kept its original hand-tuned text/sizes through all of it, so a later
  on-device check against the picker's old-but-still-live preview read as
  "the icon/logo is small... Small/Medium still use the old style," a
  correct, real complaint. Compounding it: the mockup's icon/mark sizes had
  *also* been tuned against the widgets' bare unscaled constants, never
  updated once a separate `widgetScale()`-style runtime boost multiplier
  made the real on-device render consistently bigger than those bare
  numbers — so the gap wasn't even constant, it was two independent kinds
  of staleness layered on top of each other. Fix: rewrite the mockup
  generator to compute every value from the real component's own source
  constants (replicating its actual scale/size formula, not copying a
  snapshot of its output), with each derivation spelled out in a comment
  (source constant, formula, resulting value) — a later legitimate content
  change becomes a one-line edit to the same derivation instead of a
  silent, re-discovered drift.
- **A real app asset and a design-reference/mockup file sharing the exact
  same filename in different directories is a real trap for any
  regeneration script invoked with a bare relative path.** Confirmed real
  near-miss, ByteUR's splash-image recolor: `docs/branding/splash-image.png`
  (an unrelated, never-wired-up full-bleed design mockup with a *gradient*
  background) and `frontend/assets/images/splash-image.png` (the real,
  *flat*-background shipped asset) have the identical filename — a recolor
  script invoked from inside `docs/branding/` with just `splash-image.png`
  silently resolved to the wrong one. A script built for a flat-background
  source produced a visibly smeared, uneven result when run against the
  gradient mockup instead — caught only by actually rendering and looking
  at the output before copying it anywhere, not by the script erroring (it
  ran successfully, on the wrong input). Always render/view a
  regeneration script's output and sanity-check it (dimensions match the
  real target, visually looks like a clean edit not a smear/artifact)
  before copying it over the real asset — especially when an absolute path
  wasn't used and more than one same-named file exists in the project.

- **A `slide_from_right` push with a plain `'card'` presentation genuinely
  animates both screens, not just the incoming one — a hand-written
  "faster transition" override plugin that only touches the `_right`-named
  anim files leaves the outgoing screen at the stock duration.** Confirmed
  by reading `react-native-screens`' own `FragmentTransactionKt`, not
  assumed from either app's plugin comments (which turned out wrong):
  opening a `SLIDE_FROM_RIGHT` screen pairs `rns_slide_in_from_right` (the
  new screen) with `rns_slide_out_to_left` (the screen being covered) —
  closing pairs `rns_slide_in_from_left` with `rns_slide_out_to_right`. A
  plugin that overrides only the two `_right` files (the ones that sound
  like they belong to "slide from right") leaves `rns_slide_out_to_left`/
  `rns_slide_in_from_left` fully unmodified, so the outgoing screen keeps
  sliding at the native stock ~400ms while the incoming one runs at
  whatever faster duration the plugin set — a real duration *mismatch*
  (reads as "the fast transition isn't working" or "feels laggy"), not a
  cosmetic miss. `rns_no_animation_medium` is a different file entirely,
  used only by `SLIDE_FROM_BOTTOM`/`FADE_FROM_BOTTOM` — it never backs
  `SLIDE_FROM_RIGHT` at all, confirmed in the same source file; an app
  that includes it "just in case" for a `slide_from_right`-only transition
  is shipping a dead resource file. **The actual fix, and the reason a
  sibling app's equivalent transition can look cleaner without extra anim
  overrides**: present the secondary screen as `presentation:
  'transparentModal'` (Android) instead of leaving it on the default
  `'card'`. Confirmed in `ScreenStack.kt`'s `onUpdate()`: a translucent
  (`transparentModal`) screen's `FragmentTransaction` never adds/removes
  the screen underneath at all — it's left attached and untouched — so no
  enter/exit animation ever runs on it, sidestepping the whole
  `_left`/`_right` file-pairing question. This is exactly how CalcEI's own
  "secondary screens slide in without moving the screen underneath" feel
  works (its `MODAL` constant is `transparentModal` on Android), which
  looked at first like a different/better transition implementation but is
  actually a different *presentation mode*, not extra animation tuning.
  Confirmed real bug + fix: ByteUR's single `per-app` push used the default
  `'card'` presentation with only the `_right` pair + the irrelevant
  `rns_no_animation_medium` overridden; switched to `presentation:
  'transparentModal'` + `contentStyle: { backgroundColor: 'transparent' }`
  (safe since the screen already paints its own opaque background), and
  dropped the dead `rns_no_animation_medium` override. If a screen's own
  content doesn't paint a full opaque background already, add one before
  using `transparentModal`, or the screen underneath will visibly show
  through at its edges.
- **Standing cross-app standard (set 2026-12-14, confirmed smooth on-device
  on CalcEI's Savings Goals screen): a "both screens move" transition —
  small shift (~20%, not full-width) + alpha cross-fade on both the
  incoming and outgoing screen, no card shape/shadow/dim — reusing
  react-native-screens' `'default'`-named animation slot on Android,
  paired with `presentation: 'card'` (not `transparentModal`, same
  participation reasoning as the gotcha above).** This is a third,
  visually distinct motion family from the two above — not a variant of
  either: it is MIUI/HyperOS Settings' own "shared axis X" feel (confirmed
  by frame-extraction against a real MIUI recording), as opposed to
  Shopee's full-width-parallax-plus-dim-scrim (full-width translate on
  both screens, no fade, plus a true darkening overlay — the overlay part
  specifically is *not* achievable through an Android View Animation XML
  override at all, since `<alpha>`/`<translate>` can only animate a view's
  own existing properties, not paint a new layer; would need a custom
  Fragment transition class or injected overlay view instead) or this
  checklist's own house `slide_from_right`+`transparentModal` style (new
  screen slides in only, underneath never animates). `'default'` is used
  specifically because it's the one named `animation` value nothing else
  in a typical app sets (the root `Stack`'s own default is
  `slide_from_right`), so overriding its four Android XML resources
  (`rns_default_enter_in`/`rns_default_enter_out` for the push,
  `rns_default_exit_in`/`rns_default_exit_out` for the pop, each a `<set>`
  of one `<translate>` + one `<alpha>`) is scoped to only the screen(s)
  that opt into it, at the same duration as the rest of the app's
  transitions (don't let it drift, same mismatch risk as the gotcha
  above). **`rns_default_exit_out.xml` (the pop/close side) needs
  `android:zAdjustment="top"`, copied from react-native-screens' own stock
  file for this exact animation name** — without it, the reappearing
  screen draws over the closing one during the pop (confirmed: the stock
  file has this attribute, a hand-written override easily omits it since
  nothing else in this checklist's other custom anim files needs it). The
  visible symptom of skipping it isn't a crash or an obviously-wrong
  z-order glitch — on a light/cream-background app, the two screens'
  overlapping translucent content briefly washes to a near-blank frame at
  the transition's midpoint, which read to the user as "stiff, feels like
  two movements" rather than one continuous motion; confirmed by
  frame-extracting a user-provided screen recording (one genuine blended
  frame on the push side, a single flat-blank frame with no blend at all
  on the pop side, pointing straight at the missing z-order rather than
  the alpha/translate math itself). **Use this shift+cross-fade treatment
  as the default choice for any screen that should read as genuine
  two-screen motion — except a POS/fast-input context (till, order-entry,
  anything optimized for rapid repeated taps), which should stay on the
  lightest/fastest option (the plain `slide_from_right`+`transparentModal`
  house style, or no animation) instead, since cross-fade motion works
  against the instant feel that context needs.** Also needs a real native
  build to verify, same as every entry in this section — and specifically
  watch for a false negative: an already-installed dev-client APK built
  *before* this plugin change still happily accepts a live Metro-reloaded
  JS `animation: 'default'` prop, but silently falls back to whatever
  `'default'` resources were actually compiled into that older binary
  (the library's own unrelated stock fallback, not this override) — a
  "doesn't work"/"feels different" report right after changing only the
  plugin, with no new build triggered yet, is this stale-binary trap, not
  necessarily a bug in the new XML.
- **A local draft/input state that should reset when an external source
  value changes needs a `key`, not a `useEffect` that calls `setState`.**
  Syncing a controlled `TextInput`'s local state from a prop via
  `useEffect(() => setText(propValue), [propValue])` is the textbook
  "mirroring a prop into state" anti-pattern React's own docs warn against,
  and React Compiler's `react-hooks/set-state-in-effect` lint rule catches
  it directly (confirmed real, not a false positive — read the rule's own
  explanation before assuming otherwise). Fix: remove the effect, and have
  the *parent* pass `key={`field-${externalValue}`}` (or any value that
  changes exactly when the external source does) — the component remounts
  and its `useState` initializer re-runs fresh, without remounting on every
  keystroke, since the external value only actually changes after a
  successful save round-trip, not while the user is still typing.
- **Before writing a translation key with a `{{placeholder}}`-style template
  slot, confirm the app's own `t()` function actually supports
  interpolation — a hand-rolled i18n layer (not a library like `i18next`)
  often doesn't.** Confirmed real near-miss: ByteUR's `useI18n()` is a plain
  path lookup (`get(path, locale)` in `I18nContext.tsx`) with zero
  parameter/interpolation support — a key like `'Total over the last
  {{days}} days'` would have rendered the literal, un-substituted
  `{{days}}` text to the user. Caught by reading the actual `t()`
  implementation before relying on it, not assumed from how other i18n
  systems typically work. Fix for a hand-rolled, no-interpolation `t()`:
  either full string concatenation from already-translated atomic words
  (fragile across languages with different word order, only safe for
  short/simple phrases), or — safer, and what most of ByteUR's existing
  strings already do — distinct, fully-written-out keys per case (e.g.
  `trendSummary7`/`trendSummary30` instead of one interpolated key), so
  translation quality never depends on a word-order assumption holding
  across languages.
- **A new tappable chip/pill/input component needs its `accessibilityLabel`
  set explicitly from the moment it's written, even when it has a visible
  `Text` child** — don't assume the child text is enough just because the
  component also has `accessibilityRole="button"`. Confirmed twice in one
  review pass on the same day: a new toggle-chip component and a new
  settings text-input row both shipped with no `accessibilityLabel` at all,
  while every *other* chip-style control already in the same codebase
  (`FilterChip`, `Chip`, `GradientSwatch`) explicitly sets one. Cheapest
  prevention: when copying an existing interactive component's structure to
  build a new one, copy its accessibility props too, not just its visual
  styling — a visual-only copy is exactly how this keeps slipping through.
- **A numeric input's placeholder example text shouldn't repeat a unit
  that's already shown as a separate fixed label next to the input** —
  confirmed real, user-screenshotted: a GB-denominated limit field showed
  "E.g. 5 GB GB" because the placeholder string included "GB" *and* the
  input box had its own adjacent "GB" text. If a fixed unit suffix/prefix
  sits next to a numeric input, the placeholder's example should be the
  bare number only.
- **An EAS (or any cloud CI) build can fail `npm ci` with a "lock file out
  of sync" error even when the committed lock file is genuinely correct and
  passes `npm ci` locally** — if the dev machine's npm major version
  differs from the CI build worker's. Confirmed real and reproducible
  (twice, identical failure) on a project where local npm was 11.x and the
  EAS Android build worker ran 10.9.9: npm 11 didn't need a separate nested
  copy of a transitive peer dependency that npm 10 does, so a lock file npm
  11 wrote and considers complete reads as "missing" a package under npm
  10's stricter resolution. Don't assume the CI failure is a real dependency
  problem just because grepping the lock file for the "missing" package/
  version turns up nothing — that's exactly what this looks like. Fix:
  regenerate the lock file with the *CI's* npm version specifically
  (`npx npm@<ci-version> install`), not whatever npm happens to be ambient
  on the dev machine, then verify with `npx npm@<ci-version> ci` before
  trusting it.
- **Two independent data-loading hooks/effects with no explicit dependency
  between them can race on a screen's first-ever mount**, with one reading
  an empty/stale data source before the other has finished populating it —
  and if the reader's own effect deps never change again on their own, it
  never gets a second chance to see the real data. Confirmed real: a trend-
  chart hook fetched from a SQLite table on mount, while a sibling hook's
  own backfill (the thing that actually writes rows into that table) fired
  at the same time with no ordering guarantee — on a fresh install, the
  chart could read an empty table and then never refetch, since its only
  dependency (a user-togglable day-window) doesn't change by itself. The
  user had to manually tap the toggle to force a refetch, which is what
  actually "fixed" it, not a nonexistent race-condition fix. Generalize: a
  read-only hook sourced from the *same* data another hook writes needs an
  explicit refresh signal tied to that write actually happening (e.g. pass
  the writer's own result-count/last-updated value in as an extra effect
  dependency), not just its own unrelated inputs.
- **A "don't re-notify for the same thing twice" dedup flag should only
  reset when the tracked value actually changes, not on every save** —
  resetting it unconditionally means re-saving the *same* unchanged value
  (a blur firing again, a form re-submitting) re-arms an alert that already
  fired, producing a duplicate. Confirmed real: a "data limit reached"
  notification fired three times in a row from the user re-entering the
  same limit value while testing Settings. Fix: compare the new value
  against what's already stored (in SQL, an upsert's `ON CONFLICT` can
  reference both the existing row and the incoming `excluded` row directly
  in a `CASE` expression) and only clear the dedup flag when they actually
  differ.
- **A drag-and-drop gesture's reported view-relative touch coordinate
  (`e.y`/`e.x`) can be unreliable right at a delayed-activation transition
  (e.g. `activateAfterLongPress`)** — confirmed real: a drag-to-reorder
  feature's "where inside the row did the finger grab it" offset, read from
  `e.y`, landed near 0 for every row, making the dragged item visibly jump
  to meet the finger on grab. The library's own docs already call the
  absolute coordinate (`e.absoluteY`/`e.absoluteX`) more reliable "when the
  view attached to the handler can be transformed as an effect of the
  gesture" — but even that alone isn't enough; pair it with a *real
  measurement* of the touched view's own position (a classic
  `ref.measureInWindow()` callback, not Reanimated's synchronous `measure()`
  inside the gesture callback — that turned out unreliable in the same
  session, returning 0/null regardless of `collapsable={false}`) rather
  than computing the grab point from either coordinate alone.
- **A layout constant explicitly documented as a generous upper-bound
  estimate (not the true value) is unsafe to multiply by an index/count for
  anything that needs to be pixel-accurate** — a fixed-height list's
  `ROW_HEIGHT` sized generously for a large font-scale setting, used as
  `index * ROW_HEIGHT` to estimate a row's position, drifted further off
  the deeper into the list the row sat: correct at index 0, badly wrong by
  index 20+. Any per-row crossing/threshold math built on the same constant
  (e.g. converting a drag's raw pixel offset into "how many rows has this
  crossed") has the identical problem in the other direction — dividing an
  exact pixel distance by a too-large constant undercounts rows crossed.
  Fix: measure the real value once (e.g. the same `measureInWindow` call
  already capturing position can also read the view's actual `height`) and
  use that for the duration of the specific operation, falling back to the
  estimate only as a safety default before the real measurement resolves.
- **A dragged element that tries to stay visible inside a reorderable list
  and cancel out its own list-driven reposition with a compensating
  transform is fighting an inherently asynchronous move, not a fixed
  offset** — the reposition only happens after a state update round-trips
  through a re-render, never truly instant, so any transform computed to
  "cancel" it either fires too early (visible jump) or too late (visible
  lag/tug), and tuning the easing duration only ever trades one symptom for
  the other. The fix that actually worked: render the dragged element as a
  floating overlay decoupled from the list's own relayout entirely —
  positioned straight off the raw touch point, with the real list cell
  simply invisible (not animated) while it's active. Worth reaching for
  this architecture directly on the next drag-and-drop feature instead of
  re-discovering the race through several rounds of easing-duration tuning.
- **Programmatic auto-scroll (`scrollToOffset`) firing repeatedly while a
  gesture-handler drag is actively held on a row inside the same scrollable
  list can get the touch cancelled outright by Android**, read by the drag
  gesture as the finger lifting and dropping the item mid-hold even though
  it was never released — the native scroll responder's own touch handling
  was competing with the imperative scroll calls for the same active
  pointer. Fix: disable the list's native scroll responder
  (`scrollEnabled={false}`) for the duration of the drag; it only gates
  touch-initiated scrolling; `scrollToOffset` still works with it off.
- **A "budget spent" / overrun tracker must not get reset inside a shared
  stop/cleanup function that fires for more than one distinct reason** — an
  auto-scroll-while-dragging feature's "stop" handler fired both when the
  finger left the trigger zone and when the scroll budget ran out; resetting
  the tracker in that one shared place meant the budget got silently
  re-armed every time a real continuous gesture's natural micro-movements
  restarted the loop, so a limit meant to be hit once never actually stuck.
  Reset state only at the specific point that logically owns starting
  over (here: a brand new drag, or the tracked direction actually
  changing), not in code shared by multiple different stop conditions.
- **A "don't repeat this notification/action" dedup flag read-then-later-
  written is a real race when more than one independent trigger can call
  the same check function** (a foreground poll, a background task on its
  own DB connection, every settings save) — a plain `if (alreadyDone)
  return; ...do the thing...; markDone()` has a genuine gap between the
  read and the write where two callers can both see "not yet done" and
  both act. Confirmed real: a data-limit notification could fire twice if
  a background task happened to run around the same moment the app was
  foregrounded. Fix: make the *claim* atomic, not just the write — a single
  conditional `UPDATE ... WHERE <not-already-claimed>` whose affected-row
  count tells the caller whether *it* won the claim, checked *before*
  taking the externally-visible action (sending the notification), not
  after. This is strictly different from (and doesn't replace) also
  guarding against *resaving the same unchanged value* re-arming the flag —
  that's a separate bug with a separate fix (compare old vs. new value in
  the same upsert), both can be needed on the same flag.
- **N sequential individual SQL writes in a loop should be wrapped in one
  transaction**, not left as N bare round trips — each is its own commit/
  fsync cycle, and on a real device with real data volume (confirmed: 100+
  installed apps, one upsert per app, every time a usage screen opens) that
  adds real, measurable latency for zero correctness benefit. `db
  .withTransactionAsync(async () => { for (...) { await db.runAsync(...) }
  })` (the non-exclusive variant is enough when nothing else writes to the
  same rows concurrently) turns it into one commit. Cheap to add, easy to
  forget when a loop started small and only grew data volume later.
- **`expo-print`'s `Print.printToFileAsync({ html })` already returns a
  real, directly-usable file (`.uri`)** — no need to request `base64: true`
  and manually re-write the bytes through `expo-file-system`, unless
  targeting the older legacy filesystem API specifically (CalcEI's own
  `exportPdf` needs that round-trip only because of a historical Expo Go
  file-reading reliability issue with the legacy API; it doesn't apply to
  the newer class-based `File`/`Paths` API). To give the output a real,
  localized filename instead of expo-print's own generic one, use the class
  -based API's `File.move(destination)` (confirmed against SDK 58 docs, not
  assumed): `await new File(printResult.uri).move(new File(Paths.cache,
  'nice-name.pdf'))` relocates/renames it in place and updates `.uri` to
  match — cleaner than a base64 copy when the base64 workaround's original
  reason doesn't apply.
- **An HTML→PDF export's narrow numeric table column (`td.num` or
  equivalent) needs `white-space:nowrap` whenever the formatted value can
  contain a literal space the browser is free to wrap on.** A byte-size
  formatter like `formatBytes()` returns `"51.6 MB"` — number, space, unit —
  and a 9-column usage-report table only gives each numeric column a few px
  at a typical print font size, so values like "51.6 MB" or "362.2 KB" wrap
  into two lines mid-value, with the unit stranded under the number.
  Confirmed real bug, ByteUR's Export Usage Report PDF (2026-12-06), caught
  from a real device screenshot. Fix: add `white-space:nowrap` to that
  column's CSS class. **Before porting this fix to a sibling app, check
  whether its own exported values actually contain a space at all** — don't
  assume every app's export has the same risk just because the CSS looks
  similar. CalcEI's own PDF export (`src/utils/export.ts`) has the identical
  `td.num{text-align:right;font-weight:600;}` with no `nowrap`, but was
  confirmed NOT to need the fix: its amounts render as `Rp44.900` (Indonesian
  Rupiah formatting — a period thousands-separator, no space anywhere in the
  string), so there is nothing in that value for the browser to wrap on
  regardless of column width. The CSS gap is real but inert there; only a
  value shape with an embedded space (a unit suffix, a thousands-separated
  currency that uses a space, etc.) actually triggers this class of bug —
  check the real rendered string before assuming a shared-looking export
  template needs the same patch.
- **An HTML→PDF export's `page-break-inside: avoid` on a block taller than one printed page
  doesn't just fail to keep it together — some print engines (WebView/Chromium's PDF
  pagination) duplicate the whole block across the page break instead of flowing it.** Wrapping
  a multi-row table (categories, budget rows, debts — anything whose row count isn't bounded) in
  one `avoid`-break div works fine while it's short, then breaks exactly when the data grows
  enough to not fit, which is also exactly when it's hardest to notice in a quick test with a
  handful of rows. Confirmed real bug: CalcEI's `exportInsightsPdf` wrapped its Category Leaders
  and Budget vs Actual tables each in one `.table-section{page-break-inside:avoid}` div; once
  rendered content exceeded a page, the whole section (chart + table) printed twice — once at
  the bottom of a page, again at the top of the next. Fix: don't mark the outer container
  `avoid` — mark only the atomic unit that must not split (`tr{page-break-inside:avoid}`), and
  glue a heading to the start of its table with `h2{page-break-after:avoid}` instead; the
  section itself is then free to flow naturally across as many pages as it needs.
- **When asked to build something "like [sibling app]," go read that
  sibling's actual component before building** — don't assume this app's
  own nearest-looking existing component is an acceptable stand-in. Built
  an export-format picker reusing this app's own existing plain-list-style
  menu as the closest available pattern; the user meant literally go read
  the *named* sibling apps' real components, which turned out to have a
  materially richer pattern (a colored icon badge per option, a loading-
  state that replaces the options entirely during the async action, error
  handling around it) that wasn't derivable by analogy from this app's own
  simpler menu alone. "Like X" is a pointer to real source, not a vague
  stylistic gesture.
- **After ANY command that touches `package-lock.json` in a project built
  via EAS (`npm install`, `npx expo install <pkg>`, `npm audit fix`, ...),
  regenerate the lockfile under EAS's own npm version before building** —
  local dev machines here run npm 11.19.0, EAS's build workers run npm
  10.9.9, and these two resolve/write `package-lock.json` differently
  enough that a lockfile regenerated locally can fail EAS's own `npm ci`
  with `EUSAGE: Missing: <pkg> from lock file`, even though it installs
  fine locally. This is separate from (and in addition to) the existing
  "run expo-doctor before every build" check for SDK patch-version
  mismatches. `npx npm@10.9.9 install` then `npx npm@10.9.9 ci --dry-run`
  to verify, before `eas build`, not after it fails and burns a build-
  quota slot. Confirmed to recur on the same project after being fixed
  once and not made a standing habit — fix it as a habit, not a one-off.
- **Expo Router's default `web.output: "server"` makes even an
  Android-only EAS build run a web/server static-export pass that
  evaluates the root `_layout.tsx` module in a plain Node context (no
  `window`)** — any module-scope code (not inside a component/effect) that
  calls a browser- or native-only API (AsyncStorage, SQLite, a native
  module) can crash the *entire Android build* this way, even though the
  app never ships on web and nobody asked for a web build. Guard such
  calls with `if (Platform.OS !== 'web') { ... }` when the app is
  native-only, or move them into a `useEffect` instead of module scope.
  When an EAS build fails with just "Unknown error, see logs of phase
  X" and the CLI's own output has nothing more specific: `eas build:view
  <id> --json` for the `logFiles` signed-URL array, `curl` it (the content
  is Brotli-compressed, not gzip — decode with Node's
  `zlib.brotliDecompressSync()`), then grep the decoded JSONL for the real
  stack trace. Reproduce locally before spending another cloud build:
  `npx expo export:embed --eager --platform android --dev false` runs the
  same eager-bundle step EAS does.

- **`@react-native-community/datetimepicker`'s single `onChange` prop (both
  the `<DateTimePicker>` component and `DateTimePickerAndroid.open()`) is
  deprecated as of v9.2.x** — it logs `DateTimePicker: \`onChange\` is
  deprecated. Use \`onValueChange\`, \`onDismiss\`, and
  \`onNeutralButtonPress\` instead.` at runtime on every app that still
  wires up `onChange`. Confirmed in CalcEI (`src/components/
  PickerPopups.tsx`, 4 call sites). Purely a callback split, no behavior
  change: `onChange: (event, date) => { if (event.type === 'set' && date)
  onPick(date); }` becomes `onValueChange: (_event, date) => onPick(date)`
  — `onValueChange` only ever fires on an actual pick, so the manual
  `event.type === 'set'` guard and the `date` optionality both go away.
  `onDismiss`/`onNeutralButtonPress` take the other two cases `onChange`
  used to multiplex through `event.type`, if the code cared about them at
  all (CalcEI's didn't — dismiss was already a no-op). Any other app using
  this library (ByteUR, CuanDesk, WOAssist) likely has the same warning;
  check before assuming it's only a CalcEI issue, and confirm with the
  user before touching a sibling app per the "don't touch sibling apps
  unasked" rule.
- **A native home-screen widget's static preview image (Android's
  `previewImage`, iOS equivalent) is almost always a hand-maintained second
  implementation of the widget's own layout** — a separate SVG/HTML/image
  generator script with its own independently-chosen constants, in a
  different unit system and rendered by a different engine than the real
  widget component. Confirmed across three apps' widget work (ByteUR,
  CuanDesk, CalcEI): every time the real widget's size/spacing changed,
  the preview had to be hand-re-synced, and it drifted repeatedly (one
  app's preview button radius sat at 25% of height while the live code's
  own flat radius constant, on a much-shrunk button, read closer to a
  full pill — same code, different-looking preview purely from an unsynced
  preview-only constant) — this, not the actual sizing judgment calls, was
  the main cause of many back-and-forth tuning rounds. Fix: make the
  preview generator import the live component's own named size constants
  rather than hand-copying numbers into a parallel script; if the preview
  must stay a genuinely separate file (no renderer for the native widget
  library's JSX outside the real OS), at minimum keep the *same named
  constants* in both places and change them together in the same edit,
  never one-then-sync-later. For a genuinely new widget layout (not just
  copying an existing app's proportions), prototype it as an HTML/CSS
  mockup in a real browser first (an artifact page or a local file) —
  real flexbox truncation and real font metrics catch collision/sizing
  problems a hand-drawn SVG mockup can't; one attempt at an "accurate"
  SVG mockup caused an actual text overlap a real flexbox layout
  wouldn't have, because plain SVG `<text>` has no truncation. When
  copying a sibling app's sizing ratios as a starting point, copy from
  the one the user has actually confirmed looks right on a real device —
  not whichever sibling happens to share a registered width/height, if
  that sibling's own tuning isn't settled yet either (copying CuanDesk's
  still-mid-tuning numbers into CalcEI triggered more rounds, not fewer).
  Get one real on-device screenshot early, before many rounds of
  static-mockup tuning — it calibrates (or invalidates) every ratio-based
  guess far faster than iterating blind against an approximate render.
- **An SVG-based widget-preview generator that sets a translucent fill as
  `fill="rgba(r, g, b, a)"` (the CSS functional-notation color, as a plain
  presentation attribute) silently renders solid opaque black instead —
  not a parse error, no warning, just wrong.** Confirmed real bug on
  CalcEI: `rgba()` is not valid SVG 1.1 inside the `fill` presentation
  attribute (SVG's own `<paint>` grammar only accepts `#hex`/`rgb()`/named
  colors/`none`/`currentColor` there — `rgba()` needs browser-level CSS
  Color Module 4 support, which the SVG→PNG rasterizer used to build these
  previews, Inkscape via its CLI, doesn't have), so every icon-circle
  background and button background in the exported preview PNGs came out
  pure opaque black (`(0, 0, 0, 255)`, confirmed by sampling pixels) while
  the raw `.svg` source's own color math looked completely correct —
  the live widget (rendered by Android's real RemoteViews, which *does*
  support `rgba()`) looked nothing like its own preview as a result. Fix:
  split any translucent SVG fill into two separate attributes instead —
  `fill="rgb(r, g, b)" fill-opacity="a"` — which every SVG renderer
  (including Inkscape) honors; this is the exact same pattern the `text()`
  helper in these preview scripts was already using correctly for text
  opacity, just not yet applied to shape fills. Don't assume a preview PNG
  that "looks dark/muted" is a legitimate design choice — sample its actual
  pixel values (`PIL.Image.getpixel`) against the SVG source's intended
  color before trusting it as a representative mockup.
- **A deep link into a screen presented as a `transparentModal` (iOS
  `'card'`/Android `'transparentModal'`, the standard "slide up over
  what's already showing" pattern) must never be allowed to resolve as a
  Stack navigator's own bare cold-start initial route.** Confirmed real
  bug on CalcEI: a home-screen widget's quick-add button deep-linked
  straight to `calcei://add?type=expense`, a real file-based route
  presented exactly this way (transparent background, by design, so its
  slide-up shows Home underneath). On a cold launch, Expo
  Router/React Navigation's own automatic linking resolution doesn't wait
  for the app's "fully ready" gate — it resolves the Stack's initial state
  directly from the pending URL the moment the Stack first mounts, which
  for a URL matching exactly one file route means that screen becomes the
  Stack's *only* entry, with no real screen underneath it at all. A
  transparent/modal screen's slide-up animation then exposes whatever's
  actually behind it in that case — the raw Activity window background
  (the splash image/color), not Home — read as the splash "flashing"
  through the modal on a real device. Apps that already have a staged
  cold-start navigation path for some *other* entry point (an OS app-
  shortcut menu, a notification tap) typically solve the general version
  of this already: never `router.push`/`replace` until the Stack has
  rendered its own real default route first, then push the modal screen
  on top of that. The fix for the newly-discovered entry point is to route
  it through that *same* staging, not to re-derive a new one — but doing
  so requires the deep link to NOT match a real file route in the first
  place (point it at a made-up path the app's own file router has no
  screen for, e.g. `calcei://quick-add` instead of `calcei://add`, and
  resolve it yourself via a manual `Linking` listener), since there is no
  way to tell automatic linking resolution "don't navigate yet, wait
  until the app is ready" for a URL that genuinely matches one of its own
  routes.
- **A screen whose initial state is derived from navigation/route params
  via a `useState` initializer only reads those params once, at mount —
  a repeat deep link or shortcut tap that lands on the *same already-
  mounted* screen instance with different params silently does nothing.**
  Confirmed real bug on CalcEI: an Add Expense/Add Income screen read
  `params.type` only inside `useState(() => ...)`; tapping "Add Expense,"
  going back, then tapping "Add Income" from the same entry point left the
  screen showing Expense, because the navigator reused/updated the
  existing instance's params in place rather than remounting it. One
  specific caller (an OS app-shortcut menu) had already been patched
  around this by forcing a `router.replace()` instead of `push()`
  whenever that screen was already on top — correct for that one caller,
  but any *other* entry point reaching the same screen (a second shortcut
  type, a widget, a future deep link) needed the identical special-casing
  remembered independently, or the bug reappeared there too — which is
  exactly what happened. The more robust fix lives in the screen itself,
  not in every caller: a plain `useEffect` keyed on the route param,
  re-syncing the derived state (and anything that should reset alongside
  it, e.g. a dependent category selection) whenever that param changes on
  an already-mounted instance, guarded so it never clobbers a *different*
  kind of navigation into the same screen (e.g. editing an existing record
  by id). Prefer "the screen defends itself" over "every caller remembers
  the workaround."
- **A single shared "popup backdrop" style, reused by every Modal-based
  popup in the screen/app regardless of what *kind* of popup it is, can
  silently carry one wrong side-padding value for all of them —
  check the sibling app's *real* value per popup type, not one guessed
  constant.** Confirmed real bug on ByteUR: both its picker popups
  (period-type/month/custom-range in `history.tsx`) and its Sort By menu
  (`per-app.tsx`) shared one `padding: 64` backdrop style, reported by the
  user as a new Export dialog (added this round, copying the same shared
  style) looking too narrow/inset next to a CalcEI screenshot. Checking
  CalcEI's *actual* source (not memory/assumption) showed it doesn't use
  one value either: its shared "pick one" popup (`PickerPopups.tsx`'s
  `Popup`, reused by `SortMenu.tsx` too) uses 32px side padding, while its
  separate dialog-card component (`KeyboardSheet.tsx`'s `variant="dialog"`,
  what the Export sheet should match) uses 24px — two different
  components for two different popup *shapes*, not one shared value tuned
  for either. ByteUR's 64px matched neither. Fixed by giving the dialog its
  own backdrop style (24px) instead of reusing the shared one, and
  correcting the shared "pick one" backdrop to 32px for every popup that
  actually is that shape (checked app-wide first — grepped for every
  `<Modal` in the codebase, found only 2 files, both popup *kinds*
  classified and fixed, not just the one the user happened to screenshot).
  **How to apply**: when a popup's margin/padding is reported as "wrong"
  or "doesn't match $OTHER_APP," don't assume it's one isolated value —
  grep the whole app for every popup sharing that same style constant,
  classify each by which of the sibling app's *distinct* popup components
  it's actually analogous to (a compact picker menu and a content dialog
  are not the same shape and don't share a margin value even within one
  sibling app), and fix each occurrence to its own correct match.
- **A "one unit of overrun/grace past a limit" budget stored as a
  resettable counter (reset whenever the triggering condition goes
  false, re-armed whenever it goes true again) can be re-granted an
  unlimited number of times by oscillating the triggering condition,
  even though the code's own intent was "grant this once, then stop for
  good."** Confirmed real bug on CalcEI: a drag-to-reorder list's
  edge-autoscroll let the dragged row ease one extra row's height past
  its same-day boundary so the boundary row wouldn't end up pinned flush
  against a header — implemented as `{ dir, used }` where `used` reset to
  0 every time the drag moved off the boundary and a fresh budget armed
  every time it came back. A continuous drag that oscillates up/down
  near the same edge (completely normal while trying to drop a row
  precisely) left the boundary, came back, and got a brand new 76px
  grace allowance *every single cycle* — the list crept further in that
  direction forever, confirmed on a real device as "the screen keeps
  shifting upward the longer I drag." The fix: replace the resettable
  counter with a fixed anchor — the scroll offset at the moment the
  boundary was *first* reached, captured once and cleared only when the
  whole gesture/drag starts over (never when the triggering condition
  merely toggles off and on within the same gesture). Clamp against
  `anchor ± budget`, not against an accumulating `used` tally. **How to
  apply**: any "N units of grace past a limit, once" mechanic — overrun
  scrolling, a snackbar's one free retry, a swipe's one extra rubber-band
  inch — needs its budget anchored to a fixed reference point for the
  whole session/gesture it belongs to, not reset by every entry/exit of
  the condition that triggers it. If the condition can plausibly flicker
  true/false/true while the user holds one continuous interaction, a
  resettable counter will eventually be exploited by that flicker.
- **Blocking screenshots/screen-recording app-wide (Android
  `FLAG_SECURE`, e.g. via `expo-screen-capture`'s
  `usePreventScreenCapture()`) makes Android show the native splash
  screen on every return-to-foreground task switch, not just real cold
  starts — and this is a documented OS trade-off, not a bug to chase.**
  Confirmed via `adb logcat` on a real device (not guessed): tapping a
  home-screen shortcut to bring an already-running CalcEI task back to
  front logged `ActivityTaskManager: moveTaskToFront ... newTask=false
  taskSwitch=true processRunning=true activityCreated=true` (a genuine
  warm resume, same process, same Activity instance, nothing recreated)
  immediately followed by `WindowManager: Try to add startingWindow
  type = STARTING_WINDOW_TYPE_SPLASH_SCREEN ... preAllowTaskSnapshot =
  false`. Android normally shows a cached screenshot of the app's last
  frame as the "starting window" placeholder while bringing a task to
  front (so a warm resume looks instant, no flash) — but it refuses to
  cache that snapshot for any window flagged `FLAG_SECURE`, by design
  (the snapshot cache is itself a form of screen capture). With no
  snapshot allowed, the OS falls back to the app's splash-screen theme
  as the starting window instead, every single time, even on a pure
  foreground-switch with no process/Activity recreation at all — easy to
  misdiagnose as a cold-start navigation bug (staged deep-link routing,
  `SplashScreen.hideAsync()` timing, a fade-in cover animation) when the
  real cause is one step earlier, at the OS window-manager level, and
  invisible to any of the app's own JS/native splash-handling code.
  **How to apply**: before spending time on a "splash/branding flashes
  on resume" report in an app that blocks screen capture, check for
  `FLAG_SECURE`/`usePreventScreenCapture()` first and confirm with
  `adb logcat | grep -i "STARTING_WINDOW\|preAllowTaskSnapshot"` while
  reproducing — if it logs `preAllowTaskSnapshot = false` on a resume
  where `activityCreated = true` (not a real Activity recreation), this
  is the OS-level snapshot restriction, not an app bug, and the only
  real fix is narrowing or dropping the screen-capture block (a product
  trade-off to raise with the user, not a code fix to guess at).
- **A notification tap that should deep-link somewhere only reaches the app
  for a foreground/backgrounded launch — a genuinely COLD (fully killed)
  launch caused by that same tap never fires
  `addNotificationResponseReceivedListener` at all**, confirmed via
  `expo-notifications`: by the time that listener registers, the OS has
  already delivered (and internally consumed) the tap that caused the cold
  launch, since the JS runtime didn't exist yet to receive it. This is easy
  to ship and never notice, since the live listener alone makes every OTHER
  case (app already open, or merely backgrounded) work correctly — only a
  fully-swiped-away-then-tapped test catches the gap. Fix: pair the live
  listener with a one-time `getLastNotificationResponseAsync()` check, run
  once the navigator genuinely exists (gated the same way a cold-launch
  deep link already has to be, to avoid pushing before the Stack mounts),
  and call `clearLastNotificationResponseAsync()` after handling it so a
  stale response can't resurface and wrongly re-navigate on some later,
  unrelated cold start. Confirmed real bug in CalcEI: a Backup Reminder
  notification only opened Home when tapped from a fully-closed app state.
- **A PIN/biometric app-lock's "grace period, don't re-lock if backgrounded
  only briefly" timer stored purely in an in-memory `useRef` doesn't survive
  whatever external launch path cold-starts a fresh JS process instead of
  resuming the warm one** — a home-screen widget's quick-add button is the
  common case, since it launches via `Intent.FLAG_ACTIVITY_NEW_TASK` from
  outside any Activity (the only way a widget *can* launch anything), unlike
  tapping the app icon or returning from Recents, which Android's
  `singleTask` launch mode resumes the SAME warm instance for. Confirmed real
  bug in CalcEI: the Add Expense/Add Income widget buttons re-triggered the
  PIN lock screen every single time, even seconds after a normal unlock,
  while minimizing-and-returning via the normal flow correctly honored the
  60-second grace period — the deterministic, path-specific (not
  time-elapsed-dependent) symptom was the tell that a fresh process was
  involved, not random OS backgrounding. Fix: persist the "last
  unlocked/backgrounded at" timestamp to disk (written only while actually
  unlocked, so it can't be used to skip a lock that should hold), and check
  it against the same grace window on *any* fresh lock-context mount, not
  only the live-process `AppState` listener — makes the grace period
  resilient to whichever external path cold-starts the process, without
  needing to pin down exactly why that path differs from a normal resume.
- **A plain `Pressable`/`PressDim`/`PressScale` nested inside a
  `GestureDetector`-wrapped view can have its touch intercepted by the
  OUTER gesture**, even though it looks like an independent, self-contained
  button. Confirmed real bug in CalcEI: per-row up/down "arrange" buttons
  rendered inside the same gesture-detected row as a `Gesture.Tap()` used
  for tap-to-select — tapping either arrow ALSO fired the row's own tap
  handler underneath it, silently toggling that row's selection checkbox
  every time an arrow was pressed. Fix: render any such independent
  touchable as a SIBLING of the `GestureDetector`, not a descendant — e.g.
  split the row into an outer plain container holding [the
  `GestureDetector`-wrapped tappable content] + [the independent button(s)]
  side by side, rather than nesting the button inside the gesture's own
  child tree. If the whole row needs one shared layout-transition animation
  (e.g. `Reanimated`'s `layout` prop for a reorder reflow), put it on the
  OUTER container so everything moves together, not on the inner
  gesture-wrapped piece alone.
- **A border (divider line) baked directly into the same style prop a
  scale-transform press animation (e.g. a `PressScale`-style component)
  applies to will visibly distort/shift on press**, since the whole
  element — border included — scales down together, making the line look
  like it stretches or detaches from flush-adjacent content. Confirmed
  real bug in CalcEI: two Settings rows (`Log Out`, `Set a 6-digit PIN`)
  each had `borderTopWidth`/`[dataRow, rowDivider]` directly on the
  `PressScale`'s own `style` prop; the border visibly moved on every press.
  Fix: move the border onto a static, non-animated parent `View` that wraps
  the `PressScale`, and keep only layout/padding on the scaled element
  itself — never a border, on any press-scaled component, anywhere.
- **A one-shot "suppress this render's layout animation" ref, reset back to
  false by a `useEffect` keyed on a specific dependency value, can get
  stuck permanently true if a concurrent state change leaves that
  dependency at the SAME value it already had** (React's effect-dependency
  comparison is by value, so no change in value means the effect simply
  doesn't re-fire). Confirmed real bug in CalcEI: a ref suppressing a
  FlatList row's `LinearTransition` reflow during a category-chip switch
  was reset by `useEffect(() => {...}, [activeCategory])` — but a sibling
  type-filter switch handler ALSO reset category to `'All'` as a side
  effect, and when category was already `'All'` beforehand, the dependency
  never actually changed value, so the ref stayed stuck `true` and silently
  killed the row-reorder animation for the rest of the session. Fix: for
  this specific "reset a one-shot flag after whichever render it was
  suppressing just committed" pattern, use a dependency-free
  `useEffect(() => { ref.current = false; })` (no array) instead — it runs
  after every render, which is correct and cheap for a single ref write,
  and sidesteps the whole "did the value I'm watching actually change"
  question entirely.
- **(Superseded — history only. The fix in this entry later caused overlapping rows and was
  removed; see the 2026-12-13 correction further down.)**
- **A FlatList row with a `layout` animation (e.g. Reanimated's
  `LinearTransition`) but no `entering`/`exiting` animation looks fine for
  reordering but inconsistent for filtering.** `layout` only tweens a view
  that survives between renders (old position → new position); it does
  nothing for a view that's newly mounted or about to unmount — those just
  pop in/out instantly. A debounced search box (or any filter) that adds
  and removes rows, not just reorders them, exposes this immediately: rows
  that stay slide smoothly while rows being added/removed snap, and the mix
  of animated-vs-instant rows in the same list update reads as janky even
  though only part of the list is actually missing an animation. Confirmed
  real bug: CalcEI's `TransactionRow.tsx` had `layout={LinearTransition
  .duration(150)}` on its outer row but no `entering`/`exiting` at all —
  user-reported as "the search box animation isn't smooth" while
  typing/deleting words. Fix: add `entering={FadeIn.duration(150)}` and
  `exiting={FadeOut.duration(150)}` to the same view, matching the
  `layout` animation's own duration so all three motions (slide in place,
  fade in, fade out) read as one consistent update instead of different
  speeds. Gate all three behind the same "skip this render's animation"
  flag a bulk-change path already uses (e.g. a category-filter switch that
  reorders/drops most of the list at once) — not just `layout` alone — or
  a bulk change will now stutter-fade dozens of rows instead of just
  popping them, trading one perf problem for another.
- **For a same-group/same-day manual reorder feature, prefer simple tap-based
  up/down (or left/right) controls over a full press-and-hold drag gesture
  with auto-scroll and a floating drag overlay**, unless the product
  genuinely needs free-form drag-anywhere reordering. Confirmed real case:
  CalcEI shipped a drag-to-reorder feature (same-day transaction ordering)
  built on `react-native-gesture-handler`'s `Gesture.Pan()` + a
  `setInterval`-driven edge auto-scroll + a Reanimated floating overlay
  decoupled from the FlatList's own position — it took multiple real-device
  debugging rounds to get auto-scroll's edge-case math right (several
  distinct "the list creeps further every time you re-drag at the same
  boundary" bugs, each needing its own fixed-anchor-not-resettable-counter
  fix), still had an unresolved, unverifiable-without-an-iOS-device bug
  (dragging only ever advanced one row per hold on iOS), and the whole
  mechanism (~440 lines across two files) was eventually deleted entirely
  and replaced with two small per-row up/down arrow buttons that reuse the
  exact same "swap with the adjacent same-day neighbor, recompute the moved
  item's own timestamp via `placeBetween`" logic the drag's release handler
  already had — in a fraction of the code, no gesture-recognizer platform
  differences to debug, and no iOS-specific bug left to even be possible.
  If a reorder need is genuinely adjacent-swap-only (not "drop anywhere in
  a long list"), budget for the simple version first and only reach for a
  real drag gesture if the product explicitly requires free positioning.

- **An app screen's manual taste critique (the `design-taste-frontend` skill's house rules,
  applied by hand on real screenshots since its tooling is DOM-based and doesn't reach native
  screens) tends to find the same handful of "generated dashboard" tells, confirmed across
  CalcEI's Home/Reports/Budgets/AI screens in one pass:**
  - **An icon inside a tinted circle repeated across every KPI** (an up/down arrow for
    Expenses/Income, duplicated identically on both the Home hero and the Reports summary cards)
    is the single most-repeated "template" signal a judge or a careful look will flag. The sign
    (good/bad direction) belongs in the value's own text colour, not a decorative glyph beside it
    — removing the icon and colouring the value directly reads as more deliberate, not less.
  - **A nav tile styled exactly like a KPI card but showing no figure** (CalcEI's Home bento row:
    Debts/Net Worth/Savings Goals cards had an icon + chevron + label and nothing else) reads as
    an empty promise once you notice the pattern. If the destination screen already computes a
    real headline number (a total owed, a net worth figure, an aggregate goal %), surface it on
    the tile instead of leaving it blank — and if one tile in the same row genuinely has no
    natural figure (a feature menu, not a financial metric), give it a real, derived count
    instead ("5 Features") rather than leaving it the only blank card in the row; derive that
    count from the same shared list the destination screen renders from (a small constants file
    both import), never a hardcoded number that can drift when a feature is added or removed.
  - **Two confirmed bugs in that same "aggregate goal %" tile, found later when a user actually
    had real multi-item data to test against:**
    1. **Don't sum raw numerators/denominators across items before dividing** (`sum(saved) /
       sum(target)`) when each item already has its own meaningful individual percentage — one
       huge, barely-started item mathematically drowns out another that's nearly finished,
       showing a misleading ~0% overall even though the item's own detail screen correctly shows
       it well along. Average each item's own ratio instead (`avg(item.saved / item.target)`),
       the same math the per-item screen already uses — a tile summarizing several independent
       progress bars should treat each one equally, not weight them by size. Confirmed in
       CalcEI: a user with one small, nearly-funded goal and one large, just-started goal saw
       Home's combined tile stuck at 0% while the Goals screen correctly showed the small one
       well along.
    2. **A derived/computed display value (a %, a count) bypasses the app's "hide amounts"
       masking by default**, because that masking normally lives inside the shared currency
       formatter (`formatCurrency`) — a percentage never passes through that formatter, so it
       silently keeps showing real data on a tile sitting right next to sibling tiles (Debts, Net
       Worth) that mask correctly. Any such value still reveals real financial progress
       indirectly and needs an explicit `amountsHidden ? MASK : realValue` check of its own; don't
       assume "it's not a formatCurrency call" means "it's not sensitive."
  - **A full-saturation, multi-stop gradient covering a large "hero" card** is colour spent on
    chrome, not data — the empirically strongest finance/wallet screens keep this to a pale tint
    or drop one of the gradient's darkest stops entirely. Confirmed fix: dropping a 3-stop
    gradient's near-black third stop (keeping only its two lightest) visibly lightened the card
    with zero changes needed to the white text sitting on it.
  - **A line/trend chart with no axis at all** (no y-ticks, no gridlines, no x-axis labels) is an
    outright, not a stylistic, rule violation — "never without a scale." Every chart needs at
    least a few round y-tick values and labels derived from the chart's own data points (first/
    last/evenly-spaced), never a magic-number assumption about how many points there are.
    Confirmed again on ByteUR's History trend chart (a hand-rolled bar chart with day labels but
    zero y-scale) — for a small glanceable widget like this (not a dense analytics chart), a
    full tick axis would be overkill; the lighter fix that still satisfies the rule's actual
    intent (give the reader something to read the bar heights against) is a single reference
    line + label at the tallest bar's height, derived from the same `maxBytes` the bars
    themselves already scale against, not a separate computed tick set.
  - **A chart's y-axis label margin sized as a fixed guess (e.g. a hardcoded 44px), rather than
    from the actual longest formatted tick label, clips wide labels off the chart's left edge.**
    A compact-currency tick like `Rp500,71K` is wider than a short plain number, so a margin
    tuned for the short case cuts the currency prefix off — what's left of the clipped glyph can
    read as a stray character (a clipped "p"'s round bowl looked like a leading "0": `0500,71K`).
    Confirmed real bug, CalcEI's Insights trend chart (`TrendLineChart.tsx`), present in both
    light and dark mode since it's a layout bug, not a theming one. Fix: compute the margin from
    `Math.max(...tickLabels.map(s => s.length)) * charWidthEstimate`, not a constant — same fix
    needed independently in any raw-SVG reimplementation of the chart (see the PDF-export note
    below), since the two don't share the constant.
  - **An HTML→PDF export that reimplements an on-screen chart in raw SVG can silently drift out
    of sync with it** — a code comment claiming "mirrors X.tsx" is a statement of intent, not a
    guarantee; verify by comparing the actual rendered output, not the comment. Confirmed real
    bug: CalcEI's `exportInsightsPdf`'s `trendSvg()` had no y-axis ticks or x-axis labels at all
    (just bare polylines + one baseline) while the on-screen `TrendLineChart.tsx` it claimed to
    mirror had both — an outright "no axis" violation (per the rule above) that only showed up
    once someone actually compared the exported PDF against the app screen side by side. When
    fixing a chart-rendering bug in an app screen, check whether the same chart also has a PDF/
    export reimplementation and verify it independently rather than assuming the comment is current.
  - **A horizontally-scrolling chip/pill row with no scroll affordance** (no fade edge, no arrow,
    `showsHorizontalScrollIndicator={false}` and nothing else) reads as content cut off in a
    screenshot and to most people, not as "scroll for more." A simple trailing
    `LinearGradient` fade (transparent → the row's own background colour) fixes it without
    needing a redesign.
  - **A grid of near-identical "unconfigured" placeholder cards burying the one with real data**
    (CalcEI's Budgets category grid: 9 "No limit" cards in alpha order, with the one card that
    had an actual spending limit sitting unremarkably in the middle) hides the screen's whole
    point. Categories/items with real configured data should always sort ahead of empty ones,
    independent of whatever sort mode (alphabetical/amount) the user has picked — treat "has
    real data" as the primary sort key, the user's chosen mode as the secondary one within each
    group.
  - **A literal typed `"- "` used as a bullet** in body text reads as unstyled/raw rather than
    designed, even though it's functionally harmless. Drop the dash; two stacked lines (or a real
    bullet character) read as composed.
- **A large numeric display with no `numberOfLines`/`adjustsFontSizeToFit` guard can wrap or
  overflow unpredictably once the real value grows past what the layout was eyeballed against.**
  Confirmed real risk in CalcEI: the Home screen's "Total Balance" (an all-time running total,
  not scoped to a month, so it can keep growing for a long-lived or business account) had no such
  guard, while every other large-figure display in the same app (the Budgets ring, the bento
  tiles) already did. Fix: `numberOfLines={1}` + `adjustsFontSizeToFit` + a `minimumFontScale`.
  **For a money value specifically, use a lower `minimumFontScale` than you would for a text
  label** (CalcEI used 0.45 here vs. the 0.6 already used elsewhere) — once a value hits the
  floor, RN truncates with "…" instead of wrapping further, and truncating a label is a cosmetic
  nit while truncating a *currency amount* is actively misleading (looks like the wrong balance,
  not like a layout bug). Push the truncation point out to a genuinely unrealistic value, not
  just a "larger than today" one.

- **A border (`borderTopWidth`/`borderBottomWidth`) baked directly into a `PressScale`'s own
  `style` prop stretches/distorts visibly while the row is held**, because `PressScale` applies a
  `scale` transform to that exact same View on press. Confirmed recurring, not a one-off: first
  found and fixed on Settings' Log Out/Set PIN rows, then the identical bug independently
  resurfaced on a different screen entirely (Notifications' Time/Day reminder rows) once they
  grew a divider of their own. Fix every time is the same: move the border onto a plain, static
  wrapping `View` around the `PressScale`, never onto the `PressScale`'s own `style`. Grep any new
  `PressScale` usage for a `border*Width` in its own style before shipping it, rather than waiting
  to notice the stretch live.
- **Adding a divider under a screen's header (the Activity/Reports/Budgets `borderBottomWidth`
  pattern) to more screens exposes how inconsistent the gap above and below it already was** —
  confirmed sweeping it across 26 CalcEI screens: some screens had ~0px below the divider (the
  first field/card touching it directly), others had a large gap, entirely by accident of
  whatever that screen's first element's own margin happened to be, never designed with a
  divider in mind. Standardize both sides explicitly (this project settled on `spacing.md` above,
  `spacing.sm` below) rather than trusting whatever gap a first element already has.
  **The harder part is avoiding double-spacing**: a screen's first content element is very often
  the SAME style reused for every later section/row/field below it (a `sectionHead`, a list-row
  style, a field `label`) for THEIR OWN inter-item spacing — editing that shared style's margin to
  fix the one under the header also shrinks the gaps between every other item using it. Fix:
  override the margin only on that one first rendered instance (`style={[styles.x, { marginTop:
  spacing.sm }]}` on just that JSX call, `style={[styles.x, i === 0 && {...}]}` inside a `.map()`,
  or a new `isFirst` prop threaded into a shared sub-component), and only edit a style's own
  definition directly once you've confirmed (by grepping its usage count in that file) that it's
  genuinely used exactly once.

- **Two `router.x()` calls issued back-to-back in the same synchronous effect (e.g.
  `router.dismissAll(); router.replace(...)`) can get batched into one combined native
  transition instead of running as two separate ones**, because expo-router queues every
  same-tick navigation intent together before processing them (confirmed in
  `RoutingQueueDrainer`). Confirmed real symptom: a logout handler that dismissed a modal stack
  then replaced the base route with Login showed a single blended frame — the modal closing, a
  flash of the screen underneath, and the new route's fade all overlapping in one screenshot,
  not two clean transitions in sequence. Fix: defer the second call to the next paint
  (`requestAnimationFrame(() => router.replace(...))`) so the first call's own batch flushes and
  settles before the second one is even enqueued. Worth checking for on any screen that chains a
  dismiss/pop with an immediate navigate in one handler, not just auth flows.

- **Check the status bar icons in light mode on a real build** (ByteUR, 2026-12-24, seen on an
  Android 16 phone). The app never rendered `<StatusBar>`, so its icons stayed white on a
  near-white background (1.1:1), in the Play Store build too. Render one in the root layout from
  the app's own theme setting (`style={scheme === 'dark' ? 'light' : 'dark'}`), not `auto`, because
  the in-app choice can differ from the phone's. Give a fixed-color crash screen its own.
- **An Expo SDK 58+ app's iOS status bar style can silently ignore `expo-status-bar`'s own
  `<StatusBar style=.../>` component and instead follow the phone's own system-wide Light/Dark
  appearance setting**, independent of whatever the app's own in-app theme is switched to.
  Root cause: `react-native-screens`' native-stack (what expo-router's `<Stack>` — and plain
  `@react-navigation/native-stack` — is built on) manages each screen's iOS status bar style
  itself, separately from RN-core's `StatusBar.setBarStyle` call that `expo-status-bar`'s
  component wraps, and defaults to `'auto'` (follow the OS appearance) whenever nothing tells it
  otherwise. Confirmed real symptom on a real device (CalcEI, 2026-11-30): system appearance set
  to Light while the app's own theme toggle was set to Dark rendered dark-content (near-black)
  status bar icons, invisible against the app's own dark background. Fix: also set
  `statusBarStyle` (one of `'auto' | 'inverted' | 'light' | 'dark'`) on the root navigator's
  `screenOptions`, matching whatever the app already passes to `<StatusBar style=...>` — one
  component controlling it alone is not enough once native-stack is in the tree. Check for this
  on any app with a user-facing theme toggle that's independent of the OS appearance, not just
  ones that happened to get a bug report.
  - **`statusBarStyle` needs an Info.plist key as well** (Mumet, 2026-12-23; read in the library
    source, not tested on an iPhone). Expo's template sets
    `UIViewControllerBasedStatusBarAppearance` to `false`. With that, react-native-screens logs an
    error whenever `statusBarStyle` is set, and React Native says its own status bar call does
    nothing in apps built with the iOS 27 SDK. Set the key to `true` in `ios.infoPlist`; it takes
    a new native build.

- **A Home Screen quick-action (app shortcut) tap that cold-starts the app on iOS can be silently
  dropped on Expo SDK 58+** — the scene lifecycle (default from SDK 58 on) delivers a cold-launch
  shortcut tap as a one-shot NotificationCenter event during scene connection, before any
  React-side listener (`useQuickActionCallback`'s `addListener`, which only subscribes inside a
  React effect) has had a chance to exist — and `expo-quick-actions`' synchronous
  `QuickActions.initial` Constant is **not** a safe fallback either, since it's only ever
  populated by the pre-scene-lifecycle `didFinishLaunchingWithOptions` path, which the scene
  lifecycle bypasses. Symptom: the very first shortcut tap after a true cold start just opens the
  app with nothing navigated; a second tap (now warm) works. Full mechanism and the fix (a
  module-scope `QuickActions.addListener` subscribed as the very first import in the root
  layout, ahead of every heavier import) in [[project_expo_sdk58_ios_quickaction_scene_race]].
  Android doesn't have this bug (one single `Activity.onCreate` launch path, no scene-style
  split) — don't assume a fix confirmed on Android covers iOS too.

- **A shadow/glow `shadowOpacity` tuned to look right in light mode can read as too intense
  ("hot"/glowing) in dark mode at the identical value**, when the colored shadow's own color
  (e.g. a brand-color FAB glow) is itself a brighter shade in dark mode than in light mode —
  the two factors (brighter base color + darker surface behind it) compound. Confirmed on
  CalcEI's bottom-tab FAB (2026-11-30): the same 0.35 resting / 0.20 pressed `shadowOpacity`
  that read fine against a light surface looked overblown in dark mode. Fix: give dark mode its
  own (smaller) resting/pressed values via the theme's `scheme`, rather than assuming one
  `shadowOpacity` number works for both themes just because the shadow's shape/radius does.

- **`Dimensions.get("window")` read at module scope (outside any component/hook) can return a
  stale or wrong value at the exact moment that module happens to evaluate on iOS** — cold
  launch, resuming from background, or an iPad Stage Manager/Split View resize can all hit this.
  A size derived from it (e.g. a hero banner's `height: capturedHeight * 0.28`) then renders
  wrong for that one render, squeezing/displacing everything laid out around it — no error, no
  crash, just a visually broken frame that can look like a totally different bug (a scroll
  position jump, a transition race) depending on what else is on screen. Confirmed real bug,
  CuanDesk's login screen (2026-11-30): a module-scope `const { height } = Dimensions.get
  ("window")` was the only such usage in the whole app (confirmed via a repo-wide grep before
  assuming it was the cause) — the hero banner rendered oversized, hiding the role/language
  toggle in one captured frame, and a differently-squeezed layout misplaced the footer copyright
  text between two buttons in another. Fix: a percentage string (`height: "28%"`) instead of a
  captured number — resolved by the layout engine against the real parent size on every layout
  pass, so it can never go stale; `useWindowDimensions()` (the reactive hook) is the right
  replacement for anything that also needs to recompute after rotation. **CuanDesk's own fix was
  reverted at the user's explicit request** (a separate, unrelated call to turn off that screen's
  scrolling entirely, "no intention to scroll there" — `scrollEnabled={false}`, scoped to iOS only
  since Android wasn't reported broken) **in favor of keeping the original stale-capture code** —
  so the underlying bug is still latent in that file, just not observed to resurface under the
  no-scroll behavior; don't treat it as closed if anything about that screen's layout changes
  again. On any other app, prefer the percentage/hook fix outright rather than reaching for a
  scroll-disable workaround.

- **Reusing a list item's previous object reference across a data refresh only pays off if the
  row's own UI is extracted into a `React.memo`'d component — a comment explaining the
  optimization is not the same as the optimization actually happening.** Confirmed real gap in
  CuanDesk's `kitchen.tsx`: `load()` already had a careful, well-commented step reusing each
  ticket's previous object reference when its content hadn't changed, specifically to avoid
  "every card tears down and rebuilds on every 5s poll" — but the ticket card's JSX was built
  inline inside the FlashList's `renderItem`, with no memoized component in between. Since
  `renderItem` re-executes for every visible item on every `data` reference change regardless of
  any single item's own identity, the reuse trick achieved nothing on its own. Fix: extract the
  card into its own `React.memo`'d component, and audit every value it receives as a prop for the
  same referential stability — a plain object literal rebuilt fresh every render (CuanDesk's own
  `STATUS_META`, depending on `t`/theme colors) defeats the memo just as surely as the row itself
  not being extracted, so wrap it in `useMemo` too; same for any callback prop (`advance` needed
  `useCallback`). **Separately, if the row displays a live-updating relative value derived from
  `Date.now()` (a "3m ago" timestamp), memoizing the row will freeze that value** at whatever it
  last showed when the row's actual data changed, since the memo now skips re-render on ticks
  where nothing else changed — give that one value its own tiny self-ticking child component
  (internal `useState`+`setInterval`, independent of the parent's props) instead of computing it
  inline in the now-memoized parent. Ported the same `React.memo` extraction, without the
  ticking-label complication, to ByteUR's `per-app.tsx` `AppRow` (a FlatList that can list every
  installed app, into the hundreds) — that one had no live-updating value to split out, just a
  missing `memo()` wrap.

- **A home-screen widget's `OPEN_URI` deep link that deliberately targets a path with no matching
  `app/` route still gets intercepted by expo-router's own linking resolution, which runs
  independently of any app-level `Linking.addEventListener('url', ...)` listener and wins the
  race.** The natural-looking design — point the widget at a deep link that isn't a real route
  (e.g. `app://quick-add?type=expense`) specifically so a bare `router.push`-based listener can
  stage the real navigation only once the Stack/navigator has actually mounted (avoiding a
  cold-launch flash through a route with nothing real underneath it yet) — assumes an unmatched
  path is simply ignored by the framework. It isn't: expo-router/React Navigation's own linking
  subscription reacts to the same native `'url'` event on its own, and for a path that matches no
  file it performs an authoritative full navigation-state reset to its built-in "Unmatched Route"
  screen, which clobbers whatever a sibling listener's own `router.push`/`replace` tried to do
  with the same event, regardless of listener registration order. Confirmed real bug: CalcEI's
  home-screen widget's Add Expense/Add Income buttons landed on expo-router's generic Unmatched
  Route page on a real device, not the Add Transaction sheet, despite a dedicated
  `app/_layout.tsx` listener existing specifically to handle that exact deep link. Fix: make the
  target path a REAL matched route (add the file under `app/`) instead of relying on it staying
  unmatched — that route's own component absorbs the reset (render something intentional and
  opaque, never transparent/blank, so a cold-launch landing there doesn't flash raw background)
  and then does the same `replace('/')`-then-deferred-`push`(real screen) dance the old listener
  used to do, now from inside an already-mounted screen instead of racing a global listener
  against the framework's own routing. Remove the now-redundant `Linking.addEventListener`
  listener once the real route exists — keeping both causes a double-navigation, not just the
  original bug.

- **A list row that renders "Label: value" as one inline sentence, instead of a label and a
  right-aligned value as two separate pieces, defeats column alignment even when the shared
  `tabular-nums` rule above is followed.** The value's own x-position still depends on its
  label's width, which varies row to row ("Mobile Data: " vs "Wi-Fi: "), so even tabular digits
  don't actually land on a shared vertical edge — the rule has to be paired with a real two-part
  layout (a flex row with `justifyContent: 'space-between'`, label left/value right), not just a
  monospace digit style. Confirmed real gap: ByteUR's App Usage list (`per-app.tsx`) rendered all
  four per-app figures (Mobile Data/Wi-Fi/Foreground/Background) as single `${label}: ${value}`
  strings — each row's numbers started at a different horizontal position depending on that
  row's own label length, making it hard to compare numbers scanning down the list. Fixed by
  splitting each into its own label+value cell so every row's values land on the same two
  vertical edges (the row's midpoint and its trailing edge).

- **Section B's keyboard-dismiss rule (item 11) is cheap to apply when writing a new screen, and
  just as easy to simply never get ported into an entire new app**, the same way the
  BackHandler/exit-confirmation and 120fps-transition-plugin gaps above were. Confirmed real gap:
  ByteUR (4th app) had zero `keyboardDismissMode`/`keyboardShouldPersistTaps` anywhere in its
  codebase — not even the shared `KeyboardAwareScrollView` pattern CalcEI and CuanDesk both
  already have — despite shipping two real text-input surfaces (Settings' data-limit fields, the
  App Usage search box) across three feature rounds. Found during a dedicated 12-point
  UX-checklist pass run against ByteUR specifically because it hadn't had one yet, not from the
  checklist being applied proactively while those screens were first built. Fixed minimally
  (`keyboardDismissMode="on-drag"` on the two affected scroll containers) rather than porting the
  full `KeyboardAwareScrollView` component, since neither of ByteUR's forms is long enough for the
  keyboard to actually cover the focused field — that heavier component solves a different
  problem (scrolling a field up from under the keyboard) that doesn't apply here.

- **Every relative or comparative figure on screen should name its own baseline in the same
  phrase** ("average over the last 7 days", not a bare number sitting near today's total with no
  stated point of comparison) — a number invites the reader to compare it against something, and
  if the screen doesn't say what, the reader either guesses wrong or ignores it. Distilled from
  the `design-taste-frontend` skill's app-screen research (a studied pattern there: "every
  relative figure names its baseline... a bare '+5' next to another time or figure reads as
  measured against that one"), applied for the first time as an actual fix on ByteUR's Home
  screen: added a plain "average over the last N days" caption under today's live totals,
  computed only from completed days (dropping today's own still-partial figure before averaging,
  and never requesting more days than the account has actually been backfilled for, so a fresh
  install doesn't get zero-padded pre-install days silently dragging the average down).
  Deliberately left uncolored (no green/red up-down framing) since personal data usage has no
  inherent "good direction" the way a B2B metric like latency or cost does — framing it as
  good/bad would be inventing a judgment the data doesn't support.

- **A fixed, short piece of descriptive copy (a settings-row subtitle, a label under a button)
  capped at `numberOfLines={1}` can fit fine in English and still silently truncate mid-word in
  Indonesian**, since this app's ID translations commonly run longer than their EN source —
  the opposite failure mode from the chip-wraps-instead-of-truncating gotcha above (that one is a
  container sized to its own text overflowing; this one is a container sized to the *shorter*
  language's text, clipping the longer one). This is distinct from truncation on genuinely
  variable-length *data* (an order's item list, a cart item's name), where single-line
  ellipsis is the correct, intended behavior — the bug is specific to fixed copy that both
  languages' real strings should always fully show. Confirmed real instance: CuanDesk's Settings
  screen had 7 business-section row subtitles (Account Management, Payment Setup, QR Code,
  Receipt Customization, Sales Digest, Printer, etc.) all at `numberOfLines={1}` — every English
  string fit on one line, but several Indonesian ones (longer phrasing, e.g. "Sembunyikan
  Tampilan Dapur, Loyalitas, atau Closeout") were cut short with "…" partway through a word, only
  visible by actually viewing the Indonesian-language screenshot, not by reading the English one
  or the source's line-count setting alone. Fixed by bumping to `numberOfLines={2}` (the row has
  no fixed height, so a taller subtitle doesn't clip or overflow anything). **How to apply**:
  when auditing any row that pairs fixed/known copy with a line-count cap, check it against the
  *longer* language's real rendered string, not just the string that happened to be eyeballed
  when the cap was first added — don't assume a working English screen means the cap is sized
  correctly for every language it ships in.

- **A confirming instance, not a new rule: an established shared component doesn't automatically
  get used everywhere it should once an app has shipped a few rounds of features.** Confirmed on
  CuanDesk's first dedicated 12-point UX-checklist pass (its first ever, same as ByteUR's):
  despite CuanDesk already having its own `KeyboardSheet` component built specifically for a
  modal dialog that needs a text input, one screen (`pos.tsx`'s cancel-order dialog, which takes
  a cancellation reason) was still a raw `<Modal>` wrapping a `<TextInput>` directly — presumably
  built before `KeyboardSheet` existed, never revisited once it did. Separately, the same pass
  re-confirmed the keyboard-dismiss gap shape from ByteUR's own round generalizes beyond "a whole
  new app missed it once": CuanDesk *does* have the `keyboardDismissMode`/`KeyboardAwareScrollView`
  convention established, but it had still never been carried onto any `FlashList`-based list
  screen with its own search/filter field (Order History, Inventory's 3 lists, the POS menu grid)
  nor onto 2 standalone scroll screens (Login, Loyalty) built before the convention solidified —
  fixed the same minimal way (`keyboardDismissMode="on-drag"` added directly, no new abstraction).
  **How to apply**: "we already have the right component/convention for this" is not the same
  claim as "every screen that needs it actually uses it" — a dedicated sweep checking every
  qualifying screen against the convention, not just the ones built most recently, is what catches
  this, and it recurs on every app large enough to have been built over several separate feature
  rounds.

- **`react-native-android-widget`'s native tap handler deliberately eats the first tap on a
  freshly-placed (or just-resized/rotated) widget — not a bug, and not fixable from the JS/TSX
  layer.** Found on CalcEI's home-screen widget (see `project_calcei_home_screen_widget` memory):
  user reported "first touch after adding the widget doesn't open the app, second touch is
  normal." Traced to the library's own `RNWidgetProvider.java#onReceive()`, which calls
  `RNWidgetSizing.correct()` on every tap — that function compares the size inferred from the
  tap's actual `getSourceBounds()` against the size last recorded from `AppWidgetManager`'s
  reported options for that widget. Those two routinely disagree for exactly one tap right after
  a widget is placed (the launcher settles real layout a beat after first draw) or after an
  orientation/density change invalidates the stored "profile." When they disagree, the library's
  own comment states the intent directly: *"Before correction, the image and hit areas may
  disagree. Consume this tap instead of executing a potentially unintended custom or native
  action."* — it re-renders to correct the stored size and returns without firing the configured
  `clickAction`, by design. Every tap after that passes the check cleanly. Confirmed this is pure
  shared-dependency behavior, not an app-specific bug: diffed `RNWidgetProvider.java` byte-for-byte
  identical between two sibling apps on the same `react-native-android-widget` version — same file,
  same behavior, regardless of how simple the widget's own click regions are (true even for a
  widget with exactly one click target covering the whole card, no ambiguous side-by-side buttons
  to protect against). **How to apply**: when a user reports this exact "works on the Nth tap, not
  the 1st" symptom for a native Android widget right after adding/resizing it, check
  `node_modules/react-native-android-widget/.../RNWidgetProvider.java`'s `onReceive()` and
  `RNWidgetSizing.correct()`/`hasOutdatedSize()` before assuming it's something in your own
  `.tsx` widget component — it's very likely this exact mechanism, self-resolving after one tap,
  and not worth chasing in your own code. A real fix would mean patching the dependency (e.g. via
  `patch-package`) to skip the tap-consuming step for widgets with a single, unambiguous click
  region — weigh that against it being a one-time, self-resolving quirk before doing so, and
  remember it would affect every other app sharing the same dependency, not just the one that
  reported it.

**2026-12-10 — new gotcha added: the native scroll indicator (Android's default `ScrollView`/
  `FlatList`/`SectionList` scrollbar thumb) is visible by default, and its low-contrast grey blends
  into a light background but stands out as a bright line against a dark one — so it reads as a
  dark-mode-only bug even though the same indicator was rendering in light mode all along, just
  unnoticed.** Confirmed real, found independently in both ByteUR and CuanDesk (user: "I see it
  when using dark mode on ByteUR and CuanDesk, but light mode there is no ruler for both app").
  Both apps already had `showsVerticalScrollIndicator={false}` on a handful of screens/components
  (CuanDesk's `FormScreen` even defaults to it) — but that was inconsistent, not a deliberate
  app-wide rule, so most of each app's other `ScrollView`/`FlatList` instances (including ones
  inside modals/bottom sheets, e.g. CuanDesk's shared `KeyboardSheet.tsx`) still rendered the
  default indicator. **How to apply**: when auditing or building a new app's dark mode, grep the
  whole codebase for every `ScrollView`/`FlatList`/`SectionList` tag (not just the screens already
  known to be touched) and set `showsVerticalScrollIndicator={false}` (and the horizontal
  equivalent on any `horizontal` list) on all of them by default, the same way a shared wrapper
  component's own default should be `false` unless a screen has an explicit reason to show it —
  don't treat "I added the prop to the screens I found" as app-wide without that grep-everything
  verification pass, since a missed shared component (a popup/sheet used by several screens) is
  an easy single point where several screens silently keep the bug at once.

**2026-12-13 — new gotcha added: on Android, React Native stacks sibling Views by `elevation`,
  not by `zIndex` or render order.** A view with no `elevation` set (even with a high `zIndex`)
  can be drawn underneath a sibling that has `elevation` (e.g. for its own drop shadow),
  regardless of which one comes later in JSX — iOS has no such override, `zIndex`/render order
  behave as expected there, which makes this an Android-only trap that's easy to miss without
  testing both platforms. Surfaced while building a CuanDesk login-screen redesign (see
  [[project_cuandesk_login_screen_redesign_2026_12_13]]): a floating logo badge (`zIndex: 2`, no
  `elevation`) sat next to a card wrapper carrying `elevation: 12` for its own shadow — without
  giving the badge's own wrapper a higher `elevation` (13) too, Android would draw the card on
  top of the badge, hiding it. **Caught by code review, not an on-device repro** — the badge
  design was replaced by a different approach in the same session before this specific instance
  was ever actually confirmed on an Android device, so treat the general Android behavior as
  solid (it's a well-documented platform limitation, not unique to this one guess) but don't cite
  this specific case as a device-confirmed fix the way most entries in this section are. **How to
  apply**: whenever a view needs to visually float above a sibling that itself has `elevation`
  (a shadowed card, bar, or sheet), give the floating view its own `elevation` higher than that
  sibling's, in addition to `zIndex` — check this on any screen mixing absolutely-positioned
  decorative elements with elevation-shadowed surfaces, and confirm the actual stacking on a real
  Android device/emulator, not just iOS.

**2026-12-13 — new gotcha added: a row/entering-exiting animation requested for one specific
  trigger (a search box's debounced filter) must be gated to only that trigger if the same row
  component also re-renders for other list-changing actions (tab switch, filter chips, sort
  toggle, reorder mode, server-side filter changes) — adding it unconditionally to the row makes
  it fire on all of them, not just the one asked for.** Porting CalcEI's search-fade fix
  (Reanimated `entering`/`exiting`/`layout` on a `FlatList`/`FlashList` row, added so rows a
  debounced search filter adds/removes fade instead of popping) to CuanDesk's Inventory, POS menu,
  and Order History screens was done unconditionally the first time — those same row components
  are shared by a Stock/Toppings/Options tab switch, type-filter chips, the sort-direction toggle,
  and reorder mode, all of which also re-render the row and so also triggered the animation. On
  FlashList specifically this produced a real visible bug (screenshotted by the user): switching
  tabs left a blank gap between rows, since FlashList's auto-sizing measurement doesn't settle
  cleanly mid-animation during a full-list swap. **Fix**: a `suppressRowAnimRef` (plain
  `useRef(false)`) set `true` synchronously inside every *other* trigger's handler (tab switch,
  filter chip press, sort-button `onChange`, reorder-mode toggle, any server-refetch filter), read
  by the row's `entering`/`exiting`/`layout` props (`suppressRowAnimRef.current ? undefined : ...`)
  so that specific render skips the animation, then reset to `false` in a dependency-free
  `useEffect(() => { ref.current = false; })` that runs after every render — same mechanism
  CalcEI's own `transactions.tsx` already uses (`suppressRowLayoutRef`) for its own type-filter/
  category-chip switch, which was the direct precedent for this fix and still wasn't applied
  proactively on the port. **How to apply**: before adding an animation/behavior scoped to one
  named UI trigger, check whether the component carrying it is shared by other state changes; if
  so, gate it with a suppress-ref keyed to the requested trigger specifically (or ask first
  whether the scope should extend further) rather than assuming "same component as the fix I was
  told to port" means it's safe to apply unconditionally. **Outcome, same day: even after the
  gating fix above, the user judged `entering`/`exiting`/`layout` on a FlashList row itself still
  risky and asked to fully revert all 3 CuanDesk files — reverted via `git checkout` (all
  uncommitted).** CuanDesk's search boxes have no row animation as of this note; CalcEI's own
  version (a plain `FlatList`, not `FlashList`) is untouched and still live. The suppress-ref
  gating technique itself remains valid for the next time this is attempted — just confirm
  FlashList compatibility (or ask first) before re-offering it. See also
  [[feedback_scope_shared_component_animations_to_trigger]].

**2026-12-13, later same day — correction: the gating technique itself is not safe, on either
  list type, and the fix is to remove the row animation entirely, not to gate it.** The entry
  above assumed the suppress-ref gating pattern (`suppressRowLayoutRef`/`suppressRowAnimRef`) was
  sound and only FlashList's own layout-gap behavior was the problem. It isn't: re-applying the
  identical gating technique to CalcEI's own `transactions.tsx` — a plain `FlatList`, not
  `FlashList` — still produced a real on-device bug, confirmed by a user screenshot: overlapping/
  ghosted rows (old and new row text superimposed), plus noticeable stutter once the list had
  ~120 items. **Root cause**: the suppress ref/state resets right after the *triggering* render
  commits, but `FlatList`/`VirtualizedList` fills in newly-revealed rows across *further*, later
  renders of its own (`maxToRenderPerBatch`/`updateCellsBatchingPeriod`, ~10 rows every ~50ms by
  default) — rows mounted in those later internal batches read the suppress flag after it's
  already been reset back to "animated," so only some rows skip the fade and others don't. This
  also explains why a plain chip-switch (already gated, supposedly fully suppressed) could still
  flicker intermittently: more rows revealed by a given switch means more batches, means a bigger
  window for this gap to bite. **Fix that actually held up: delete `entering`/`exiting`/`layout`
  from the row component entirely** — not gated, not conditional, just gone — confirmed shipped
  this way in CalcEI (`TransactionRow.tsx`) and ByteUR (`per-app.tsx`'s `AppRow`); CuanDesk
  already had none from the earlier revert. Every filter/search/sort change now swaps the list
  instantly in all three apps. **Standing rule, not just "ask first" anymore: do not add
  `entering`/`exiting`/`layout` row animation to a `FlatList`/`FlashList` row for filter/search/
  sort-driven changes in any app** — this has now failed independently on FlashList (layout gaps)
  and on plain FlatList (ghosting), and the gating fix meant to make it safe has its own
  structural timing gap against the list's internal batching, so gating is not a valid workaround
  either. A future want for smooth list reflow needs a different mechanism (e.g. animating only
  the rows actually visible on-screen directly, or a list library with first-class move-animation
  support), not this prop pattern.

- **A screen that vertically centers its own content (`justifyContent: 'center'`) must reserve
  space for a floating/absolutely-positioned tab bar, or the content visibly sits low.** Confirmed
  real bug, Mumet's Home/Edit screen (2026-12-14): the app's custom `FloatingTabBar` is
  `position: 'absolute', bottom: 0`, so it isn't part of normal layout flow — a sibling screen's
  own `SafeAreaView > View(flex:1, justifyContent:'center')` centers against the FULL screen
  height, including the space hidden behind the floating bar, which pulls the visual center down.
  Measured via pixel bounding-box analysis on a real screenshot: content's true center sat ~186px
  below the actually-visible area's center. Fix: add a `paddingBottom` to the centered container
  equal to the floating bar's own real height plus its own bottom inset padding (don't guess the
  bar height — derive it from the bar component's own style math, e.g. icon size + label
  lineHeight + the bar's vertical paddings + border widths, and keep it as a named, commented
  constant, not a magic number). Any screen using this same minimal-content/centered-CTA pattern
  under a floating tab bar needs this check — a top-anchored/scrolling screen (most screens) is
  unaffected since it has no centering to skew.

- **A per-type/semantic UI color (e.g. a media-kind badge, a status chip) must stay a fixed hue,
  not the user's selectable theme accent — confirm which one a given color actually is before
  wiring it.** Confirmed real bug, Mumet's Recent Edits screen (2026-12-14): audio/video entries'
  icon badges were wired to the live `accent` (the user's own Theme Color pick in Settings), so
  picking e.g. Green turned the audio badge green too — even though the app's own `AccentColors`
  constant already documented that the orange/rose values were specifically "reserved" for this
  exact purpose (video/audio badge hues), not meant to double as the live theme accent. The
  distinction that matters: a UI *chrome* element (buttons, active-tab tint, selection indicators)
  SHOULD follow the user's theme choice; a semantic *identity* marker (what kind of thing this
  is) should not. The in-app logo's tile is not such a marker: since 2026-12-25 it follows the
  picked color, see "Dark-mode accent brightening" in `ui-foundation-checklist.md`. When adding any color-coded badge/marker to
  an app that also has a selectable accent system, decide explicitly which category it is before
  wiring the color, and if it's semantic, source it from the same fixed palette the selectable
  accent itself is drawn from (so the hue stays in-family) rather than the live `accent` value.

- **An active/focused tab icon reading as "just a color change" (rather than the OS-standard
  outline→filled weight swap) is a real, fixable gap, not a nitpick — but needs a background-
  aware technique if the icon has any internal negative space (a hole, a clock hand).** Confirmed
  on Mumet (2026-12-14): a sibling app's tab bar (Ionicons, `home`/`home-outline` etc.) swaps to a
  visibly bolder, solid-filled glyph on focus; a custom hand-drawn SVG icon set (`fill="none"`,
  stroke-only, no filled counterpart) can only ever recolor the same thin outline, which reads as
  measurably weaker even with an identical pill-tint press effect underneath (checked first,
  confirmed already matching — don't assume the press/tint effect is the gap just because it's
  the more obvious thing to check; pixel-sample both apps' actual press colors before concluding
  anything). Fix: hand-draw a filled counterpart for each custom icon, swapped in on `focused`.
  For a solid glyph with no interior gaps (e.g. a pencil), this is a straightforward filled
  path/shape — reuse the app's own existing brand-mark geometry if it already contains a solid
  version of the same icon (e.g. a logo's own pencil sub-shape), rather than inventing a new one.
  For a glyph that needs a visible hole or line through a solid fill (a clock face's hands, a
  gear's center hole), true SVG masking is unnecessary overhead — simpler and just as correct to
  paint the hole/line shape on top in the tab bar's own live base-surface color (e.g.
  `colors.backgroundSelected`), threaded through as an extra prop, never a hardcoded white (which
  breaks dark mode).

- **Android's own emulator cannot run an `arm64-v8a` system image on an x86_64 development host at
  all — this is a hard platform limitation, not a config mistake, and trying it wastes real
  build/wait time before failing.** Confirmed via the emulator's own fatal boot log (`Avd's CPU
  Architecture 'arm64' is not supported by the QEMU2 emulator on x86_64 host`). Arm64 guest
  emulation only works on an arm64 HOST (e.g. Apple Silicon); on an x86_64 Linux/Windows dev
  machine, an AVD created for an arm64 image will never actually boot. This matters specifically
  for any native module whose real behavior differs by CPU architecture (confirmed case: an
  FFmpeg-backed video/audio library behaved differently — and only revealed its real bug — on
  genuine arm64 hardware vs. the dev machine's own x86_64 emulator build, which had produced a
  working-looking but architecturally-unrepresentative APK). On an x86_64 dev host, verifying
  anything architecture-sensitive needs a real ARM Android phone over USB (`adb -s <serial>`,
  `npx expo run:android --device <serial>`), not an emulator — don't suggest building an ARM64
  AVD on this kind of host again; go straight to proposing real-device testing instead.

- **A selected item in a swatch/color grid (theme pickers, gradient pickers, color
  pickers) needs a visible selection indicator — a checkmark overlay, not just a
  border or scale change, since those read weakly on a small colored tile.** When
  the indicator sits on a varying background (a different gradient/color per
  swatch), default to **one indicator color per color scheme** (e.g. white check +
  dark ring in light mode, near-black check + light ring in dark mode, same on
  every swatch) rather than computing per-item contrast. Confirmed on ByteUR
  (2026-12-16): the first version computed a WCAG contrast ratio per gradient
  (sampling the gradient's middle band, picking white vs. dark per swatch) to
  guarantee 3:1 — real code, real tests, and it worked, but it was real
  complexity (a `contrastRatio`/`checkColorOnGradient` utility plus its own test
  file) for a problem the simple scheme-based version solved just as well once
  actually looked at on-device. Reverted to the single-color-per-scheme version in
  a follow-up commit, deleting the contrast utility and its tests since nothing
  else used them. **Fix:** start with the simple scheme-based indicator color;
  only reach for per-item contrast math if the simple version visibly fails on a
  specific swatch (check on-device, don't assume it needs the complex version
  before measuring). **The deciding factor is the swatch background, not the
  app (user-confirmed, 2026-12-17):**
  - **Gradient swatch** (ByteUR's theme gradients) → flat/scheme-based check,
    no tonal ring. A gradient varies continuously across the tile, so a
    per-item tonal color has nothing single to key off; one fixed check color
    per light/dark scheme reads cleanly against any gradient.
  - **Flat/solid-color swatch** (Mumet's named accent colors; planned for
    Amankeun) → scheme-based check (still white/near-black, same rule as
    ByteUR) **plus a tonal ring** keyed to that swatch's own color darkened
    ~35%. A solid swatch has one clear color to tie the ring to, so a tonal
    ring reads as intentional/branded there rather than arbitrary.
  Mumet's branch took 5 commits to settle on this (first went fully tonal on
  both check+ring via a `swatchSelectionTones` helper, then walked the check
  back to scheme-based over 4 more commits) — don't re-derive it per app, just
  check which kind of swatch the picker uses and apply the matching rule.

- **Reordering by timestamp must handle ties, not silently do nothing.** CalcEI's
  Activity arrows gave the moved row a time between its new neighbors; entries
  saved with no time of day (batch add, receipt scan, CSV) all share midnight,
  so sometimes no free millisecond existed and the tap was ignored — reported as
  "sometimes the top one can't move down" (fixed 2026-12-23, `reorderDay` in
  `src/utils/txOrder.ts`). When there's no gap, space the bunched entries out
  and save them in one write. An arrow that looks enabled must always work.

- **Animating a swap in a FlatList without animating filters.** A standing
  `layout`/`entering`/`exiting` on every row ghosts and stutters on
  filter/search changes (see the correction above). For a deliberate one-row
  move, turn `LinearTransition` on for only the two rows involved, make the data
  change one frame later (Reanimated registers `layout` after the render that
  adds it), then turn it off. For controls that appear on a mode switch, use
  `entering` on the on-screen rows only, not every mounted row. Written
  2026-12-23 for CalcEI; not yet confirmed on a device.

- **A media trim player has a few traps beyond play/pause.** Built for Mumet
  (2026-12-16 to 12-20, `src/components/TrimPlayer.tsx`, `expo-video` +
  `expo-audio`; not yet confirmed on a device when written):
  - A fixed default End ("00:15") is wrong for a 5-second clip. Fit it to the
    real duration once the file loads, but only if the user hasn't changed it
    or it runs past the clip.
  - While dragging, throttle seeks (~33ms), turn on `expo-video`'s
    `scrubbingModeOptions`, and turn it off again on release — it holds
    playback. Always do one exact seek on release.
  - Track "is dragging" in a ref, not state: the first move can arrive before
    the render that follows `onSlidingStart`.
  - Pause on screen blur, inside a try/catch, since the player may already be
    released on unmount.
  - Use one fixed time shape everywhere on the screen (`hh:mm:ss`, tabular
    digits).
  - `expo-audio` needs `expo-asset` as a peer dependency, and adding any of
    these native modules means a new dev build, not just a JS reload.

- **Saving, sharing and re-opening a file the app made has several traps.** From
  Mumet's export popup and "edit again" (2026-12-23, `ExportModal.tsx`,
  `saveToFolder.ts`, `copyForEditing` in `exportFile.ts`; Expo SDK 58). Found by
  reading the installed library source and covered by Jest with mocks; not yet
  confirmed on a device when written:
  - **Folder download needs no new package or permission**:
    `Directory.pickDirectoryAsync()` then `file.copy(folder)`. The copy is
    native, so a large video never passes through JS.
  - **The copy always keeps the source's own filename**, and an Android folder
    (`content://` tree) can't be written to by path. To save under another name,
    make a renamed temporary copy in cache, copy that, then delete it.
  - **A taken name is reported differently per platform.** Android's copy throws
    "Destination already exists"; iOS's copy error is localized, so check
    `new File(folder, name).exists` first there. Number the name, don't overwrite.
  - **Cancel arrives as a thrown error.** Match its message ("cancelled"); the
    Android error code comes from a class name that R8 renames in release builds,
    so a code check can pass in dev and fail in production.
  - **Keep the popup mounted under the picker/share sheet** and show busy, saved
    and failed states in it, rather than closing it first.
  - **`useLocalSearchParams` decodes values**, so a `file://` URI holding `%20`,
    `%25` or `%23` reaches the next screen changed. Document-picker URIs hide this
    because their cache names are plain. Copy the file to `<timestamp>.<ext>` and
    pass the display name separately.
  - **Strip the app's own suffix before adding it again**, or a second edit gives
    `name_Edited_Edited`.
  - **A saved history entry can outlive its file.** Check it exists before edit,
    share or download, and say so if it's gone. On iOS the app's container path
    can change after an update, so store a relative path, or swap in the current
    container when reading (Mumet's `getHistory`, which also repairs old entries).
  - **An image's thumbnail may be the output file itself.** Mumet's "remove from
    list" deleted the thumbnail, and so the image it promised to keep. Delete a
    thumbnail only when its path differs from the output's (fixed 2026-12-23).

- **iOS swipe-back guards: use `usePreventRemove`, not `beforeRemove`, on
  expo-router 58+.** Neither the X button nor Android's back handler sees the
  iOS edge swipe, so a dirty form needs its own guard. Expo Router 58's
  bundled navigation no longer emits `beforeRemove` (router 57 still does), so
  an old listener registers without error and never runs. CuanDesk's
  `FormScreen.tsx` and `qr-code.tsx` were left that way by the SDK upgrade,
  and a type cast on `navigation` hid the TypeScript error. Found by reading
  the installed library and fixed 2026-12-23; not device-tested.
  - Replacement: `usePreventRemove(dirty, ({ repeat }) => ...)` from
    `expo-router`; call `repeat()` when the user confirms Discard.
  - It blocks every removal, `router.back()` included. After a successful
    save, or a Discard from the X button, call the hook's returned
    `disablePrevention()` before navigating, or the prompt shows again.
  - Rather than editing every save handler, use one shared hook (CuanDesk
    `src/hooks/use-swipe-back-guard.ts`): the native swipe arrives as a `POP`
    action, so prompt only for that and `repeat()` anything else (a
    `<Redirect>`). Have the app's `useRouter` wrapper switch the focused
    screen's guard off before `back()`/`replace()`; repeating a blocked
    `back()` late can close the wrong screen when a push follows it. Checked
    in tests against the real router, not on an iPhone.
  - After any navigation upgrade, grep for event names passed to
    `addListener` and check the installed library still emits them.
  - Keep a test that runs the guard against the real router
    (`expo-router/testing-library`, which needs `@testing-library/react-native`
    as a dev dependency), not a mock, so an upgrade that breaks it fails CI.
    Example: CuanDesk `src/hooks/__tests__/use-swipe-back-guard.test.tsx`.
    Break the guard once on purpose to prove the test fails.
  - An app that never calls `back()` and `push()` in the same tick can use the short version
    without a `useRouter` wrapper: ask on `POP`, `repeat()` everything else. Example: Mumet
    `src/hooks/use-swipe-back-guard.ts`.
  - `expo-router/testing-library` replaces `react-native-reanimated` with an empty object when its
    mock can't load, so `createAnimatedComponent is not a function`. Mock reanimated in the test
    and import the components before the testing library. Example: Mumet
    `src/components/__tests__/EditScreenShell.test.tsx`.

- **Saving an edited image: keep its format, and know that PNG ignores quality** (Mumet,
  2026-12-23). Defaulting to JPG drops the transparency of a PNG or WebP. `expo-image-manipulator`'s
  `compress` value doesn't shrink a PNG, so a "Compress" option on one does nothing; save it as
  WebP, which keeps transparency, and tell the user on that screen.

- **Don't offer Discard while a payment or save is still sending.** The server
  may still record it, so "discarded" is untrue and the user may submit it
  twice. Block every exit while the request runs (X button, Android back, iOS
  swipe), not only the Cancel button, and make sure the request has a timeout
  so nobody gets stuck. CuanDesk's Checkout blocked only Cancel Order until
  2026-12-23.

- **Testing an expo-router screen with Jest.** From ByteUR's
  `src/__tests__/settings-limit-prompt.test.tsx`, 2026-12-23:
  - Keep test files outside the routes folder (`app/` or `src/app/`):
    expo-router treats the files in there as routes.
  - Mock the CSS import (`jest.mock('@/global.css', () => ({}))`) if the
    theme file imports one, or Jest fails trying to parse it.
  - The first render loads all of React Native and can pass Jest's 5-second
    limit on a cold cache, so set `jest.setTimeout(30_000)` in that file.
  - Remove the behaviour once on purpose and check that the test fails.

- **A screen with a period filter must never show one period's numbers under
  another period's label.** Store the loaded data together with the period it
  belongs to, ignore replies that arrive after a newer pick, and show a retry
  when the new period fails instead of leaving the old numbers up. Example:
  CuanDesk `app/attendance.tsx` (2026-12-23).
  - Check the server's row limit (`to_list(500)`, `limit=`) before adding up
    totals in the app. If a reply can be cut off, say so on screen; hours or
    money that are silently too low are worse than an error.
  - When formatting hours and minutes, round the total first. Rounding only
    the remainder turns 119.7 minutes into "1h 60m".

- **Saving daily totals: a day saved while it is still running must be read
  again after it ends.** ByteUR saved today's total on every open and then
  resumed from the day after the last saved one, so each day kept the total
  from its last visit and history read too low for weeks (found and fixed
  2026-12-23).
  - Resume from the last saved day itself, not the day after.
  - Don't let a lower total replace a higher one: a failed native query can
    look like zero.
  - After a long absence, count back from today, not forward from the last
    saved day, or a cap on days leaves the newest ones missing.
- **A tab mounted at launch (`lazy: false`) reads its data once, before
  anything new is saved.** Pass a counter that goes up after every save into
  each hook that reads that data. A row count won't do, because it stays the
  same when only today's row changes (ByteUR's month total, 2026-12-23).
- **Exporting to a fixed file name fails the second time.** Expo's
  `File.create()` and `File.move()` throw if the file exists. In the app's own
  cache, pass `{ overwrite: true }`. This doesn't apply to a folder the user
  picked, where the existing file must be kept.
- **Accept a decimal comma in number fields.** Indonesian users type "5,5",
  and `Number('5,5')` is `NaN`. ByteUR silently put the old value back.
  Replace the comma before parsing, and decide how thousand separators are
  handled if the field takes large amounts.

## How to use this

Run sections A-C during the build of any new screen, the same way the
8-point checklist's as-you-go items run during a milestone (see
`milestone-template.md`). Section D is a one-time per-app setup item —
revisit it only when starting a new app or when a platform gap (like missing
iOS ProMotion support) gets picked up.
