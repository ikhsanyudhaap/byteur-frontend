# ui-foundation-checklist.md

Run once, early, when starting a **new** app's visual foundation (theme
tokens, font, navigation shell) — before building individual screens. This
is the starter recipe `mobile-ui-checklist.md` assumes already exists;
that file covers per-screen interaction completeness, this one covers the
app-wide groundwork underneath it. First validated building ByteUR
(2026-11-16/17), reusing patterns already proven in CalcEI/CuanDesk.

## Quick reference

Read this section in full before building anything this file might cover —
it's ~100 one-line rules, no backstory, meant to actually get read start to
finish instead of skimmed past. Each line maps to a `##` section below;
jump there for the why, the exact numbers, or a confirmed-bug writeup
before applying anything non-obvious or disputed. Added 2026-12-14 because
the file's own narrative detail (the thing that makes each rule rereadable
and judgable on edge cases) had grown large enough to work against actually
being consulted — see `feedback_memory_is_not_prevention_verify_on_device.md`
in memory. **This index is not a substitute for the sections below, and
neither is a substitute for actually rendering the result and looking at
it** — a checklist (however readable) only prevents repeating an *already-
documented* mistake; it can't catch something nobody has looked at yet.

**Font** — [§](#font)
- Pick a font deliberately (Inter is house default); never ship the OS default by accident.
- Set `fontFamily` per weight explicitly — numeric `fontWeight` alone doesn't select the right static file on Android, and with no `fontFamily` at all it falls back to the OS font silently.
- Keep the splash screen up until fonts load, or there's a one-frame flash of system-font text.
- Heading `lineHeight` needs ≥1.15–1.37x headroom or descenders clip, worse at heavier weights.

**Light/dark surface hierarchy** — [§](#lightdark-surface-hierarchy)
- Base background is dim-tinted (light) / near-black (dark); cards and the tab bar sit on an "elevated" surface that's *lighter* than the base in both modes — never pure-white/pure-black base with plain gray cards on top.
- Borders look faint on purpose; don't over-correct.
- Default theme preference is `'light'`, not `'system'`.

**Section/settings cards: icon + left-accent-stripe** — [§](#sectionsettings-cards-icon--left-accent-stripe)
- Two-layer card: outer shadow wrapper (no `overflow:hidden`) + inner row (`overflow:hidden`, rounded) carrying a left accent stripe.
- Check `CardShadow` actually has an iOS half — easy for it to be Android-only `elevation`, silently invisible on iOS.
- Any view with `elevation` needs an explicit `backgroundColor` too, or Android paints an opaque gray fallback instead of "no card."
- Shadow bug on some screens only, not others? Check if those screens use a custom/legacy-XML push transition before guessing at a Pressable/View restructuring — prefer `boxShadow` over `elevation`, it isn't vulnerable to that staleness.
- Icon + title row, ~16px icon, small gap — ByteUR's `SectionCard` is the reference.
- Accent color: dynamic only if the app's accent genuinely varies; otherwise just use the fixed `colors.accent`.
- A section with no natural icon/title (e.g. an About card) correctly gets neither — don't force one.
- "This is the standard" direction is ambiguous — confirm which app a pattern propagates FROM before editing either one.
- "Icon on every setting" means every setting, not every screen: a flat list gets one icon per section; a grouped/collapsible screen gets one icon per group, not per row inside it.

**Dark-mode accent & badge-icon tokens** — [§](#dark-mode-accent--badge-icon-tokens)
- A badge background + its foreground icon/text need their own dedicated token pair — never background-token + "whatever the main accent is."
- Keep one FIXED brand constant for large/bold surfaces (hero panels, brand marks); let only small accents brighten for dark-mode contrast. In an app with a theme color picker, the in-app logo's background follows the picked color instead and the logo stays white (user's decision, 2026-12-25): use the picked color's light-mode shade in dark mode too, and compute white-on-tile contrast for every preset (3:1 or more).
- Grep for hardcoded pre-dark-mode pastel tints (`"#F.....") and convert them to theme-reactive.
- QR/barcode module colors must stay pinned to literal black/white, never theme-reactive, if their background is also fixed.
- A "light accent" button needs its own dimmed dark-mode variant, not the same white reused from light mode.
- Don't mutate a shared token to fix one context if another context depends on its current behavior — branch per-element instead.
- Budget many review rounds for a real dark-mode pass; ask when a bug report is genuinely ambiguous rather than guessing and iterating blind.

**Bottom tab bar** — [§](#bottom-tab-bar)
- In the real app the open tab's icon is **filled**, the others are outlines. Only a mockup uses a thicker line instead (missed once, 2026-12-24).
- The divider belongs to a backdrop layer **behind** the bar (`position: absolute`, inset 0), never a `borderTopWidth` on the bar's own wrapper: that puts two lines against each other (missed once, 2026-12-24).
- One bar size for every app (user, 2026-12-24): 69 high, 16 from the screen's sides, radius 24, `elevation: 10`, titles 11px with line height 13. Active highlight: 50 high, inset 8 at the sides, radius 16, no outline or shadow of its own.
- Middle FAB (+) in the bar = icons only, no titles (26px icons, fixed 50 tab height, title kept as `accessibilityLabel`).
- Two house styles exist on the same floating frame (CalcEI: icons only, 26px, soft pill; CuanDesk: icon + title, soft tinted pill) — pick one deliberately.
- Exact bottom-gap formula: `Math.max(insets.bottom * (iOS ? 0.5 : 1), 8)` — don't re-derive it from a screenshot.
- The top divider is flush by construction (shared parent, no `paddingTop`), never a separately-tuned gap value.
- A `.dc.html` mockup has its OWN simpler house style for this bar — copy the most recently-built sibling app's mockup file, not the live RN source.
- `lazy:false` needs `detachInactiveScreens={false}` alongside it, or the first tab switch after a cold start can show a garbled frame.
- "Bar height doesn't match app X" — diff EVERY style property (including non-structural ones like `lineHeight`), not just the obvious padding/gap numbers.
- "Use the same icon as app X" can mean swap-the-glyph OR match-the-ink-coverage of the existing glyph — work out which before changing anything.

**Picker/filter/sort popups** — [§](#pickerfiltersort-popups)
- Always a centered popup `Modal`, never an inline expand/collapse panel pushed into the page's own flow.
- Dimmed backdrop `Pressable`, deliberately NO haptic on the backdrop tap itself; `stopPropagation` on the card.
- Active option: solid accent fill (not a translucent self-tint) + white text + a haptic fired per selection.
- A single-field edit is the one allowed `KeyboardSheet`-dialog exception to the Modal-popup shape.
- Hide the trigger entirely in states where it has no visible target (e.g. no search query yet) — a visible-but-inert control reads as broken, not scoped.

**Selection mode (multi-select + bulk actions)** — [§](#selection-mode-multi-select--bulk-actions)
- Entry point: a dedicated header toggle button, never a row's own long-press.
- The select-bar: X to exit, a live count, bulk actions that disable while one is already in flight.
- A checkbox appears on the row's leading edge while active; manual-reorder arrows share the same mode.
- Discard-confirm on EVERY exit path (X button, toggle-off, hardware back) — wire through one shared function, not re-implemented per site.
- Hardware back while active is intercepted (returns `true`), not just discard-guarded.

**Primary add ("+") action placement** — [§](#primary-add--action-placement)
- A compact button in the header, top-right next to the title — not a floating FAB.
- Never duplicate the add action on both a dashboard screen and the child list screen underneath it.
- A floating FAB is only fine when there's genuinely no header/top-right slot to use instead.

**Screen template: ScrollView + sticky header from day one** — [§](#screen-template-scrollview--sticky-header-from-day-one)
- Every screen gets a real `ScrollView` from its very first version, even a near-empty placeholder.
- The screen title goes in a fixed header ABOVE the `ScrollView`, never scrolling with the content.
- Title sizes for a new app: 22 (line height 28) on main tabs, 18 on opened screens, as in Mumet. In an existing app, only fix the titles that break that app's own pattern: don't force one size across apps with different fonts (user, 2026-12-24).
- Before enlarging a title that sits between header buttons, measure its longest text in every language at 320 wide. CalcEI's Add Transaction stays at 16 for this reason.
- Don't share one "big heading" text style between a sticky header and an unrelated hero KPI value — override size locally per role instead.

**Lock/PIN-entry screen layout** — [§](#lockpin-entry-screen-layout)
- Never use two independent flex spacers above/below content — one container `justifyContent:'space-between'` with real content-group children instead.
- 2 children only when there's truly nothing below the pad/button; use 3 (top/middle/bottom) whenever there's a bottom link row, or the whole gap concentrates in one spot.
- Apply the SAME 3-child shape across an entire family of PIN-entry screens (lock screen + every setup-wizard step), even steps with an empty bottom — for rhythm consistency, not per-step optimization.
- A lone CTA button (not a PIN pad) needs grouping near the top plus a flex spacer below it — not the same equal-gap split used for a dense pad.
- An empty PIN-pad placeholder cell needs its own no-background style, not a reuse of the real (filled) key style.
- Two screens that already share the identical 3-child structural layout fix can still diverge in literal padding/inset values (e.g. one missing a `+ 24` on `paddingBottom` that the other has) — when porting this layout to a sibling screen, diff the exact numeric values too, not just the JSX shape.
- A security-sensitive PIN pad can shuffle its 10 digit positions on a secure RNG (e.g. `expo-crypto`, Fisher-Yates) to resist shoulder-surfing — reshuffle on mount and whenever the entry is cleared externally (wrong PIN, moving to the next step), but NOT when the user backspaces to empty themselves, so correcting a typo doesn't move keys under a moving finger. Blank cell and backspace positions stay fixed.
- When narrowing a settings picker's option list (e.g. removing a timer choice), map an old stored value that's no longer offered DOWN to the nearest value still offered, never up — an update should only ever tighten a security-relevant setting, never silently loosen it.
- "Never" in a duration picker: `JSON.stringify(Infinity)` is `null`, so JSON-backed storage silently reads it back as "nothing saved" — store a sentinel like `-1` and handle it explicitly in the elapsed-time check.
- Changing the DEFAULT auto-lock delay changes it for everyone who never picked one; "Immediately" also locks after a trip to the camera, gallery or share sheet — decide that on purpose.
- Wrong-PIN limit: 3 tries, then a wait that doubles. EVERY place that asks for the current PIN (lock screen, Change PIN, biometrics toggle) goes through the same counted check, not just the lock screen.
- Auto-lock and PIN waits compare clock times, so handle a clock that was moved: a negative time away counts as expired (lock), and the remaining wait is never longer than the wait that was earned (CalcEI, 2026-12-23).
- Don't record a new "left the app" time while the app is already locked: on iOS the Face ID prompt itself reports inactive -> active, which with "Immediately" can lock the app again right after a successful unlock.
- EVERY Modal in the app hides while locked, not only the confirm popup: sheets, date/time pickers, sort menus, long-press menus. Grep `<Modal` to check (CalcEI had four without it).
- Count only `background` as leaving the app, never iOS's `inactive`: Control Center, the notification shade and Face ID all report `inactive`, and would ask for the PIN each time.
- An overlay lock screen hides the app from the eye only. While locked, set `importantForAccessibility="no-hide-descendants"` (Android) and `accessibilityElementsHidden` (iOS) on the app content, or TalkBack/VoiceOver still reads the balances behind it. Check with `uiautomator dump --compressed`; the plain dump also lists hidden nodes.
- PIN pad: reserve the error line's height so the keys never move, dim the keys during a wrong-PIN wait, and give empty dots at least 3:1 contrast.
- Selection mode: batch actions (Delete, Duplicate) are disabled at 0 selected, and small row controls get a full-size touch area.
- Money: shorten amounts per language, not only per currency. Indonesian uses "rb"/"jt"; there "M" means miliar (billion), so "Rp12,5M" reads 1000x too big. Join symbol, digits and unit with non-breaking spaces, and test format, input and masking over EVERY currency offered.

**Press feedback (scale vs dim)** — [§](#press-feedback-scale-vs-dim)
- `PressScale` (Reanimated, 6% scale): content cards, primary CTA buttons, confirm/cancel pairs.
- `PressDim` (plain opacity): icon-only buttons, chips, selectors, dense/large repeated grids.
- A bare icon-only Pressable needs explicit `justifyContent:'center'`, or it pins to the top of a taller sibling row.
- A FAB's or tab bar's active-state treatment is bespoke/hand-tuned, often platform-split — verify by reading the real source, never assume symmetry.
- Past ~15–20 simultaneously-mounted cells, default to `PressDim` even for an otherwise card-shaped item (Reanimated mount cost).
- Never animate a backdrop/tap-catcher. Never opacity-dim a floating element that overlaps OTHER visible content (it goes see-through) — use a solid darken instead.
- Don't animate `elevation` on Android where a sibling must stay visually on top — Android reorders paint by elevation regardless of JSX order.
- `react-hooks/immutability` can false-positive on `SharedValue.value` with React Compiler on — a targeted disable-comment, not a blanket rule-off.
- Don't gate a busy spinner on waiting for `PressScale`'s own release animation to finish — tried twice, reverted both times; show the spinner the instant `busy` flips.
- DO pair a busy spinner with a "just succeeded" hold for any button whose success path navigates away.

**Toggle/switch component styling** — [§](#toggleswitch-component-styling)
- House spec, confirmed in CalcEI, now the standard every app's `ToggleSwitch` should match: 44×26 pill track, 1px border, 3px inset padding, 18px circular knob.
- Off state needs its OWN grey track + grey knob color (a dedicated constant, e.g. `SwitchColors.trackOff`/`knobOff`) — reusing a white/card-background color for the off track makes it nearly invisible sitting on a white card. Position the knob with plain flexbox (`alignSelf: 'flex-start'`/default), not an absolute-positioned `left` offset.
- On state: soft-accent track fill, accent-colored border, solid-accent knob, knob pinned via `alignSelf: 'flex-end'` — not a hardcoded `left` pixel offset for either knob position.
- One shared `ToggleSwitch` component serves every toggle in the app — never restyle a one-off `Switch`/`Pressable` per screen.
- A missing dedicated off-color is easy to miss in code review since it "looks like a switch" structurally — only shows up as a real bug on an actual card background, same class of gotcha as the `CardShadow`-needs-its-own-`backgroundColor` bug documented elsewhere in this file.

**Confirmation popup (themed, app-wide)** — [§](#confirmation-popup-themed-app-wide)
- One themed popup for every warning, discard, delete, notice and exit prompt — never the native `Alert.alert`, which ignores the app's theme.
- Confirm button: red only for destructive actions (discard/delete/remove/sign out), the app's accent for everything else (exit, OK, save).
- One app-wide host plus an imperative `AppAlert.alert(...)` with the same call shape as `Alert.alert`, so non-component code can ask too.
- Every RN `Modal` that can ask something while open renders its own host inside it — iOS never shows a Modal presented from underneath an open one.
- Keep the popup hidden while the app is locked (a Modal draws above the lock screen); ignore a second tap during the fade-out; hardware back = Cancel.
- Emptying a saved field that deletes its value is a removal too: ask first, and Cancel puts the old value back.

**Secret/password input (show/hide eye)** — [§](#secretpassword-input-showhide-eye)
- The icon shows the CURRENT state: open eye = text showing, slashed eye = hidden. Same rule on input boxes and read-only detail rows.
- One shared input component; each box toggles on its own, with a haptic, `hitSlop` and a show/hide accessibility label in every language.
- In a vault-type app, hide the text again on screen blur and when the app leaves the foreground.

**Haptic feedback coverage** — [§](#haptic-feedback-coverage)
- Audit technique: grep `onPress={` count vs `Haptics.` count per file to find real gaps fast.
- Before adding a haptic to a flagged spot, check this file doesn't already document it as deliberately silent (e.g. backdrop dismiss) — a near-miss already happened once.

**Gradient/accent-color contrast — verify, don't eyeball** — [§](#gradientaccent-color-contrast--verify-dont-eyeball)
- A hand-picked accent/gradient color has NO contrast guarantee — always compute the real WCAG ratio by script before shipping, never eyeball it.
- Background use: darken ~45% toward black. Foreground/text use: blend ~45% toward `colors.text`. Apply either fix at the point of use, not by mutating the stored swatch value.
- A "selected row" background built from the SAME alpha-tinted foreground color as its own text can fail even when each half individually passed — use a solid darkened fill instead.
- Even a swatch kept "unchanged to avoid regressing the look" still needs computing — it can be a pre-existing, previously-unmeasured failure.

**Gradient/color swatch grids — layout gotchas, not just contrast** — [§](#gradientcolor-swatch-grids--layout-gotchas-not-just-contrast)
- Fixed-width columns (e.g. 22%), never content-sized — labels of different lengths go ragged otherwise.
- Per-item `marginRight` (skipped on the last-in-row), never `justifyContent:'space-between'` — a partial last row shouldn't spread out to the edges.
- A `LinearGradient`'s own border ignores `borderRadius` on Android — wrap it in a separate plain ring `View` instead.
- That gradient-border bug is gradient-specific; a flat/solid swatch can take a direct border fine on both platforms.

**App icon, logo & splash assets** — [§](#app-icon-logo--splash-assets)
- A single-stroke `currentColor` SVG on a 100×100 viewBox is the one true source for every rendered asset — persist the master plus per-asset SVGs, never hand-redraw per platform.
- Use Inkscape's CLI (no `cairosvg` here); it can't read paths under `/tmp`/the scratchpad — use a real project directory.
- Composite a transparent PNG onto a dark background before judging it — image previews show it as blank white otherwise.
- Simulate the Android adaptive-icon circular mask with PIL before trusting a safe-zone percentage.
- To replicate a reference splash, measure its real pixel bounding box (numpy) — don't eyeball proportions; set `imageWidth` to the image's own real display width.
- Don't layer a JS-rendered cover on top of the native splash to "extend" it — reads as two splashes; revert to native-only.
- The Play Store listing icon is a separate, unpadded 512×512 opaque asset — the safe-zone-padded adaptive icon looks "too small" there.
- Delete the Expo scaffold's placeholder logo files (grep for zero references first) as part of the first real icon pass.
- Read the app version from `expo-constants` at runtime for any Settings/About row, never hardcode it.
- A dependency in one sibling app isn't automatically installed in another — each app has its own `package.json`; confirm, then `expo install` per app.
- An inline-SVG logomark whose content doesn't fill its declared viewBox needs the viewBox cropped to its real bounds, or it renders smaller than intended.
- A "no screenshot yet" placeholder in a marketing-mockup canvas must be a real `<img>`, not a text `<div>`, so the canvas's own upload affordance works.
- Once real screenshots are uploaded, fetch and actually view each one before writing copy — don't assume a slot's filename/label matches its real content.
- A translated headline split across fixed `<br>` lines can silently wrap one line longer in another language — compare multi-line headlines across languages before calling a batch done.
- A pictogram needs its one or two truly distinguishing features (e.g. a key's teeth, not just ring+line) — verify it doesn't read as a similar, adjacent object instead.
- A brand mark wired into the app's own UI (not just exported as the app icon) still gets the app-icon treatment (solid bg + white mark) — never blended into the ordinary icon-chip tint convention. With a theme color picker, that solid bg is the picked color.
- An in-app brand-mark tile isn't subject to adaptive-icon safe-zone cropping — fill ~60–65% of the tile, not the ~45% correct for an exported icon asset.
- Never use the brand mark as the glyph for an ordinary tappable action icon, even one that depicts the same object — use a plain universal icon; reserve the brand mark for places that exist to show the brand.

**"Like app X" complaints: check for a missing feature, not just a style diff** — [§](#like-app-x-complaints-check-for-a-missing-feature-not-just-a-style-diff)
- Open the sibling's actual implementation in full before estimating — "like app X" can mean a whole missing subsystem, not a style tweak.
- Check this file's own dated entries (and the referenced project memory) for a prior "already fixed elsewhere, just port it" case before assuming the complaint is ambiguous.

## Font

Don't ship on the OS default (Roboto on Android) by accident — pick a font
deliberately, even for a brand-new app's first screen.

- **Inter** is the house default (used by CuanDesk; CalcEI uses Sora/Geist
  instead — pick per-app, but pick on purpose). Install via
  `@expo-google-fonts/inter`, only the weights actually used (importing the
  package's main entry pulls in all 18 files, ~6MB) — 400 Regular, 600
  SemiBold, 700 Bold, 800 ExtraBold covers most UI.
- Load with `expo-font`'s `useFonts` in the root layout; keep the splash
  screen up (`return null` / don't call `SplashScreen.hideAsync()`) until
  `fontsLoaded || fontError` — otherwise there's a visible flash of
  system-font text for one frame before the real font swaps in.
- **Android gotcha, easy to miss**: Google Fonts packages ship separate
  static font files per weight (`Inter_400Regular`, `Inter_700Bold`, …),
  not one variable font. A numeric `fontWeight: 700` layered on top of a
  `fontFamily: 'Inter_400Regular'` text style does **not** select the bold
  file on Android — it silently renders as regular weight. Every text
  style/variant must set `fontFamily` to the exact weight's family name
  directly; don't mix numeric `fontWeight` with a custom font family.
- **A text style with `fontWeight` but no `fontFamily` at all doesn't fall
  back to a lighter/regular cut of the custom font — it falls all the way
  back to the OS default font** (Roboto on Android, San Francisco on iOS),
  silently, the exact "don't ship on the OS default by accident" mistake
  this section opens with. Confirmed real bug, Amankeun, 2026-12-13: 20
  text styles across 8 files set `fontWeight: '600'`/`'700'`/`'500'` with
  no matching `fontFamily`, rendering in the platform default instead of
  the app's actual chosen font since the day each was written — invisible
  to `tsc`/`expo-doctor`/`expo export`, only caught by deliberately
  grepping `fontWeight: '[0-9]+'` app-wide and checking each hit for a
  sibling `fontFamily`. Run that grep as part of any UI-foundation audit
  (new app or existing), not only when writing a brand-new style.
- If the app might ever run under Expo Go (not just a dev client) on
  Android, know that `@expo-google-fonts/*` assets can come back as 0-byte
  files from Metro's asset resolver there — CuanDesk's `use-app-fonts.ts`
  works around it with a CDN fallback keyed off
  `Constants.executionEnvironment === ExecutionEnvironment.StoreClient`.
  Skip this complexity if the app already requires a custom dev client for
  other reasons (e.g. a local native module) — Expo Go can't run it anyway,
  so the 0-byte bug can't actually bite in practice.
- **Heading `lineHeight` needs real headroom, not a tight wrap.** ByteUR's
  `fontSize: 48` sticky-header/hero type with `lineHeight: 52` (only
  ~1.08x) clipped the bottom of ExtraBold descenders on Android —
  "Pengaturan"/"Riwayat"'s "g"/"y" tails were visibly cut off. Every other
  size in the same type scale used ≥1.37x; match that ratio (≥1.15x
  minimum, more for heavier weights) instead of assuming a few px of
  leading is enough — bolder weights need more vertical room than regular.

## Light/dark surface hierarchy

The most common first-pass mistake: making the main screen background pure
white (light) / pure black (dark), then putting cards and the bottom bar on
a plain gray on top of it. That's backwards. CalcEI's theme (already
dialed in) does the opposite, and it reads as noticeably more "designed":

- **Light mode**: main background is a dim, very-slightly-tinted off-white
  (CalcEI: `#F7F5F1`). Cards and the bottom bar sit on a crisp, pure-white
  "elevated" surface (CalcEI: `#FFFFFF`) that visibly pops forward from the
  dim base.
- **Dark mode**: main background is near-black (CalcEI: `#141310`). Cards
  and the bottom bar sit on a slightly *lighter* near-black (CalcEI:
  `#1E1C18`) — same "elevated surface pops forward" direction, just near
  the dark end instead of the light end.
- Port the **structural relationship**, not necessarily CalcEI's literal
  warm-neutral hex values — pick hues matching the new app's own brand
  (ByteUR used a cool blue-gray: light base `#F3F4F7` / elevated `#FFFFFF`,
  dark base `#0B0E14` / elevated `#1B212C`). What must carry over is which
  direction is "the base" and which is "the elevated surface," in both
  modes.
- **Borders will look faint on purpose** — don't over-correct this.
  CalcEI's own border-vs-surface contrast is only ~1.2–1.5:1 (measured),
  relying on the tonal base/elevated split plus a drop shadow/elevation for
  real separation, not a hard outline. A faint border here is the house
  style, not a bug.

**Default appearance preference: `'light'`, not `'system'`.** The
`ThemeContext`'s initial `useState` (before any stored preference loads from
`AsyncStorage`) should default to light mode. Confirmed split across the
house's 5 apps, 2026-12-14: CalcEI/CuanDesk/ByteUR all defaulted to
`'light'`, but the two newest (Mumet, Amankeun) had independently drifted to
`'system'`, with nobody having actually decided this was the standard
either way — found by checking real code, not by assuming consistency. Both
corrected to `'light'` to match. Pick this explicitly in a new app's
`m0`/`m1`, don't leave the scaffold's or your own instinct's default
unexamined.

## Section/settings cards: icon + left-accent-stripe

The house standard for a Settings-style screen's grouped-section cards, as
of 2026-12-14 — ByteUR's `SectionCard`/`SectionTitle` is the reference
(the most recently polished app; see the "known gotchas" note on using it
as the default reference). Amankeun/CuanDesk/CalcEI's older plain-card/
plain-text-label convention (no icon, no accent stripe, a single flat
bordered box) predates this and should move toward this pattern **when
that screen is next touched with the user's go-ahead** — do not retrofit
sibling apps unasked just because the pattern is now named here (see
[[feedback_dont_touch_sibling_apps_unasked]]).

- **Card structure, two layers, not one:** an outer "shadow wrapper" View
  carrying the shadow/elevation (`CardShadow`, Android: `elevation: 3`)
  with **no** `overflow: hidden` — Android clips elevation's shadow if the
  view that has it also clips its own overflow. Inside that, a second View
  with `flexDirection: 'row'`, rounded corners, and `overflow: 'hidden'`
  (this one DOES clip, so the stripe below gets clean rounded corners on
  its outer edge).
- **Check whether the shared `CardShadow` constant has an iOS half at
  all — it's easy for it to be Android-only with zero shadow on iOS,**
  since `elevation` is an Android-only RN style prop and the iOS
  equivalent (`shadowColor`/`shadowOffset`/`shadowOpacity`/`shadowRadius`)
  isn't added automatically just because someone writes `Platform.select`.
  **Confirmed real gap, Amankeun, 2026-12-14**: `CardShadow` was
  `Platform.select({ android: { elevation: 3 } }) ?? {}` — on iOS this
  constant was an empty object, so every card relying on it for visual
  definition had literally no shadow at all on that platform, invisible
  on an Android dev device and only reported once someone looked at an
  iOS screenshot. Fix: add the iOS shadow properties to the same object.
  **This may well be the same shape of gap in CardShadow across the other
  apps (ByteUR/Mumet/CalcEI/CuanDesk) — check, but don't fix those
  unasked** (see [[feedback_dont_touch_sibling_apps_unasked]]); flag it to
  the user and let them decide per app, since a card that leans on a
  border or accent stripe for definition (see "two layers" above) may
  visually survive a missing shadow in a way a flatter card wouldn't.
- Inside the row View: a thin (4px) `View` filled with the section's accent
  color as the first child (the left stripe), then a `flex: 1` padded
  content View holding the title row and the section's real content.
- **Any View that spreads `...CardShadow`/sets `elevation` on Android must
  also carry an explicit `backgroundColor` in that same style object or
  array.** A transparent or unset background plus `elevation` does not
  render as "no visible card" — Android paints an opaque gray fallback
  shadow-casting surface instead, which looks like a broken flat gray box,
  not like nothing. Confirmed real bug, Amankeun, 2026-12-14: the Vault
  Home grid's "Add Category" tile had `...CardShadow` but only a
  `borderColor` override in its style array (every sibling tile had an
  explicit `backgroundColor: colors.cardBg` too) — rendered as a visibly
  broken gray rectangle. Easy to miss in review because the style array
  looks reasonable at a glance; check for the paired `backgroundColor`
  specifically whenever `CardShadow`/`elevation` is added to a new or
  conditionally-styled surface.
- **If a shadow/elevation bug shows up only on some screens and not
  others, check what's different about screen *navigation*, not just the
  card's own styles, before guessing at a Pressable/View restructuring.**
  Native Android `elevation` is a `View.setElevation()` Z-order shadow cast
  by the OS compositor — it can render stale or hard-edged (wrong corner
  shape, looks "clipped") specifically on a screen pushed via a **legacy
  XML `<translate>`/`<alpha>` `Animation`** (not a modern RenderNode-based
  transition), because that kind of transition forces the screen into a
  cached hardware layer during the animation and the elevation shadow can
  get baked into that layer stale. Confirmed real bug, Amankeun,
  2026-12-14: every screen the user reported a hard-edged/"clipped" card
  shadow on (category-list, item-detail, etc.) was pushed through a custom
  config plugin overriding `react-native-screens`' push transition with
  exactly this kind of legacy XML animation for speed; every screen that
  looked fine (Settings, the Home tab grid) was a plain tab screen never
  touched by it — a 100% correlation once actually checked, found only
  after two wrong guesses first (see
  [[feedback_check_navigation_before_shadow_restructuring]] for the full
  story and the two dead ends). **Fix: switch the shared `CardShadow`
  constant from `Platform.select({ android: { elevation }, ios: {
  shadowColor/... } })` to the single cross-platform `boxShadow` style
  prop** (`{ boxShadow: [{ offsetX, offsetY, blurRadius, color }] }` — RN
  New Architecture, Android 9+ for outset shadows). It paints as an
  ordinary part of the view's draw pass instead of a special Z-order
  compositor shadow, so it isn't vulnerable to the same staleness, renders
  identically on both platforms (no more separate iOS tuning), and
  correctly follows `borderRadius` on its own.
- **Title row:** a small (~16px) icon beside a bold label, `flexDirection:
  'row'`, `alignItems: 'center'`, small gap (~6px). ByteUR sources icons
  from `@expo/vector-icons`' `Ionicons`; an app with no icon-font
  dependency (Amankeun) should build matching local stroke-SVG components
  instead of adding the dependency — 16×16, `viewBox="0 0 24 24"`,
  `fill="none"`, `stroke={color}`, `strokeWidth={2}`, round caps/joins, one
  per section, named for what it represents (contrast/circle for
  Appearance, globe for Language, shield-check for Security, cloud-arrow
  for Backup — adapt per app's own real sections).
- **Accent color**: ByteUR derives its accent dynamically per the user's
  selected gradient theme (`darkenForContrast(gradientColors[0])`) because
  its accent genuinely varies; an app with one fixed brand color should
  just use that fixed `colors.accent` for the stripe and icon tint — this
  is the correct simplification for that app's own design, not a
  deviation to flag.
- **A section with no natural icon/title** (ByteUR's own About card, which
  shows only a logo + version row) correctly gets neither — don't force an
  icon onto a section that doesn't have one in the reference.
- **Real mistake made building this, worth not repeating:** on being told
  this pattern "is the UI standard," the first instinct was to read it as
  "the 3-apps-that-don't-have-it are right, strip it out of the 1 app that
  does" — backwards. See [[feedback_confirm_standard_direction_before_editing]]
  for the full story; the short version is: majority-share among existing
  apps is not evidence of which direction a "this is the standard" remark
  points. When in doubt, ask which app the pattern should propagate FROM
  before editing either one.
- **"An icon on every setting" means every setting, not every screen —
  and the right structure depends on how many settings there are.**
  Confirmed with the user 2026-12-14. Two valid shapes, not one:
  - **Few settings, flat list** (ByteUR, Amankeun): every section on the
    screen *is* one setting, so an icon on each section's title already
    means every setting has an icon — nothing more to add.
  - **Many settings, collapsible groups** (CalcEI): too many individual
    settings to list flat without overwhelming the screen, so they're
    grouped into a handful of collapsible sections (CalcEI's
    `GroupHeader`, icon per group: `UserCircle`/`Tag`/`BellRinging`/
    `SlidersHorizontal`/`ShieldCheck`). The icon goes on the **group**,
    not on every individual row inside it (CuanDesk's row titles —
    "Account Management," "Appearance," "Language" — and CalcEI's row
    titles — "Hide Amounts," "AI Consent" — are correctly plain text,
    no icon). This is a deliberate, different, equally-correct tier for
    scale, **not** an unfinished version of the flat pattern — don't
    "fix" a grouped screen's rows to each have their own icon.
  - Deciding which shape a new screen needs: if the settings fit on one
    screen as a flat list without feeling cluttered, use the flat/
    per-section-icon shape; once there are enough settings that a flat
    list would need scrolling through an undifferentiated wall of rows,
    switch to collapsible groups with one icon per group instead.

**Don't title a card twice** (ByteUR, 2026-12-24). When a group label sits
above a single card, leave the title out of the card. Titles inside cards are
for groups that hold several cards.

## Dark-mode accent & badge-icon tokens

Pulled from CuanDesk's ~10-round on-device dark-mode review (2026-11-18,
see `project_cuandesk_dark_mode_and_ui_cleanup_2026_11_18.md` in memory for
the full blow-by-blow). These recur across apps, not just CuanDesk.

- **A badge/pill background + its foreground icon or text need their own
  dedicated token pair, never "background token" + "whatever the main
  accent color is."** e.g. `brandTertiary` (badge bg) must pair with
  `onBrandTertiary` (built for exactly that contrast), not `brandPrimary`
  directly. The shortcut works by coincidence as long as the two colors
  happen to contrast — the moment either token's value changes for an
  unrelated reason, every call site using the shortcut goes low-contrast
  at once, often across dozens of files simultaneously. Before changing a
  color token, grep for the exact pairing pattern it's used in (e.g.
  `backgroundColor: colors.X` near a sibling `color: colors.Y`) across the
  whole app, not just the screens you remember touching.
- **Dark-mode accent brightening vs. "same brand color in both themes" is
  a real, recurring tension — resolve with a fixed constant for big
  surfaces, not a global token change.** Standard dark-theme practice
  brightens small accent colors (icon badges, thin UI) for contrast
  against near-black. Users often still want hero panels/CTAs/brand marks
  to read as "the same app" regardless of theme. Don't make one token
  serve both roles: add a fixed constant (CalcEI: `BRAND_GRADIENT`;
  CuanDesk: `BRAND_SOLID`/`ON_BRAND_SOLID`) for large/bold surfaces where
  the darker brand color still has contrast headroom, keep the
  theme-reactive brightened token for small elements that actually need
  it. If asked to extend "same color everywhere" further, re-verify
  contrast for the smallest/dimmest context it would touch first — that's
  where it breaks.
  **In an app with a theme color picker, the in-app logo follows the pick
  (user's decision, 2026-12-25; it reverses the 2026-12-14 rule that the logo
  ignores the picked color).** A fixed blue Mumet logo looked off next to
  buttons, stripes and a tab bar in another color.
  - Only the tile's background follows; the logo itself stays white.
  - Use the picked color's light-mode shade in both light and dark mode. White
    on the bright dark-mode shades is only 1.3-2.8:1 (computed for Mumet's 8
    presets), against 4.6:1 or more on the light-mode ones.
  - A pale preset needs its own deeper tile color: Mumet's yellow `#EAB308`
    gives 1.9:1, so its tile uses `#B7860B` (3.3:1). Keep a unit test that
    checks every preset for 3:1.
  - What can't follow stays in the app's own brand color: launcher icon,
    splash, and a crash screen drawn outside the theme provider.
  - An app without a picker (CalcEI, CuanDesk) keeps the fixed brand constant.
  - Check on a phone with a non-default color in light AND dark mode, on every
    screen that shows the logo.
- **Sweep for hardcoded pre-dark-mode tint colors explicitly** — don't
  assume "not a `colors.X` token" means intentional. Status/tint
  backgrounds (light pink error boxes, light green success boxes, light
  orange warning boxes — `"#FDECEA"`-style hex) are extremely common
  leftovers from before dark mode existed; they look like deliberate fixed
  design but are actually unconverted debt, staying bright-pastel in dark
  mode. Grep: `grep -rE '"#(F|E)[0-9A-F]{5}"'` across the codebase, replace
  with a theme-reactive translucent tint (`` `${colors.error}1A` `` etc).
- **Scannable codes (QR, barcodes) must never have theme-reactive module
  colors if their background is fixed.** `color={colors.onSurface}`
  (flips to near-white in dark mode) against a `backgroundColor="white"`
  that never changes renders an unscannable, near-invisible code — a
  functional bug, not cosmetic. Pin the foreground to literal black
  wherever the background is pinned too.
- **A "light accent" button (white/pale pill meant to pop against a
  colored or dark card) needs a dimmed dark-mode-specific variant**, not
  the same white as light mode. Pure white against an all-dark screen
  reads as jarringly bright even though identical white looked fine
  against a medium-colored card in light mode. Add a token pair (light:
  white/dark text; dark: a muted soft tone, not stark white) instead of
  reusing one fixed white everywhere.
- **Don't mutate a shared token to fix one context if another context
  depends on that token's current behavior for an unrelated reason** —
  e.g. a generic `surfaceInverse` token used for both a "Sign in with
  Apple" button (which genuinely needs black/white inversion per Apple's
  HIG) and a nearby "Print" button (which did NOT want that inversion in
  dark mode). Branch per-element (`scheme === 'dark' ? ... : ...`) instead
  of changing the shared token.
- **Real review takes many rounds — budget for it.** This cycle took ~10
  rounds of screenshot → fix → re-screenshot before being called
  "perfect." Several fixes were wrong on the first attempt. Ask a
  clarifying question when a bug report is genuinely ambiguous (e.g.
  "square box" turned out to mean brightness, not shape/shadow) rather
  than guessing and iterating blind — it saves a wasted round.

## Bottom tab bar

**Standard (user's rule, 2026-12-23): if the bar has a FAB (+) button in
the middle, show the tabs as icons only, without titles**, to make the bar
more visible and tidy. Sizes and pitfalls are under "CalcEI style" below.

Two established house styles exist, both built on the *same* floating
frame — pick one deliberately rather than defaulting to the platform's
native tab bar if visual consistency with the other apps matters:

- **CalcEI style**: floating rounded pill (not flush with the screen
  edge), opaque fill (`surfaceSecondary`, no blur), border + shadow, full-
  width backdrop+top-divider layer behind it so scrolled content never
  shows through the side/bottom gutters. The active tab's icon
  changes color + weight (outline → filled) and gets a soft tinted pill
  (`brandTertiary`) behind it. **Icon only, no titles, since 2026-12-23**
  (the middle-FAB standard above; CalcEI is the reference):
  - Icons went from 22 to 26, the same size as the + icon in the FAB.
  - Each tab has a fixed 50 height and the pill fills it. Without a fixed
    height, removing the title collapses the pill into a thin strip and
    shrinks the touch target.
  - The bar has its own fixed 69 height, the same as the titled bars, so it
    doesn't depend on the 52 FAB.
  - The title must stay as `accessibilityLabel`: the visible text was the
    only thing naming the tab for screen readers.
- **CuanDesk style**: identical frame + backdrop, but the active tab also
  gets a **soft, tab-width tinted pill** behind it (~18% opacity accent
  color), not a bold/saturated fill — a middle ground between no pill
  and a bold filled chip.
- **Exact bottom-gap formula, confirmed identical in both CalcEI's and
  CuanDesk's real `app/(tabs)/_layout.tsx`**: the floating bar's gap to the
  screen's true bottom edge is
  `Math.max(insets.bottom * (Platform.OS === 'ios' ? 0.5 : 1), spacing.sm)`
  (`spacing.sm = 8`) — halve the safe-area inset on iOS (home-indicator
  devices report `insets.bottom ≈ 34`, giving **17px**), use the raw inset
  on Android (smaller gesture-bar inset to begin with, doesn't need
  halving), floor both at 8px for devices with no inset at all. Don't
  re-derive this per app or guess it from a screenshot — pixel-measuring a
  screenshot (even a real device one) conflates the app's own padding with
  OS chrome (the home-indicator pill itself, visible as a solid dark band
  in iOS screenshots, sits *inside* that same safe area and isn't part of
  the app's design choice) and reliably overshoots. ByteUR used its own
  version (floor of 12, no iOS halving) until 2026-12-24; every app now uses
  this formula.
- **The top divider is flush with the pill by construction, not by
  tuning a gap value.** Both real `_layout.tsx` files nest the backdrop
  (`position:absolute, inset:0` — i.e. `top:0,left:0,right:0,bottom:0`)
  and the pill as siblings inside one `wrap` (`position:absolute,
  bottom:0`, horizontal padding only, `paddingBottom` set to the formula
  above). Since `wrap` has no `paddingTop` and the pill is its only
  flow child, the pill's top edge and the backdrop's top edge (where its
  `borderTopWidth` divider line is) land at the exact same `y` — zero gap,
  guaranteed by the layout, never a separately-tuned pixel offset. In a
  static mockup/canvas that can't express this parent/child relationship
  directly (e.g. two independently-positioned absolute `<div>`s), hand-fit
  the divider layer's height to equal the pill's own total rendered height
  plus the formula's bottom gap, and re-check it's actually flush (no
  visible sliver) rather than assuming a guessed constant lines up.
- **A static Claude Artifacts Design-canvas (`.dc.html`) mockup has its own,
  separately-evolved third house style for this bar — simpler than both
  CalcEI's and CuanDesk's real RN styles above — and it's the one to copy
  for a NEW app's mockup, not the live RN source.** Confirmed twice now:
  Mumet's mockup established it, then Amankeun's first mockup pass copied
  the real CalcEI/CuanDesk/ByteUR `_layout.tsx` formula instead (border +
  shadow + filled/outline icon swap, since that's genuinely what those real
  apps' code does) and the user rejected it — "still not the same, please
  check Mumet UI mockups... I told you many times about the design style
  for this tab bar for app standard." The mockup convention: solid (not
  translucent) backdrop fill, pill `border-radius:24px` (not 18), pill
  `padding:8px 6px; display:flex; align-items:stretch` (no fixed height, no
  box-shadow at all), each tab is an `<a href>` with `flex:1;
  position:relative`, the active tab's highlight is an absolutely-
  positioned div INSIDE that tab (`top:2px;left:4px;right:4px;bottom:2px`)
  with the icon/label given `position:relative` so they paint above it,
  icons 19×19 (not 20), and active-vs-inactive is **color + stroke-width
  (2.3 vs 2) only** — never a filled/outline icon swap, which is a live-app
  convention that doesn't belong in the simpler mockup style. **Standing
  rule: for any shared mobile-app chrome (this bar, a SectionCard, etc.) in
  a new app's `.dc.html` mockup, open the most recently-built sibling app's
  own mockup file and copy its markup directly — the live RN codebase is
  the more "authoritative" source for a real app, but the mockup format has
  its own, intentionally simpler, separately-validated convention; re-deriving
  from the RN source produces something the user will reject as "not the
  same."**
- Android's native platform tab bar (`expo-router`'s `NativeTabs`) is a
  legitimate option too — it's less work and gets Material 3's own pill-
  indicator styling for free — but it won't visually match the other apps.
  Decide this deliberately per-app rather than defaulting to whichever is
  fastest to wire up; ByteUR started on `NativeTabs`, then switched once the
  user compared both side by side.
- When comparing options, a quick side-by-side mockup (even a throwaway
  canvas/artifact with a few `<div>`s styled to roughly match) answers
  "which one" far faster than describing each in prose.
- **`lazy: false` alone doesn't kill every first-tap glitch — pair it with
  `detachInactiveScreens={false}` on the `<Tabs>` navigator itself (a
  sibling prop to `tabBar`/`screenOptions`, not a `screenOptions` entry).**
  `lazy: false` pre-mounts every tab's React tree at launch so the first
  visit isn't a cold JS mount, but `react-native-screens` still detaches
  each *inactive* tab's native view shortly after that first mount
  (`detachInactiveScreens` defaults to `true` on every platform here). The
  first real switch to that tab then has to re-attach a native view that
  had already been through one full layout pass and gotten torn down —
  not a fresh first-ever attach — and that specific detach→reattach path
  is what produced a real, reproducible ~60ms garbled frame on ByteUR: a
  blank screen body plus the tab bar's own Reanimated-driven icon/pill
  `Animated.View`s corrupting (the newly-focused tab's icon collapsing to
  a single dot, the other tabs' icons/labels fading near-invisible) —
  every time, only on the very first Home→History or Home→Settings switch
  after a cold start, never again after that. CalcEI and CuanDesk never
  hit this because neither sets `lazy: false` — their tabs mount AND
  attach together, once, synchronously, on first tap, so there's no prior
  attach/layout state to desync against. If a future app wants ByteUR's
  launch-time pre-mount (worth it when a tab's first-open latency matters
  more than the small permanent memory cost of 3-4 always-attached
  screens), set both props together, not just `lazy: false` alone.
- **When a complaint is "this bar's height doesn't match app X," diff
  EVERY numeric style property against the live sibling component, not
  just the structural ones (padding, gap, icon size) that look like the
  obvious culprits — a non-structural property like `lineHeight` on the
  label `Text` can be the entire cause even when everything else already
  matches exactly.** Confirmed real bug, Amankeun, 2026-12-14: every
  padding/gap/borderRadius/icon-size number in `FloatingTabBar.tsx`
  already matched ByteUR's/Mumet's `app-tabs.tsx` exactly — the one
  difference was the label style missing `lineHeight: 13` entirely (font
  size 10 alone, no explicit line height), which let the OS's default
  line-height differ from the sibling apps' explicit one, changing the
  label row's total rendered height and, with it, the whole bar's. Diff
  the full style object line by line (or literally `diff` the two style
  blocks) rather than eyeballing "these look the same" after confirming
  the few properties that seem most likely to matter.
- **"Use the same icon as app X" can mean two different things — don't
  assume it's a straight asset swap.** A request to match a sibling app's
  icon for a given slot can mean (a) swap in that exact icon component/
  path (e.g. a Settings gear — same glyph everywhere, no reason to differ
  app-to-app), fine to port verbatim; or (b) the current icon conveys the
  right *idea* (a vault/lock glyph for the vault tab — wrong to swap for
  a generic home icon just because that's what the sibling uses there)
  but needs visual *parity in ink coverage*, not a different glyph. A
  "too small" complaint about an icon already at the same numeric `size`
  prop as its sibling is usually the second case: redraw the SVG's own
  geometry to fill more of its viewBox (a padlock's shackle arc has more
  inherent negative space than a solid glyph at the same pixel box), not
  bump the `size` prop, which would break size consistency with every
  other icon in that same bar. Confirmed, Amankeun, 2026-12-14: the
  Settings gear was case (a), replaced wholesale with Mumet's SVG path;
  the Vault padlock was case (b), kept its own glyph and `size`, but had
  its `Rect`/`Path` geometry enlarged to fill more of the 24×24 viewBox.

## Picker/filter/sort popups

A sort, filter, period, or settings-value picker is a **centered popup
Modal**, never an inline expand/collapse panel pushed into the page's own
flow. This has been the established convention across CalcEI, CuanDesk and
ByteUR for a while (ByteUR's own `SortMenu` in `src/app/per-app.tsx` is the
clearest reference implementation; CalcEI's Budgets screen is another
confirmed example — its month picker is `MonthPickerPopup`/`src/components/
PickerPopups.tsx`, its category sort is the shared `SortMenu` component,
both genuinely `Modal`-based, checked 2026-12-14) — but it only ever lived
scattered across several project/feedback memories, never written down in
this file, which is specifically the one meant to get read before building
a new app's shared chrome.

- **Trigger**: a compact, icon-only `PressDim` button, not a full labeled
  button — the picker's current value is usually shown separately (e.g.
  next to the row/field it controls), not restated on the trigger itself.
- **Container**: `<Modal transparent animationType="fade">`, with a dimmed
  backdrop `Pressable` (`rgba(0,0,0,0.4)`, tap-to-dismiss, deliberately no
  haptic on the backdrop tap itself) wrapping a centered, floating card
  (rounded, `CardShadow`, a title + option rows), with `stopPropagation`
  on the card's own `onPress` so a tap inside it doesn't bubble to the
  backdrop's dismiss handler.
- **Active option**: a **solid** accent-color fill behind the row (not a
  translucent self-tinted background — see this doc's "Gradient/accent-
  color contrast" section above on why a translucent tint sharing its own
  foreground color can fail contrast), white text/checkmark on top,
  `Haptics.selectionAsync()` fired per option on selection.
- **Confirmed real regression, Amankeun, 2026-12-13**: built its own Home
  sort control and Settings Auto-Lock picker as inline expand/collapse
  panels (a `sortOpen && <View>...</View>` toggled directly under the
  trigger) instead of this pattern, despite the convention already being
  documented elsewhere at the time — because none of those places were
  *this* file. Both rebuilt to match once the user asked directly whether
  this pattern had been applied. **Lesson: a convention only scattered
  across feedback/project memories doesn't reliably surface during a new
  app's own foundation pass — it needs to live here too.**
- **A single-field edit (one amount, one note) is the one allowed exception
  to the Modal-popup shape above**: a small centered dialog built on
  `KeyboardSheet` (CalcEI's `EditBudgetSheet`, `variant="dialog"`), not a
  full `Modal`. This does **not** contradict
  `feedback_no_rn_modal_for_keyboard_content.md`'s "never use/offer
  KeyboardSheet for new UI, use a full MODAL route screen instead" rule —
  that rule bans it for anything beyond one trivial field, and explicitly
  grandfathers existing single-field usages that predate it. Don't treat a
  `KeyboardSheet`-based single-field editor as a gap to "fix" into either a
  popup Modal or a full route screen; it's already the correct shape for
  that specific size of form.
- **A sort/filter trigger that's only sometimes meaningful should be
  hidden in the states where it has none, not left visible-but-inert.**
  If the picker only affects content that's conditionally on screen (a
  search-results list that only renders once there's a query, not a
  always-visible list), showing the trigger unconditionally lets a user
  open it, pick a different option, and see literally nothing change —
  which reads as a broken feature, not a scoped one, even though the code
  is working exactly as designed. Confirmed real complaint, Amankeun,
  2026-12-14: Home's Sort button sat next to the search box regardless of
  whether there was a query; with no query the category tile grid is what
  renders (deliberately never sorted, see the "Selection mode" scope note
  below this section for a similar per-screen scope call), so changing
  sort mode there had zero visible effect, reported as "sort is not
  working." Fixed by only rendering the trigger once the gated content it
  controls is actually on screen (`searchText.trim().length > 0`) — same
  conditional-visibility convention this app already used for the
  search box's own clear button right next to it, not a new pattern.

## Selection mode (multi-select + bulk actions)

A list screen's "select several items, then act on all of them at once"
mode — confirmed real pattern, CalcEI's Activity (transactions) screen,
2026-12-14. Also confirmed, same day, in CuanDesk's POS screen as
"Recategorize mode" (`recatMode`/`recatSelected`, `app/(tabs)/pos.tsx`) —
same shape independently: a toggle button right before the sort button,
accent-fill while active, a select-bar with a live count + Select All/
Clear + a bulk action disabled until something's selected, checkbox
selection on each grid item. Two apps landing on the same shape
independently is good evidence this is a real cross-app convention, not
just a CalcEI habit.

- **Entry point**: a dedicated header toggle button (CalcEI: a `ListChecks`
  icon button next to Sort) — **not** a row's own long-press. Tapping a row
  normally opens/edits it; overloading long-press to also mean "start
  selecting" is a discoverability dead end on a screen that doesn't
  otherwise use long-press for anything. The toggle button itself fills
  solid with the accent color while active, so the mode's on/off state is
  visible even before any row is selected.
- **The select-bar**, shown only while active, replacing/sitting above the
  normal filter row: a close/X button (left) to exit, a live
  "`{count}` selected" label (center), and the available bulk actions as
  icon+label buttons (right) — CalcEI's are Duplicate and Delete, colored
  normally and `colors.error` respectively. Each bulk action disables
  itself (and dims) while a previous one is still in flight
  (`batchBusy`-style guard) — without it, tapping Duplicate then Delete
  before the first's `Alert` resolves can race two full-array writes
  against the same storage, last-write-wins silently dropping items.
- **Row treatment while active**: a checkbox appears on the row's leading
  edge; tapping the row now toggles selection instead of opening it. If the
  list is sorted in an order that supports manual reordering (CalcEI: only
  when sorted by date), per-row up/down arrange arrows appear on the
  trailing edge instead of being hidden — selection mode and manual
  reorder share the same "I'm now editing structure, not just reading"
  mode rather than being two separate toggles.
- **Exiting with a non-empty selection needs a discard-confirmation**, and
  — this is the part that actually went wrong the first time — it has to
  be wired to **every** exit path: the X button, the header toggle
  button's own "turn mode off" tap, AND hardware back, not just one of
  them. Extract the confirm-check into one shared function
  (`confirmExitSelect`) and route every exit control through that single
  function; don't let each site call a bare `exitSelect()` directly. See
  this file's sibling `mobile-ui-checklist.md`, Section B item 1, for the
  original bug writeup — CalcEI's hardware-back path had the confirm, the
  X button and the toggle-off path didn't, silently dropping a multi-item
  selection. **Confirmed the identical gap a second time, CuanDesk, same
  day**: Recategorize mode's `toggleRecatMode` just flipped the boolean
  directly with zero `Alert`, and the screen had no `BackHandler` listener
  at all — exiting with items selected (either way) silently dropped the
  selection, no warning. Fixed by porting the exact `exitX`/
  `confirmExitX` split above (CuanDesk's naming: `exitRecatMode`/
  `confirmExitRecatMode`), wired to the toggle button and a new
  focus-scoped `BackHandler` listener. **This convention needing a second,
  independent fix is itself the finding worth remembering: landing on the
  same selection-mode shape by itself (CuanDesk did, unprompted) does not
  mean the shape's less-visible requirement — the discard-confirmation on
  every exit path — came along with it.** Check for this specifically, not
  just the visible parts (toggle button, select-bar, checkboxes), whenever
  auditing or building a selection-mode screen on any app.
- **Hardware back while active is intercepted, not just discard-guarded**:
  a focus-scoped `BackHandler` listener (`useFocusEffect`-gated, same
  reason as every other root-level back-handler in this file) returns
  `true` and runs the same `confirmExitSelect()` rather than letting the
  press navigate away from the screen — selection mode is a mode of the
  current screen, not a new screen back should leave.

## Primary add ("+") action placement

A screen's primary "add new item" action is a **compact button in the
header, top-right, next to the title** — not a floating FAB. CuanDesk's
`(tabs)/inventory.tsx` Stock screen is the reference implementation: a
40×40 circular solid-`brandPrimary` button with a centered "+" icon,
inside the same `flexDirection: 'row', justifyContent: 'space-between'`
header row as the title block (`flex: 1` on the title/subtitle wrapper so
the button pins right). Amankeun's own `category-list.tsx` now follows the
same shape at 36×36 (this app's smaller header-icon-button size).

- **Don't duplicate the add action on both a parent/dashboard screen and
  the child screen that actually represents one specific list.** A
  dashboard made of category/section *tiles* (tap a tile to drill into
  that category's own item list) has nothing for an "add" action to add
  to at the dashboard level — the add action belongs only on the list
  screen underneath, once a specific category/list is actually in view.
  Confirmed real bug, Amankeun, 2026-12-13: both the Home dashboard
  *and* `category-list.tsx` (the screen you land on after tapping a
  category tile) had their own independent floating FAB doing the same
  thing, with the Home one being flatly redundant.
- A floating FAB is still fine for a screen that has no header at all, or
  no natural top-right slot (rare in this house's screen template, which
  always has a header). Default to the header button; only reach for a
  floating FAB when the screen's shape genuinely has nowhere else to put
  it.

## Screen template: ScrollView + sticky header from day one

Two related mistakes, both from building ByteUR's first few real screens
before any of them actually had enough content to notice:

- **Every screen needs a real `ScrollView` from its very first version**,
  even a near-empty placeholder screen. A screen built as a plain
  `SafeAreaView` + `flex: 1` View works fine right up until content grows
  past the screen height — then it silently clips the bottom with no way
  to reach it, and the fix lands later as a scramble instead of being
  there from the start. Wrap every screen's body in a `ScrollView`
  (`style={{ flex: 1 }}` on the `ScrollView` itself, padding/gap on
  `contentContainerStyle`) even when the current content obviously fits —
  the next milestone's content usually doesn't.
- **A screen's title belongs in a fixed header above the `ScrollView`, not
  inside it.** Putting the title as the first child *inside* the
  scrollable content means it scrolls up and out as the user scrolls,
  reading as clipped/cut off against the screen edge. Pin it in its own
  `View` above the `ScrollView`, with a `colors.border` bottom divider
  separating it from the scrollable body — a sticky header, not a
  scrolling one.
- **Don't let one shared "big heading" text style serve two different UI
  roles.** ByteUR's `ThemedText` "title" type (`fontSize: 48`, ExtraBold)
  was shared between a page's sticky header *and* a hero numeric KPI value
  (a usage total in GB on the Home screen). Once the header became a
  permanently-pinned bar, 48px read as too large for that role — but
  shrinking the shared type directly would have also shrunk the KPI
  number, which should stay big. Fix: override `fontSize`/`lineHeight`
  locally per screen for the page-header role, leave the shared type's own
  defaults for whichever role actually needs the full size.

**One header height for every screen** (ByteUR, 2026-12-24, seen on a phone).
A header with a 40dp button was taller than the title-only ones, so the title
shifted when switching tabs. Share one `minHeight` constant between them.

## Lock/PIN-entry screen layout

- **Don't use two independent `flex: 1, minHeight: X` spacer `View`s to
  position content on a lock/PIN/onboarding screen** — one above the
  logo/title block, one below it. Each spacer grows independently to fill
  whatever space is left on its own side, producing an asymmetric, often
  oversized gap that reads as a layout bug even though every individual
  number involved was deliberately chosen. Use the pattern CalcEI's real
  `LockScreen.tsx` already uses instead: wrap the top content (icon/title/
  subtitle) in one `View`, keep the bottom content (PIN pad / buttons) as
  the only other direct child, and set `justifyContent: 'space-between'`
  on the screen's own container — the leftover space distributes into
  exactly the gap(s) between real content groups, not two independently-
  sized voids. Add the real `insets.top`/`insets.bottom` padding on the
  container too; a lock screen is often drawn as an opaque overlay outside
  the normal navigator chrome, so it easily never gets safe-area handling
  at all unless added explicitly. Confirmed real bug, Amankeun,
  2026-12-13 — both its `LockScreen.tsx` and `SetupPinScreen.tsx` had the
  double-spacer layout, and neither even imported `useSafeAreaInsets`.
- **The "top + bottom, 2 children" shape above only has ONE gap — if the
  screen also has a bottom secondary-action link row (e.g. "Use PIN
  Instead" / "Use Biometrics Instead" below the PIN pad or biometric
  button), 2 children still concentrates ALL the free space into that one
  gap, usually between the subtitle and the PIN pad/button, which reads as
  too large even though `justifyContent: 'space-between'` is correctly
  applied.** Check CalcEI's real `LockScreen.tsx` again in this case: it
  actually has **3** flex children — `top` (icon/title/subtitle), `middle`
  (PIN pad or biometric button), `bottom` (the secondary-action link row,
  with a `minHeight` so its presence/absence doesn't shift the middle
  section) — so the void splits across two gaps instead of one. Use 2
  children only when the screen truly has nothing below the PIN pad/
  button; use 3 whenever there's a distinct bottom link row. Confirmed
  real bug, Amankeun, 2026-12-14 — `LockScreen.tsx` had been built with
  only 2 children (bottom link row folded into the same conditional block
  as the PIN pad/biometric button instead of its own section), producing
  exactly this "gap too large between subtitle and PIN pad" complaint;
  fixed by splitting into the 3-child shape.
- **When an app has a whole FAMILY of PIN-entry-shaped screens (a real
  lock screen plus a multi-step first-run setup wizard — create PIN,
  confirm PIN, enable biometrics, saving/finishing), use the 3-child top/
  middle/bottom shape on every step, even the ones with genuinely nothing
  below the pad — don't apply the "2 vs 3 children" rule above
  per-screen/per-step in isolation.** The point of the 3-child shape is
  consistent vertical rhythm across the family (the same gap distribution
  wherever the user is in the flow), which a literal "this specific step
  has no bottom content, so it only needs 2" reading undermines even
  though it's technically correct for that one step. Confirmed real gap,
  Amankeun, 2026-12-14: after fixing `LockScreen.tsx` and
  `SetupPinScreen.tsx`'s biometric step to 3 children, its `create`/
  `confirm` and `saving` steps were left at 2 children (no bottom content,
  so 2 seemed correct per the rule above) — producing a visibly different,
  single larger gap on those steps than the already-fixed ones, caught by
  the user directly comparing a screenshot of the (correct) lock screen
  against the (still 2-child) setup flow. Fixed by adding an empty
  `<View style={styles.bottom} />` as a third child on both steps, same
  `minHeight` as the real bottom sections elsewhere in the family, purely
  so the free space still splits into two even gaps instead of one.
- **A lone CTA button (not a PIN pad) in this layout needs a different split than the equal-gap
  formula above — group it near the top, don't spread it to the screen's vertical center.** The
  top/middle/bottom `space-between` shape produces equal gaps regardless of the middle content's
  size, which looks right for a dense PIN pad (large, fills much of the space) but looks wrong for
  a single ~56px button — both gaps end up large, and the button reads as randomly placed far down
  the screen rather than intentionally positioned. Confirmed real "untidy" complaint, Amankeun,
  2026-12-14, on both its real Lock Screen's biometric-unlock state and the first-run setup
  wizard's "Enable biometrics?" step (same lone-button shape in both). Fix: for the lone-CTA
  variant only, group `top` + the button with one fixed gap (e.g. `marginTop: 40` on the button's
  wrapper, container `justifyContent: 'flex-start'` instead of `'space-between'`), then an explicit
  `<View style={{ flex: 1 }} />` spacer between the button and `bottom`, pinning the secondary
  link to the true bottom. Keep the original equal-gap `space-between` shape unchanged for any
  step whose middle IS a dense PIN pad — this is a per-step content-size judgment call, not a
  replacement of the general 3-child convention above.
- **A PIN pad's empty placeholder grid cell (the dead 10th slot next to
  0) needs its own style with no background fill, not a reuse of the real
  keys' own style with empty content.** If the app's keys are bare text
  with no background (CalcEI's convention), an empty `<View
  style={styles.key} />` is naturally invisible there. If the app's keys
  ARE filled circles/pills (a legitimate, different design choice —
  Amankeun's), the exact same empty-`View`-with-the-real-key-style
  approach instead renders a visible, dead-looking gray circle that reads
  as a broken button. Confirmed real bug, Amankeun, 2026-12-13 — copied
  CalcEI's empty-cell handling verbatim without accounting for the
  different key style. Give the empty cell its own `emptyKey`-style
  variant (same size, no `backgroundColor`) whenever the real keys have a
  background fill.
- **Two screens that already share the identical 3-child structural layout fix (see above) can
  still diverge in literal padding/inset values, not just JSX shape.** Confirmed real bug,
  Amankeun, 2026-12-20: `SetupPinScreen.tsx`'s biometric-setup step and `LockScreen.tsx`'s
  biometric-unlock state both got the lone-CTA 3-child fix on the same day in 2026-12-14, but
  `SetupPinScreen.tsx`'s `containerPadding` was `{ paddingTop: insets.top + 24, paddingBottom:
  insets.bottom }` while `LockScreen.tsx`'s was `{ ..., paddingBottom: insets.bottom + 24 }` — one
  missing `+ 24`. The structural shape looked identical in both files, so the bug only showed up
  as "Skip for now" sitting flush against the screen edge on one screen while the other's
  secondary link had a clean 24px gap, caught by the user comparing screenshots side by side. When
  porting this (or any) layout to a sibling screen, diff the exact numeric values, not just
  whether the JSX tree has the same shape.
- **A security-sensitive PIN pad can shuffle its digit positions to resist shoulder-surfing,
  but the reshuffle timing matters as much as the shuffle itself.** Built for Amankeun,
  2026-12-20 (`src/components/PinPad.tsx` + a new `src/crypto/secureShuffle.ts`): the ten digits
  (always 3 rows of 9 plus a 10th next to the fixed blank cell and backspace) are placed in a
  random order via a Fisher-Yates shuffle driven by `expo-crypto`'s secure random bytes (rejection
  sampling for a uniform distribution — never `Math.random()`, and never a plain `byte % n`, which
  skews toward low values). The layout reshuffles on first mount and whenever the PIN value is
  cleared from the OUTSIDE (a wrong PIN rejected, moving on to the next step) — but explicitly NOT
  when the user backspaces their own entry down to empty, which would otherwise move the keys
  under a mid-correction finger. Implemented by comparing the incoming `value` prop against its
  previous value on each render and tracking whether the most recent clear-to-empty came from the
  pad's own backspace press (a `clearedByBackspace` flag set synchronously in the press handler
  right before the backspace's `onChange` fires) — only reshuffle when that flag is false. Blank
  cell and backspace positions never move, so there's always a fixed way to correct a mistake.
- **When narrowing a settings option list (removing a previously-offered choice), map any already-
  saved value that's no longer offered DOWN to the nearest value still offered — never up, and
  never leave it unmapped.** Amankeun's Auto-Lock picker went from Immediately/1min/5min/Never to
  Immediately/5min/15min/30min/Never, 2026-12-20 — a user who'd previously picked the now-removed
  "1 minute" needed their stored `60_000` value to resolve to something. Rounding down maps it to
  `0` (Immediately) rather than up to `300_000` (5 minutes): an update can only make a security-
  relevant setting stricter than what the user chose, never quietly looser. Implemented as one
  shared `normalizeAutoLockMs()` (`src/vault/autoLock.ts`) used by both the read path (which also
  writes the normalized value back once, settling it) and the save path, so the mapping rule lives
  in exactly one place rather than being re-implemented wherever the value is read.
- **Storing "Never", and changing the default.** From porting the same picker to CalcEI
  (2026-12-20, `src/utils/autoLock.ts`): Amankeun stores `String(Infinity)`, which `Number()`
  reads back correctly, but CalcEI's storage helper JSON-serializes, and `JSON.stringify(Infinity)`
  is `null`, which reads back as "nothing saved" and falls to the default. It stores `-1` instead,
  and the elapsed-time check handles `-1` first (a plain `elapsed > -1` would lock every time).
  That port also moved CalcEI's default from 60 seconds to Immediately, so anyone who never
  picked a timer now unlocks after every trip out of the app, including the camera for a receipt.
- **The wrong-PIN limit must cover every place that asks for the current
  PIN, not only the lock screen.** Confirmed real gap, Amankeun,
  2026-12-23: the lock screen had a lockout, but Change PIN's current-PIN
  step and the Settings "Use Biometrics" PIN popup used a separate
  uncounted check, so anyone holding an unlocked phone could guess the PIN
  there without limit. Current Amankeun shape (typecheck/lint/bundle clean,
  not device-tested):
  - 3 wrong tries, then 30 seconds, doubling per further wrong PIN; a
    correct PIN resets it. The user asked for 3 (it was 5).
  - One check function that also counts (`unlockWithPin`), one stored
    counter shared by all places and kept outside the encrypted DB, so an
    app restart can't reset it.
  - One hook for the "attempts left" message and countdown
    (`src/hooks/usePinLockout.ts`). It re-reads the stored wait when the
    pad opens, because the wait may have started on another screen or
    before a force-close.
  - Disable the pad while a PIN is being checked, cleared in a `finally`:
    backspace + retype during the check otherwise submits twice.
  - An uncounted "does this equal the PIN" helper is fine only where it
    can't be used to guess (Amankeun's export passphrase needs 10+
    characters, so a 6-digit PIN never reaches it).
  - The attempts-left text needs a singular form ("1 attempt left").
  - The failed check itself must return the wait it just started. CalcEI's
    old version (5 tries) only said "wrong PIN" on the locking try, and the
    countdown appeared after one more entry, which was refused even when
    correct. Ported to CalcEI 2026-12-23 with the same 3-try rule
    (`src/auth/pinLockout.ts`, `src/hooks/use-pin-lockout.ts`).

## Press feedback (scale vs dim)

Two house primitives, both drop-in `Pressable` replacements (same props —
swap the component, nothing else). First standardized on CalcEI
(2026-11-17) after noticing some buttons had zero press feedback and
others had an inconsistent one.

- **Scale** (`PressScale`): Reanimated-driven —
  `useSharedValue(0)` + `useAnimatedStyle` scaling
  `1 - 0.06 * pressed.value` (→ 0.94 at full press), `withTiming` 80ms in /
  120ms out, set from `onPressIn`/`onPressOut`. Use for: content cards
  (navigate-to-detail), primary filled/outlined CTA buttons, confirm/cancel
  button pairs — anything with a visible bordered/filled container that
  reads as "a button you press to go somewhere or do something."
- **Dim** (`PressDim`): plain Pressable `pressed` render-prop, no
  Reanimated at all — `style={(state) => [style, state.pressed &&
  { opacity: 0.7 }]}`, instant, no easing. Use for: icon-only buttons,
  chips, segmented/radio selectors, toggle switches, bare text links, and
  dense/large repeated grids (see cost note below).
- **A bare icon-only `PressDim`/`Pressable` with no `style` at all defaults
  to RN's column-flex layout (`justifyContent: 'flex-start'`), pinning its
  child icon to the TOP of whatever box it ends up with — not centered —
  even inside a row that itself centers/stretches correctly.** This only
  becomes visible once that Pressable sits beside a taller sibling (e.g.
  multi-line text): the icon reads as vertically "stuck near the top"
  against that taller content instead of centered against it. Fix: give
  the icon's own Pressable `style={{ justifyContent: 'center' }}`
  explicitly, and — separately — use `alignItems: 'stretch'` (not
  `'center'`) on the surrounding row so every child (an accent bar
  included) actually gets the row's full height to center within, rather
  than each child's own tiny intrinsic box. Confirmed real bug: CalcEI's
  Ask CalcEI quote-preview bar (a 3px accent `View` beside 2-line quoted
  text) and its close `X` button both looked visibly off-center against
  the text until both fixes were applied together — fixing only one
  wasn't enough.
- **Custom/bespoke** (don't reuse either primitive): a FAB or a tab bar's
  active-state treatment usually deserves its own hand-tuned animation —
  CalcEI's FAB scales to 0.93 *and* compresses its own glow shadow. Its tab
  bar's selection pill is **platform-split, verified by reading the actual
  source, not assumed symmetric**: iOS fades in a `shadowOpacity` shadow
  *and* opacity while held; Android gets **opacity-only, no shadow at
  all** — the shadow is deliberately dropped there, see the elevation
  pitfall below. An unfocused tab's pill opacity equals the shared press
  value itself (0 at rest, fading to 1 while held) — a highlight flash on
  press, not just the icon/label's scale shrink. ByteUR (Android-only)
  ported just that Android branch, exactly. These intentionally diverge
  from the two standard primitives since they're one-off, high-visibility
  elements. Never stack a second feedback effect (e.g. `PressDim`) on top
  of something that already animates its own press state.
- **Mount-cost tradeoff, confirmed on CalcEI**: `PressScale` creates a
  Reanimated shared value + animated style per mounted instance.
  Negligible at small-list scale (7-9 items: payment methods, debt types,
  asset types), but CalcEI's "Manage Categories" screen (40 default
  category cells, growing with user-added ones) showed a measurable
  screen-open delay specifically from mounting 40 of them at once —
  confirmed live, fixed by switching just that screen's grid to `PressDim`
  instead. **Rule of thumb: past ~15-20 simultaneously-mounted cells in
  one grid, default to `PressDim` even for an otherwise-"card"-shaped
  item**, not `PressScale`.
- **Never animate**: a full-screen/sheet backdrop or a stopPropagation
  tap-catcher behind a modal card — these aren't buttons the user
  perceives as pressable, and dimming/scaling them looks wrong.
- **Never use opacity-based dimming (`PressDim`) on a `position: absolute`
  element floating directly over OTHER distinct visible content** (a
  floating "N items · Rp total · Checkout" bar sitting on top of a
  scrollable grid, not its own uniform background). `opacity: 0.7` on
  press makes the whole element genuinely translucent, so whatever sits
  underneath in the z-stack visibly bleeds through — CuanDesk's Checkout
  bar looked "broken/stretched" on press-and-hold, confirmed on-device,
  and the first fix attempt (assuming it was the Android elevation+opacity
  shadow bug below) didn't touch the real cause. Use a plain `Pressable`
  with a solid color-darken press style instead
  (`pressed && { backgroundColor: darkerShade }`) for exactly this shape
  of element — same "gets visibly darker" feel, never becomes see-through.
  Rule of thumb: if a `PressDim` element overlaps other content rather
  than sitting on its own flat background, it needs this exception.
- **Android elevation pitfall, already hit once**: don't animate
  `elevation` on a view that has a sibling which must stay visually on top
  of it. Android reorders paint by elevation regardless of JSX order, so a
  pill sitting behind an icon+label that gains elevation on press will
  rise above and fully occlude that sibling while held (confirmed live:
  "hold the button, it goes blank"). Keep elevation changes, if any, on the
  topmost element only, or skip animating elevation on Android entirely
  and rely on opacity alone — what `PressScale`'s Android branch does.
- **React Compiler's `react-hooks/immutability` lint rule can
  false-positive on Reanimated's `SharedValue.value` mutation**, if
  `app.json`'s `experiments.reactCompiler` is `true` (the
  `create-expo-app` default template's setting — CalcEI doesn't have it
  enabled, which is why this never surfaced there). The rule doesn't yet
  model `.value` as Reanimated's intentional mutable escape hatch, and the
  false positive showed up on some call sites and not others seemingly
  arbitrarily (confirmed on ByteUR: the identical mutation pattern flagged
  in one component, silent in two others in the same file tree).
  Wrapping the Pressable in `Animated.createAnimatedComponent` did **not**
  fix it in the one case tested — don't assume that's the real cause. The
  correct fix is a targeted `eslint-disable-next-line
  react-hooks/immutability` comment on the mutation line itself, with the
  reasoning written inline, not a blanket rule-disable for the whole
  file/project, and not time spent chasing the exact trigger condition.
- **Don't gate a busy-driven spinner on waiting for `PressScale`'s own
  release animation to finish — tried twice on CalcEI, both reverted.**
  The theory: `setBusy(true)` and the release's `withTiming(0,
  {duration:120})` both start from the same tap-release event, so
  swapping the label for a spinner immediately *could* make the button
  read as "still shrunk AND already spinning." First attempt: a fixed-ms
  `setTimeout` tuned to roughly match the 120ms animation — user found
  this wrong on-device (a guessed duration drifts from the real
  animation, leaving a visible gap instead). Second attempt, seemingly
  the "correct" engineering fix: gave `PressScale` a real
  `onReleaseSettled` callback fired from `withTiming`'s own completion
  event (via `runOnJS`), and gated the spinner on a `settled` boolean
  tied to that real event instead of a guessed number. **User found this
  wrong too** — frame-by-frame pixel measurement of a real screen
  recording (cropping and measuring the button's rendered width across
  consecutive frames) showed the supposed overlap doesn't actually occur
  at normal tap speed: `PressScale`'s 6% scale is too subtle to register
  visually at all, so the button was pixel-identical across every frame
  before the spinner appeared. Gating on "settled" wasn't preventing any
  real visible overlap — it was purely adding a ~150-200ms dead-air gap
  on every single tap, for a problem that doesn't show up in practice.
  **What actually shipped**: reverted to the simplest version — show the
  spinner the instant `busy` becomes `true`, full stop. Before adding any
  mechanism to prevent two UI states from visually overlapping, check
  whether the "overlapping" state is actually perceptible on a real
  device at realistic tap speed (frame-extract a recording and measure
  pixel bounds) — don't assume a subtle transform will read as visible
  just because it exists in code.
- **Do pair a busy spinner with a "just succeeded" hold for any button
  whose success path navigates away** — this part held up and is still
  correct. A `finally` block resetting `busy` to `false` (required — see
  `mobile-ui-checklist.md` item 8) re-renders the button back to its idle
  label for a stray frame if the actual navigation (a `router.back()`, or
  a reactive push effect elsewhere) hasn't started painting yet — worse
  the faster the action resolves. Fix: a `markSucceeded()` call right
  before navigating, backing a `justSucceeded` flag that keeps the
  spinner up (`busy || justSucceeded`) until a safety timeout (~400ms)
  falls back to idle in case the navigation ever stalls. If the action
  genuinely finishes before the spinner would even have time to register
  (a fast local save), there may be no spinner frame at all before the
  screen is gone — confirmed as correct, not a bug, on CalcEI's Change
  Username & Password screen; don't force a minimum visible spinner
  duration just so every button shows one for cosmetic consistency.

### Touch area of small controls

From ByteUR, 2026-12-24. Sizes measured from code; the fix isn't device-tested.

- Chips, steppers and icon buttons drawn smaller than 48dp need `hitSlop` to
  reach it. The look doesn't change.
- A ScrollView clips `hitSlop`. For a horizontal chip row, add vertical padding
  to the content and the same negative margin to the ScrollView.
- Leave enough gap between wrapped rows so the touch areas don't overlap.

## Toggle/switch component styling

House spec, taken from CalcEI's real toggle and applied to Mumet
(2026-12-20, `src/components/edit-controls.tsx`): 44×26 pill, 1px border, 3px
inset padding, 18px knob, one shared `ToggleSwitch` for the whole app.

- **Off needs its own colors.** Mumet's old switch reused the card-background
  white for the off track, so an off switch nearly vanished on a white card.
  Its fix is a dedicated `SwitchColors` constant: light `#E9EDED` track /
  `#6B7577` knob, dark `#263033` track / `#8C979A` knob.
- **On** is a soft-accent track, an accent border and a solid-accent knob.
- Position the knob with flexbox (`alignSelf: 'flex-end'` when on), not
  absolute `left` offsets that must be re-tuned whenever a size changes.

## Confirmation popup (themed, app-wide)

Started in Mumet (`ConfirmModal`), then Amankeun, then every alert in CalcEI
(89 call sites, `src/components/ConfirmModal.tsx`, merged 2026-12-23). Look: rounded card over a dimmed background,
bold title, grey message, one full-width filled confirm button and a plain
Cancel under it. The points below come from reading CalcEI's version, the
most complete one; they had not been confirmed on a device when written.

- **Imperative, not a hook per screen.** `AppAlert.alert(title, message,
  buttons, options)` keeps `Alert.alert`'s call shape, so migrating is a
  rename and plain utilities (an AI-consent check) can use it. It draws at
  most two buttons: check for any three-button alert before migrating.
- **Topmost window wins.** A Modal presented from underneath an open one
  never appears on iOS. Put one host at the root and one inside each
  Modal-based sheet/popup that can ask something; only the most recently
  mounted host draws.
- **iOS needs a gap between two Modals.** Opening one while another is still
  animating away can silently never show, so a request right after a close
  waits (~400ms in CalcEI). Android doesn't need it.
- **The lock screen.** A Modal opens in its own window, above an
  overlay-style lock screen. Without a guard, a Discard or Delete could be
  pressed while the app is locked. Hide the popup while locked; the exit
  prompt is the one deliberate exception.
- **Close first, then run the handler**, so a handler that asks again isn't
  closed by its own popup, and ignore taps once closed so Delete can't run
  twice during the fade-out.
- **Queue, don't replace.** A background notice (CuanDesk's failed offline
  sync) can fire while a question is on screen. Showing it immediately loses
  the question's answer, and a tap meant for one lands on the other. Keep one
  popup open at a time and show the next after it closes. CuanDesk's store
  (`src/lib/appAlert.ts`, 2026-12-23) does this; CalcEI's version replaces.
- **A small app can use a hook instead.** ByteUR
  (`src/components/confirm-modal.tsx`, 2026-12-23) has a `useConfirmModal()`
  hook that returns `confirm({...})` and a `modal` element the screen renders.
  That is enough while only components ask. Move to the
  imperative host once a plain utility, a background job or an open Modal
  needs to ask, or the app gets a lock screen.
- **Look for removals that don't look like a delete button.** Clearing
  ByteUR's data-limit field and leaving it deleted the saved limit with no
  question. Ask only when a saved value would be lost: an empty field that
  was never set, or a new number, saves without a prompt. Cancel must put the
  old value back in the field, not only skip the save.

## Tap the active tab to scroll to top

Tapping the bottom tab you are already on scrolls that screen to the top.

- The custom tab bar must emit `tabPress` on every tap, the focused tab
  included, and only skip the navigation.
- `ScrollView`/`FlatList` screens: `useScrollToTop(ref)` from `expo-router`.
  On RN 0.88 type a ScrollView ref as `useRef<ScrollViewInstance>(null)`
  (type exported by `react-native`); `useRef<ScrollView>` fails typecheck.
- If tab screens share a `Screen` wrapper that owns the ScrollView, call the
  hook inside the wrapper (Amankeun `src/components/Screen.tsx`).
- **FlashList v2 needs a wrapper.** The hook calls the ref's `scrollToTop()`
  with no arguments, so `animated` is never set, unlike the animated scroll
  a ScrollView gets. Pass a ref whose `scrollToTop` calls
  `scrollToTop({ animated: true })` (CuanDesk `use-list-scroll-to-top.ts`).
- A tab with several sections needs the hook on each section's list.
- Give a tab whose content fits today a `ScrollView` too. It then only
  scrolls on a small screen or with a large system font, where the content
  would otherwise be cut off (ByteUR Home, 2026-12-23).

## Secret/password input (show/hide eye)

CalcEI's password box, ported to Amankeun as one `SecretInput` (2026-12-20)
for backup passphrases and an item's secret fields.

- **Icon = current state, not the action**: open eye while the text is
  showing, slashed eye while hidden. Amankeun's detail screen had it the
  other way round from CalcEI until this port; use one rule across the app.
- Eye inside the box at the right end, no background, 18px, secondary text
  color, `hitSlop` 10, light haptic, its own show/hide accessibility labels.
- Set `autoCapitalize="none"` and `autoCorrect={false}`.
- **Vault-type apps**: hide again on screen blur and on AppState
  `inactive`/`background`, because auto-lock can be set to Never.

## Haptic feedback coverage

A vague "a lot of missing haptic feedback" complaint is hard to act on by
reading screens cold — this is a fast, reliable way to find the actual
gaps, confirmed on Amankeun, 2026-12-14.

- **Audit technique**: for each `.tsx` file, count `onPress={` occurrences
  against `Haptics.` call occurrences. Any file where `onPress` noticeably
  exceeds `Haptics` is a strong candidate for real gaps:
  ```bash
  for f in $(find app src -name "*.tsx"); do
    op=$(grep -o "onPress={" "$f" | wc -l)
    hp=$(grep -o "Haptics\." "$f" | wc -l)
    [ "$op" -gt 0 ] && echo "$f: onPress=$op haptics=$hp"
  done
  ```
  This found ~15 concrete gaps across Amankeun in minutes — a back
  button, chip selectors, attachment preview/remove/add, a lock button,
  sort/search-result/category-tile navigation — none of which would be
  obvious from a quick skim since each screen in isolation "has some
  haptics," just not on every interactive element.
- A low ratio isn't automatically a bug, though — **don't add a haptic to
  every flagged `onPress` without first checking whether this file
  already documents that one as deliberately omitted.** The clearest case:
  this doc's own "Picker/filter/sort popups" section documents backdrop-
  dismiss taps (the dimmed `Pressable` wrapping a centered popup/sheet) as
  intentionally silent — a dismiss-by-tapping-outside gesture isn't a
  deliberate choice the way picking a real option is. **Confirmed real
  near-mistake, Amankeun, 2026-12-14**: the grep above flagged every modal
  backdrop (the Auto-Lock picker, the iOS date-picker sheet, the attach-
  source sheet, two new ones) as "no haptic," and they were given one —
  directly contradicting this file's own already-documented convention,
  caught and reverted only because this file was being read again anyway
  while writing up the fix. A per-file ratio finds *candidates*; confirming
  each one is still a real gap (not an already-decided exception) is a
  separate, required step.

## Gradient/accent-color contrast — verify, don't eyeball

If the app has a "theme options with gradient variants" feature (selectable
accent gradients layered on top of the light/dark tokens, not replacing
them — keep these as a separate constant, e.g. `GradientVariants`, from the
base `Colors` light/dark tokens), **or the simpler flat/solid version** (a
Settings "Theme Color" picker with a handful of named solid-color presets,
e.g. Mumet — one selected hex drives `accent`/`onAccent`/tinted-background
tokens app-wide instead of each mode having one fixed pair): the same
contrast risks below apply either way, since the risk is "a user-selectable
accent reused as background/foreground/tint," not "the color happens to be
a gradient."

- **A gradient/accent color picked for visual appeal has no contrast
  guarantee against a fixed text color on either side of the pairing.**
  Confirmed on ByteUR: of 4 vivid gradient variants (8 color stops total,
  picked from standard Tailwind 400/500/600 swatches), **7 of 8 failed
  WCAG AA (4.5:1) for white text on top of them** — some failing even the
  lower 3:1 AA-large bar. Separately, using the *same* raw accent color as
  foreground text/icon color against the app's own neutral surface also
  failed AA for most variants in light mode (accent too light) and for one
  variant in dark mode (accent too dark against a dark surface) — the
  failure direction is opposite depending on which mode and which side of
  the pairing.
- **Always compute the actual contrast ratio** (a 10-line Python/Node
  script using the real WCAG relative-luminance formula) before shipping a
  white-text-on-gradient hero, a colored button fill, or a colored
  active-state label — a screenshot glance is not reliable enough to catch
  a 1.8:1 vs 4.5:1 difference, especially across 4+ variants × 2 schemes.
  **Confirmed again, Amankeun, 2026-12-14**: adding an 8-swatch flat Theme
  Color picker (ported from Mumet), every swatch's hex pair was hand-picked
  to "look reasonable" rather than computed, with one deliberately kept
  unchanged (`red`, matching the app's pre-existing accent) to avoid a
  visual regression. Running the actual script afterward (prompted by
  this very section, re-read while writing up an unrelated lesson) found
  that pre-existing, unchanged pair — white text on `#F87171` in dark
  mode — was **2.77:1**, a real AA failure on every dark-mode accent
  button's label (not something the new picker introduced, just newly
  measured). "Don't regress the existing look" and "don't ship an AA
  failure" aren't actually in tension here: fixed by changing only that
  one swatch's `onDark` to a dark red (`#450A0A`, 5.84:1) rather than
  touching the accent `dark` fill itself, so the picker's own preview
  swatch still shows the exact pre-existing color. The other 7 presets,
  picked fresh for this feature, all happened to clear AA anyway — this
  wasn't "most colors are fine so skip the script," it was sheer luck on
  7 out of 8 and a miss on the 8th.
- Two reusable fixes, both verified by computation on ByteUR
  (`src/utils/color.ts`):
  - **Darken toward black** before using a gradient/accent color as a
    *background* under fixed white text (hero cards, solid accent
    buttons). ~45% darkening cleared AA across all 4 variants with margin.
  - **Blend toward the scheme's own `colors.text`** before using a raw
    accent color as *foreground* text/icon color against a neutral surface
    (e.g. an active tab's colored label). Also ~45% blend cleared AA in
    both light and dark, because blending toward the already-guaranteed-
    readable text color fixes the "too light" and "too dark" failure
    directions at once, unlike a flat darken which only fixes one.
  - Apply either fix **at the point of use**, not by globally altering the
    stored gradient value — a color-picker/swatch UI (e.g. a Settings
    screen's theme picker) still needs to show the *true*, undarkened
    color so the user can see what they're actually selecting.
- **The two fixes above don't compose safely into a third context: a
  "selected row" in a picker/menu list.** A common shortcut for marking the
  active option in a choice list (Period/Sort-by/filter popups) is a
  translucent tinted background behind the row, colored text on top. If
  that tint is built by taking the alpha-tinted *foreground* text color
  itself (the already-"blend toward `colors.text`" accent, verified safe
  for text-on-plain-surface) and using it as the row's own background too,
  the text and its backdrop converge toward the same hue/luminance — each
  half individually passed its own original contrast check, but the
  *combination* didn't. **Confirmed real bug, ByteUR, 2026-12-07**: two
  separate "active option" rows built this way (a Period-type popup and a
  Sort-by popup, same construction independently) measured as low as
  **4.05:1 and 4.40:1 in dark mode** (muted "midnight"/"nebula" variants) —
  below the 4.5:1 AA floor, confirmed by computing all 10 gradient variants
  × both themes, not eyeballed from one screenshot. **Fix**: a selected
  *row* in a list (as opposed to colored text sitting on the screen's own
  neutral surface) should use the same **solid darken-toward-black fill +
  fixed white text** treatment as a solid accent button/chip, not a
  translucent self-tinted background — verified worst case 6.99:1 across
  all 10 variants after switching. **How to apply**: grep for
  `backgroundColor: \`${accentColor}XX\`` (or any hex-alpha template
  literal) paired with a sibling `color: accentColor` using the *same*
  variable for both — that pairing is the signature of this bug, and it
  tends to get copy-pasted to a second picker in the same app before
  anyone notices (both ByteUR instances were separate, independently
  written components with the identical shape).

**Text dimmed with `opacity` needs the same check** (ByteUR, 2026-12-24).
Compute the blended color against the background in both themes: body text at
0.5 passed in dark mode (5.1:1) but failed in light mode (3.5:1); 0.6 passed
in both.

## Gradient/color swatch grids — layout gotchas, not just contrast

If the app has a selectable swatch grid (a list of named gradient/color
options, e.g. a theme picker):

- **Fixed-width columns, not content-sized ones.** A `flexWrap` row where
  each item's width comes from its own content (a circle + a label under
  it) goes ragged as soon as labels differ in length ("Midnight"/
  "Electric" vs "Mint") — items stop lining up into real columns. Give
  each item a fixed percentage width (e.g. `22%` for a 4-column grid)
  instead of letting content size it.
- **Per-item margin, not `justifyContent: 'space-between'`, for a grid
  that can have a partial last row.** `space-between` spreads a short
  last row's items to the far left and right edges instead of keeping
  them packed together (2 items in a 4-column grid end up at opposite
  corners, not next to each other). Use a per-item `marginRight` that's
  skipped on the last column of each row (`(index + 1) % columns === 0`)
  instead — this keeps any row, full or partial, packed left-to-right.
- **A border on a `LinearGradient` ignores its own `borderRadius` on
  Android** — the gradient fill clips to the radius fine, but the border
  stroke renders as a square regardless of the radius set. A "selected"
  ring around a circular gradient swatch needs a *separate* plain `View`
  wrapping an unbordered gradient circle, not a border applied directly to
  the `LinearGradient`. Keep the ring's `borderWidth` constant and only
  toggle its `borderColor` (transparent vs. visible) — toggling the width
  itself shifts the swatch's size/position when selection changes.
- **This `LinearGradient`-border bug is gradient-specific.** A flat/solid
  swatch (a plain colored circle, no gradient fill) can take its selection
  ring as an ordinary `border` directly on the circle itself — no wrapper
  view or constant-width/toggle-color workaround needed, since a plain
  `View`'s border always respects its own `borderRadius` on both platforms.

## App icon, logo & splash assets

Pulled from building ByteUR's logomark from scratch (2026-11-19, see
`project_byteur_app.md` in memory for the full session). Generalizes beyond
that one app to any new app's first real icon/splash pass.

- **Design the mark as a single-stroke, `currentColor`, `fill="none"`
  SVG on a 100×100 viewBox** (same convention as CalcEI's and CuanDesk's
  logomarks) — not a raster drawing. This is the one true source: every
  platform asset (app icon, Android adaptive-icon layers, favicon, splash)
  gets *rendered from* this SVG at the right size/scale/background, never
  drawn separately per asset. Persist the master SVG plus the exact
  per-asset SVGs used to render each PNG under the app's own
  `docs/branding/` — never leave them only in a scratch/tmp dir. If the
  app also renders the mark small in-app (a header, an About row), build a
  matching `react-native-svg` component (`LogoMark.tsx`) hardcoding the
  identical path/circle geometry, not a second hand-redrawn version.
- **No `cairosvg` available in this environment — use Inkscape's CLI
  instead** (`inkscape in.svg --export-type=png --export-filename=out.png
  --export-width=W --export-height=H`), confirmed working (1.4.4). The
  snap-packaged Inkscape **cannot read paths under `/tmp/...` (including
  the scratchpad dir)** — write/read SVGs under a real project directory
  (e.g. the app's own `docs/branding/`) instead, or the export silently
  fails with "file doesn't exist" even though the file is right there.
- **A transparent PNG with a white/light mark renders as a blank white
  square in most image-preview tools** (including this tool's own Read),
  since the preview composites the transparent background onto white —
  easy to misdiagnose as "the render is broken." Always composite the
  transparent PNG onto a dark/colored background before judging whether
  the mark actually came out right (quick PIL: `Image.new('RGBA', size,
  (20,20,30,255)).alpha_composite(the_png)`).
- **Verify an Android adaptive-icon foreground doesn't get clipped by
  simulating the mask, don't just eyeball the safe-zone percentage.**
  Composite the foreground layer over the background layer, then paste
  that through a circular PIL mask the same size as the canvas (`ImageDraw
  .ellipse` filled white) onto a solid canvas — this is a cheap, reliable
  stand-in for Android's real adaptive-icon crop and catches a mark that's
  scaled too large (or off-center) before a real device/build would.
- **To replicate an existing app's splash-screen composition (not just
  "make something similar") — measure its actual asset, don't eyeball
  it.** Load the reference PNG, diff every pixel against its corner
  (background) color with `numpy`, and get the bounding box of everything
  above a small threshold; split into separate clusters (e.g. the mark vs.
  the wordmark) by finding the vertical gap in content rows. This gives
  exact bbox width/height/position/centering to match — reproduce the new
  app's version by scaling its own mark/text to the **same height** at the
  **same vertical position**, both horizontally centered the same way
  (matching width directly isn't meaningful when the two marks have
  different native aspect ratios — match by height, let width follow).
  A full "splash image" (background baked in, not just an icon composited
  onto a configured `backgroundColor` at runtime) needs `expo-splash
  -screen`'s `imageWidth` set to the image's own *display* width (e.g.
  CalcEI's 240), not an icon-sized value like 76 — the image already
  contains its background, so it's shown closer to native size, not
  scaled down to icon-width and padded.
- **Don't try to "extend" the native splash with a JS-rendered cover
  (gradient, animated reveal, etc.) layered on after it — it reads as two
  splashes flashing, not one, even once colors and icon/text size are
  matched.** Android's native splash API (12+) is architecturally
  icon-on-flat-background only (confirmed via `expo-splash-screen`'s own
  Android plugin source and a real `expo prebuild` dry-run: a `resizeMode:
  "cover"` attempt still got shrunk into a small centered icon square — no
  config gets a true full-bleed image natively). ByteUR tried color-matching
  the JS cover's flat start-frame to the native splash's exact
  `backgroundColor`, sizing its icon/wordmark to the native image's real
  measured proportions (not an unused abandoned-mockup's), and blooming the
  gradient in only after the instant native→JS handoff — still read as two
  splashes to the user, because the hard instant cut between "definitely
  flat" and "definitely has a gradient" is itself the tell, independent of
  how well-matched the two layers are. Reverted to the native splash alone
  (just `backgroundColor` + icon in `app.json`, `SplashScreen
  .preventAutoHideAsync()` + `hideAsync()` once fonts load, no `duration`
  override so the library's own default ~400ms native fade plays) once the
  user said so directly. **If a brand genuinely needs a full-bleed gradient
  moment at launch, that's an in-app first-screen treatment (an animated
  hero on the landing/home screen itself), not a splash-replacement cover** —
  don't reach for a JS splash cover as the way to get one.
- **The Play Store listing icon needs its own dedicated, separate asset —
  don't assume the adaptive icon (or the app's general-purpose `icon.png`)
  is good enough, even though Play Store will happily derive a preview
  from it if nothing else was uploaded.** Confirmed real case: ByteUR's
  Play Store app-detail page showed its logomark reading as a small blob
  in a lot of empty gradient — the user's own words were "looks too
  small." Root cause: the adaptive-icon foreground (and the `icon.png`
  built to match it) is *deliberately* scaled conservatively to survive
  Android's safe-zone cropping (a launcher may mask to a circle, squircle
  or teardrop, varies by OEM/launcher) — correct for the home screen,
  wrong for Play Store's own listing icon, which always applies one fixed
  rounded-square crop and needs no such padding. The fix is a completely
  separate 512×512, fully-opaque (no alpha — Play Console's own upload
  requirement) PNG, generated from the same master SVG but rescaled much
  larger, uploaded manually (Play Console → Store presence → Main store
  listing → App icon) — it's never wired into the app build, so don't
  expect it to be referenced anywhere in code. **Don't guess the right
  scale** — if a sibling app already has one (check for a second icon
  file alongside the adaptive-icon assets, e.g. `icon-512px.png`,
  unreferenced in its own codebase too), measure its real glyph-to-canvas
  fraction (same numpy-bounding-box-vs-background-color technique as
  matching a splash composition) and target that proportion, adjusting for
  this app's own mark's aspect ratio if it isn't roughly square (ByteUR's
  wide, landscape-shaped mark needed a different width/height fill ratio
  than CalcEI's taller one to read as equally "confident" rather than
  literally identical percentages).
- **A brand-new Expo app (`create-expo-app` scaffold) ships default
  `react-logo*.png`/`expo-logo.png`/`expo-badge*.png`/`logo-glow.png`/
  `tutorial-web.png` placeholder images, plus (on recent SDKs) an
  `assets/expo.icon/` Icon Composer bundle wired via `ios.icon` in
  `app.json`.** None of these are real app branding — grep the whole app
  for each filename before deleting (confirm zero references), then
  delete the unused ones as part of the app's first real icon pass, not
  left to linger indefinitely. If removing one empties out its parent
  `app.json` key entirely (e.g. `ios: { "icon": "..." }` on an
  Android-only app), remove the now-empty key too rather than leaving a
  dangling `{}`.
- **A Settings/About section showing the app's name + live version reads
  it from the platform config at runtime (`Constants.expoConfig?.version`
  via `expo-constants`), never a hardcoded string** — otherwise it silently
  drifts out of sync the next time `app.json`'s `version` is bumped.
- **A dependency added to one sibling app (e.g. `react-native-svg` already
  in CalcEI) is NOT available in another app in the same family** — each
  Expo app under `~/<app>/frontend/` has its own `package.json`/
  `node_modules`; there's no shared/hoisted install across sibling repos.
  Confirm via `grep` in the target app's own `package.json` before assuming
  a cross-app precedent means it's already installed, and install it there
  with `npx expo install <pkg>` (resolves the SDK-compatible version) —
  never copy `node_modules` by hand.
- **Reusing a logomark whose stroke content doesn't fill its own declared
  viewBox (e.g. a grounded dot with arcs fanning upward over only the top
  half) in a *live inline `<svg>`* — not a pre-rendered PNG — needs the
  `viewBox` cropped to the glyph's real bounds before sizing it, or it
  renders visibly smaller than intended.** This is the inline-SVG sibling
  of the "measure the real glyph-to-canvas fraction" PNG-rendering gotcha
  above — same root cause, different pipeline: ByteUR's `logomark.svg`
  (3 half-circle arcs + a dot, see `project_byteur_store_screenshots
  _template.md` in memory) only occupies roughly the top 55% of its
  nominal 100×100 viewBox; sizing an `<img>`/`<svg>` to a square box using
  that nominal viewBox wastes the empty half and reads as half the size
  it should. Fix: crop the `viewBox` to the content's true bounding box
  (compute from the known circle centers/radii/stroke-width, or measure)
  before setting width/height — then scale by the dimension that matters
  (usually height, to match a reference mark) and let the other dimension
  follow the content's real aspect ratio, which may not be square.
- **When duplicating a real app's store-screenshot/feature-graphic
  template (a Claude-Artifacts Design-type canvas) for a new app before
  real screenshots exist, the "no screenshot yet" placeholder must still
  be a real `<img>` element, not a text-label `<div>`** — even though a
  bracketed text placeholder (`[Home — Live Usage]`) is the right call
  per this skill's own "missing facts become placeholders" rule. A canvas
  only offers its built-in click-to-replace image-upload affordance on an
  actual `<img>`; a styled div with placeholder text has nothing for that
  UI to attach to, so the user has no way to drop their real screenshot
  in. Fix: generate and upload one generic placeholder PNG (e.g. a dashed
  border + "Replace with your screenshot" baked into the image itself)
  and point every board's `<img src>` at it — the placeholder is real
  pixels, but the element is a genuine image the canvas can swap.
- **Once the user uploads their own screenshots into a store-screenshot
  canvas, fetch and actually view every uploaded image (`list_assets` +
  `read_asset`, matched against each board's `<img src>` blob id) before
  writing or rewriting any marketing copy — never assume an image landed
  in the slot its filename/semantic label implies.** Confirmed real case:
  ByteUR's user uploaded 6 screens' worth of screenshots, but 3 of them
  landed in different slots than the plan — the board named/planned as
  "Per-App Usage" actually showed a Settings/theme-picker screenshot, the
  board planned as "Background Alert" showed the real Per-App Usage list,
  and "Settings" showed an Export-data popup. Headlines written against
  the *planned* content instead of the *actual* image would have read as
  wrong/confusing next to their real screenshot. Fix: write copy to match
  what's actually visible in each slot's image, and retitle the board
  itself if its original semantic name no longer matches (don't leave a
  board labeled "Per-App Usage" showing a Settings screenshot just
  because that was the original plan).
- **A translated headline that's split across a fixed number of `<br>`
  lines in a fixed-width box can silently wrap to one more line than its
  source-language counterpart, even when it carries the same meaning** —
  Indonesian phrasing commonly runs longer than the equivalent English
  (e.g. `"Light or dark, your call."` vs `"Terang atau gelap, pilihan
  Anda."`), and a line that fits in English can overflow its own `<br>`
  segment in another language, adding a visible 3rd line while every
  sibling board still shows 2. This is easy to miss since nothing errors
  — it only shows up as a layout inconsistency when screenshotted next to
  other boards. Fix: shorten the translated line (drop a redundant word,
  don't just mirror the English word order) rather than shrinking the
  font or widening the box, and visually compare multi-line headlines
  across languages before calling a batch of them done, not just
  proof-reading each language's text in isolation.
- **A pictogram's identifying detail is a specific shape feature, not "the
  general silhouette" — check the mark actually reads as the intended
  object, not an adjacent one that shares the same base shapes.** Building
  Amankeun's "Aman Key" logomark concept (2026-12-12): a ring (bow) + a
  single tapering diagonal line read, to the user, as a magnifying glass —
  the universal search pictogram — not a key, even though "circle + handle"
  is conceptually a reasonable key abstraction. The missing piece was the
  **perpendicular teeth at the shaft's end** — a magnifying glass has none;
  that's the one feature that actually distinguishes the two silhouettes,
  and skipping it (as a single thin diagonal notch too subtle to register)
  left the mark ambiguous. Fix: two short strokes perpendicular to the
  shaft near its tip, clearly separate from the shaft's own line. General
  rule: before finalizing any simple-geometry pictogram (key, lock, magnifying
  glass, scissors, etc.), name the one or two features that make it THAT
  object and not a visually-similar neighbor, and verify the SVG actually
  includes them clearly — don't assume "ring + line" or "two circles" reads
  correctly just because it's conceptually the right abstraction.
- **When the locked mark is wired into the app's OWN UI (a lock-screen hero
  icon, an About row) — not just exported as the app-icon PNG — it still
  renders in its real app-icon colors (solid accent background, white
  mark), never blended into whatever soft-tint icon-chip convention the
  app's ordinary category/action icons use.** Caught on Amankeun
  (2026-12-12): the "A — Lock" mark was first wired into the Lock Screen's
  hero tile and Settings' About row using the same translucent-accent-tint-
  background + accent-colored-stroke formula every category tile in the
  app already uses — visually consistent with its neighbors, but the user
  explicitly wanted "the original, red background with white logo" on both
  placements, meaning the mark should look like the real app icon wherever
  it appears as a brand mark, not like a regular functional icon that
  merely happens to share its geometry. **Standing rule: a brand mark
  placed inline in the UI and a functional icon that reuses the same
  silhouette are two different things, styled two different ways — the
  brand placement always gets the real app-icon treatment (solid color
  background + white mark), a functional icon gets the app's normal
  icon-chip convention. Don't assume "matches its neighbors" is the right
  call just because it looks tidier; default to the real icon colors for an
  explicit brand placement.**
- **An in-app brand-mark tile (lock-screen hero icon, About row) isn't
  subject to Android's adaptive-icon safe-zone crop, so don't pad it like
  one — default the glyph to roughly 60-65% of the tile's size, not the
  ~45% that's correct for an actual exported adaptive-icon asset.** Caught
  on Amankeun (2026-12-12): the "A — Lock" mark was first wired into the
  Lock Screen's 88px hero tile at 40px (45% fill) — a conservative ratio
  carried over out of habit from adaptive-icon padding conventions — and
  the user flagged it as "too small, so the proportion is not good." Fixed
  by rendering the mark at ~60-65% of the tile's own size instead (56px in
  an 88px tile; 24px in a 36px tile for the smaller About-row placement,
  same ratio). This is a plain centered `<div>`, not an OS-masked launcher
  icon, so there's no cropping risk to pad against — a confident, larger
  fill reads as a proper logomark placement; the smaller adaptive-icon-safe
  ratio just looks under-filled and accidental here.
- **Don't use the brand mark as the glyph for an icon-only tappable action
  button, even when the mark happens to depict the same real-world object
  the action performs — use a plain, universally-recognizable icon
  instead.** Caught on Amankeun (2026-12-13→14): Home's header "lock the
  vault now" button was changed from a generic padlock glyph to the real
  "A — Lock" brand mark (the app's own logomark happens to BE a stylized
  lock, so this looked like a natural fit). After a real build reached a
  real user, the user reported back: "I think we don't need that [logo],
  because users didn't know that logo is for lock." A stylized/abstract
  brand mark reads as a logo, not as an affordance — even one whose
  silhouette is literally a lock — because its styling (the letter-A
  integration, the brand color treatment) buries the universal cue a
  plain padlock icon carries on sight. Fixed by swapping it back to the
  app's own plain stroke-padlock icon (the same glyph already used
  elsewhere for this exact action, e.g. a bottom-nav tab icon), restyled
  with the ordinary functional icon-chip convention (soft-tint background
  + accent-colored icon), not the brand-placement treatment from the rule
  above. **Standing rule: reserve the brand mark for places that exist
  specifically to show the brand (app icon, splash, About row, lock
  screen hero) — never as the icon for an ordinary tappable action, even
  a thematically on-brand one. If unsure, default to the plain/universal
  icon and add the brand mark elsewhere instead.**

## "Like app X" complaints: check for a missing feature, not just a style diff

A user comparing one app to a sibling ("no theme color options like
Mumet, please check on Mumet", "there's no Use Biometrics option in
Settings like X has") can mean a whole feature is missing, not that an
existing one looks slightly off. Confirmed on Amankeun, 2026-12-14, with
two separate issues of this shape in the same feedback batch:

- **"No theme color options like Mumet"** turned out to mean Amankeun had
  no accent-color picker subsystem at all (no `AccentColors` palette, no
  `accentColor` state/persistence, no derived `onAccent` contrast token) —
  not that an existing picker rendered wrong. Implementing it meant
  porting Mumet's whole `ThemeContext`/`colors.ts` pattern (see this doc's
  "Gradient/accent-color contrast" section for the palette itself), plus
  retrofitting every hardcoded `'#FFFFFF'` button/chip text color already
  in the app to `colors.onAccent` instead — a much bigger unit of work
  than "add a picker row."
- **"No Use Biometrics option in Settings"** (reported for the case where
  biometrics were declined during fresh-install setup) turned out to mean
  there was genuinely no way to ever turn it on later — not a Settings
  row that existed but was hidden/mis-labeled. Building it required a new
  PIN-confirmation flow (re-deriving the app's real encryption key via the
  user's PIN, since the key isn't kept in memory after unlock) — not a
  simple toggle, because this app's biometric unlock is wired to real
  encryption, unlike a simpler boolean app-lock gate. See
  [[feedback_update_paywall_copy_on_new_features]] for the same shape of
  lesson applied to a different domain (pricing/gating) — "trace what's
  actually there before assuming the fix is small."
- **How to apply**: before estimating or starting work on a "like app X"
  complaint, open the referenced sibling app's actual implementation in
  full (not just a screenshot comparison) to see whether the gap is a
  missing subsystem (new context/state, persistence, a whole settings
  section, new i18n keys) or a genuine visual/style mismatch on an
  otherwise-equivalent existing feature. Also check [[project_amankeun_app]]
  and this file's own dated entries for prior "we already fixed this
  elsewhere, just port it" cases — an ambiguous "like we did before"
  complaint is often resolvable by finding the earlier dated fix here
  rather than asking the user what they mean.

## How to use this for a new project

0. Copy the rules that apply into a one-page, pass or fail `ui-standard.md` in
   the app's plan **before drawing the mockup**, and check every board against
   it: error, unreachable, loading and empty states, the exit and discard
   popups, tap areas, and the sibling apps' real code for popups and Settings.
   Each milestone with screens stays open until its screens pass it on a phone.
   (2026-12-24: a finished, critiqued mockup still had eight gaps
   against rules already written here, because the plan only pointed to the
   long files.)
1. Pick and wire up the font first (see above) — do this before writing
   any real screen, not as a later pass.
2. Write the light/dark `Colors` token set with the base/elevated surface
   split from day one, verify contrast by computation, then build the
   gradient-variant layer (if the app has one) on top, kept separate.
3. Build the tab bar shell using one of the two house styles (or the
   native one, decided deliberately) before building individual screens.
4. Build the two press-feedback primitives (`PressScale`/`PressDim`)
   before building individual screens' buttons — decide scale vs dim per
   element using the rule above (and the ~15-20-cell grid cutoff), not ad
   hoc per screen as they're built.
5. Scaffold every screen with the same template from the start: a fixed
   header (title + bottom divider) above a real `ScrollView`, never a
   plain `SafeAreaView` + `flex: 1` View — even for a screen that's
   currently just a placeholder.
6. Any time a gradient/accent color meets a fixed text color — in either
   direction — run the contrast check before shipping it, not after a user
   reports it looking washed out.
7. Design the real app icon/logomark early (not left as the default
   scaffold icon until launch) using the single-source-SVG pipeline above,
   delete the scaffold's placeholder logo files once confirmed unused, and
   wire a Settings/About row off the live app version if the app has a
   Settings screen at all.
8. Port the two native config plugins (120Hz high-refresh-rate, faster
   modal-slide transition — see `project_native_plugins_checklist.md` in
   memory) as part of this same foundation pass, not an afterthought
   raised only once asked about directly. Confirmed real gap, Amankeun,
   2026-12-13: an entire app's worth of milestones shipped with neither
   plugin and no `plugins/` directory at all, only caught when the user
   asked "have you covered plugin, transition, animation" after an
   earlier UI-standard review that hadn't checked this file either.
   Verify each plugin actually took effect with a throwaway `expo
   prebuild` (confirm the Kotlin injection / resource-file writes, then
   delete the generated native folder again — it's gitignored and
   CNG-regenerated, not meant to persist by hand) before moving on.
9. If the app has a lock/PIN-entry screen, a sort/filter/period picker,
   or a screen with a primary "add new item" action, build them against
   this file's own "Lock/PIN-entry screen layout", "Picker/filter/sort
   popups" and "Primary add ("+") action placement" sections above from
   the start — all three were written specifically because an app
   (Amankeun) built these shapes fresh, independently, without checking
   this file first, and needed a second pass to match the
   already-established pattern.
10. Build any Settings-style grouped-section screen against this file's
    "Section/settings cards: icon + left-accent-stripe" section above from
    the start (icon + title row, left accent stripe, two-layer shadow/
    overflow split) — it's the current house standard (ByteUR), not the
    older plain-card convention some earlier apps still carry.
