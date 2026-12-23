# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/). Releases are git tags (`vX.Y.Z`); install one with `bun add github:Radwan-Albahrani/liquid-glass-ui#vX.Y.Z`.

## [0.3.7] - 2026-12-23

### Fixed

- On an iPhone, a swipe on the page right after a `Sheet` was swiped down pulled the sheet back up: UI SDK keeps the
  sheet open there until it is 120px below the screen, and iOS glides through that stretch slowly. The sheet now closes
  as soon as it is off the screen and nobody holds it.

## [0.3.6] - 2026-12-07

### Fixed

- A tab bar, a segmented control or a row of tabs chose the tab nearest wherever a drag ended, even after the finger
  had left it: a thumb swiping up from a phone's corner to scroll chose the last tab. A press that sets off up or down
  past 6px, or leaves the control by more than 24px, now chooses nothing, and the selection settles back. A tap and a
  slide along the control still choose.

## [0.3.5] - 2026-12-06

### Added

- `SwipeRow` takes `hover={false}` (and `Row` takes `swipe.hover: false`) for a row that shows a mouse its own
  controls for its swipe actions: a hover then leaves the row as it is, instead of laying the actions over its end. A
  key and a screen reader still reach them.

### Fixed

- A swipe action clicked with a mouse stayed over the row's end after the mouse left, held open by the button's
  focus. Only a key's focus shows the actions now.

## [0.3.4] - 2026-12-06

### Added

- An open menu carries `data-settled` on its `role="menu"` element once it has finished growing or morphing out of
  its trigger, and loses it as soon as it starts to close, so a test can wait for a still menu before it taps an
  item.

### Fixed

- A menu opened again while it was still morphing back into its button stayed open but invisible: its glass kept
  running back in. It now comes back out of the button.

## [0.3.3] - 2026-12-06

### Fixed

- A tap on an item of a chip's menu, while the page's first press was still bringing Glisse in, could be lost: the
  chip rehearses its first lift on a copy of itself, and the copy took the chip's CSS anchor name with its inline
  style, so the open menu followed the copy and jumped back when the tap's press took the copy away, letting the
  release land on the row underneath. The copy now carries no anchor name, and the menu stays on its chip.

## [0.3.2] - 2026-12-06

### Added

- `FullSheet`: a compose screen as Linear's and Mail's are. On a phone it fills the visible part of the screen (the
  keyboard's top is its foot), with a gray close circle, a centre (the context, such as a board) and an action (send)
  in its bar; on a desktop it is a centred dialog. Escape and the circle close it, and a field the keyboard covers is
  brought back into view. `FullSheetDock` keeps a row of chips and keys on its foot, and `ScrollRow` is a row of chips
  that scrolls sideways under a thumb (or wraps, given `wrap`).

## [0.3.1] - 2026-12-06

### Fixed

- A toast with an action keeps its text readable on a narrow screen: the action drops under the text instead of
  squeezing it into a column one word wide.

## [0.3.0] - 2026-12-06

### Added

- A design system: `DESIGN.md` sets the foundations (colour roles, type scale, a 4-pt spacing scale, radii, glass
  levels, motion, layers, the breakpoint, touch targets), when to use each component, and the patterns that keep an
  app consistent (row or card, one primary action, a text budget, controls at the end of their row, the four states
  of a list, copy).
- Tokens: `size` (touch target, row heights, tile, avatar, row inset; denser on a desktop), `type` (the type scale by
  role), `duration` (quick, base, slow; 0 under reduced motion), `layer` (z-order), `space.giant`, `radius.tile`,
  `media.clear` (reduced transparency), and the colours `okFill`, `warnFill`, `infoFill`, `tileFill`, `separator`.
- Grouped lists: `Group` (header, list, footnote), `GroupHeader`, `Footnote`, `Tile`, and `Row` rebuilt as an inset
  grouped row (leading tile, title over one detail line, a value, control or chevron at the end, `action` and
  `destructive` variants, `loading`, `wrap`) with `swipe` shortcuts (`SwipeRow`: spring-settled, one open at a time,
  hidden from assistive technology, since the same action must exist elsewhere). `SwitchRow` is a switch named by its
  row.
- `Status` (a dot and a word; `toned`, `live`), a capsule `Count` with a label, `Spinner`, `SkeletonRows`,
  `EmptyState`.
- `Button` variants `gray` and `destructive`, and `loading` (a spinner over the kept label; still named, `aria-busy`).
- `CommandPalette` (`PaletteGroup`, `PaletteItem`): search and actions in one solid dialog.
- `SplitView`: a list and its open item side by side from 900 px, one at a time below.
- `KeyboardToolbar` and `useKeyboardUp`: a glass toolbar that rides on the on-screen keyboard (or always shows), and
  follows a sheet springing in until it rests.
- Icons: chat, terminal, folder, globe, link, bolt, pause, play, restart, key, board, hash, person, edit, send, undo,
  sparkle, shield, server, command, branch, keyboardDown; `isIconName` tells a kit glyph from a name in data.
- `Sheet` and `Toaster` take `material="solid"`, for sheets and toasts that cover glass (glass is never stacked).
- Catalogue entries: grouped lists, states and feedback, command palette, split view. Tests: `parts.test.tsx`.
- `Board` and `BoardColumn`: columns of cards dragged between columns, with `useLaidWhenIdle` (cards laid out a few a
  frame while the page is idle and still), `useLaidOnce` and `revealRow`.
- `Sortable` and `SortHandle`: a list put in order by a drag on its grip, or by Space, the arrows and Space again, each
  move read out.
- `Suggest` and `caretPoint`: suggestions under the caret of a field that keeps the focus (an @mention), as the
  field's combobox list.
- Icons: calendar, grip, at, list, checklist, code, quote, eye, smile, copy, tag, lock, external.
- `Row` takes an `accessory`: a control at the very end that stays outside the row's press target (the ••• of a row
  that opens something), so a pressable row never nests one button in another.
- `FoldingGroup`: a `Group` whose header folds its rows away (a chevron, the header and a count), its state held by
  the app so it can remember it; the rows slide shut.
- `SwipeRow` gives a key, a mouse and a screen reader the same actions as buttons: out of sight until the row is
  focused or hovered. Tests: `board.test.tsx`.

### Changed

- `ScrollEdge` is one masked backdrop blur over a wash instead of five stacked blurs (1 to 16 px), takes
  `blur={false}` for a wash alone, drops the blur under reduced transparency, and writes its opacity only when it
  changes. On an app's phone pages this took the edges from 5 to 10 blurred bands on screen to 1 (top) and none
  (bottom).
- The large title follows the type scale: 34 on a phone, 28 on a desktop.
- A row's value gives way to its label: at most 34% of the viewport, ellipsized.
- Glisse loads in two parts. Glass at rest (frost and rim) is there from the first frame; the engine that bends and
  moves it (lenses, the drawn bend, presses and rehearsals, about 30 kB gzip) loads on the page's first press, key,
  wheel or scroll, or when an app calls `loadGlass()`. New in `glisse`: `useBend`, `useGlassPress`, `whenEngine`,
  `engine`, `loadEngine`. Tests: `load.test.tsx`.
- `SwitchRow` lives in its own module, so a page of plain rows doesn't load the switch.

### Fixed

- `TopBar` keeps room for its leading and trailing buttons on a narrow phone (a back button and two actions at
  320 px): the centred title is cut short instead of the actions spilling past the screen's edge.
- `Progress` cuts a long label short instead of running it into the percentage.
- A tap right after a `Sheet`, `Dialog`, `AlertDialog` or `CommandPalette` starts closing reaches the page: UI SDK
  swallowed a press inside a closing backdrop's box, so in WebKit and Chromium a quick second tap (Cancel, then the
  button behind) did nothing. A closing backdrop is now an empty box whose dim is a shadow round it.

## [0.2.9] - 2026-12-05

### Fixed

- A sheet gives the page its taps from the moment it starts to close: a tap on the page while the sheet still slides away lands on the first try. On touch screens UI SDK makes the sheet's full-screen host a scroller that took every tap until the sheet was gone (it now lets them through once it's closing), and took a tap inside the backdrop of a sheet still leaving as meant for the backdrop (the dim is now drawn, while it fades, as a shadow round an empty box, the same to see). `e2e/sheet-close.mjs` checks it in Chromium on a touch screen and in WebKit; before, both failed.
- An open menu the page moves stays shown. Its card renders where the menu is, so a list reordered around a row whose menu was open (a dropped item settling into place, an update arriving) moved the card with it, and the browser takes a moved popover out of the top layer without a word to UI SDK: the menu stayed open with nothing on screen, and a right-click on its area did nothing until a press somewhere else closed it. While a menu is open its card now goes back up when it's moved, and the focus it had inside goes back to it. `e2e/menu-move.mjs` moves an open context menu and an open button menu in Chromium and WebKit and checks each is still shown, keeps its keys, closes, and opens again; without the fix it fails.

### Changed

- Glass over content that holds an open sheet or dialog (a popover: drawn in the top layer, over the page) no longer takes the sheet as part of what's under it: drawn glass (WebKit, as on an iPhone) surveyed the sheet into its picture of the page, measured every piece again each frame while the sheet moved, and painted the page again under the glass, so a sheet opening or closing redrew the page behind the glass every frame. Measured on an app page with glass over it and a sheet of switches, as an iPhone in Chromium with a 4× slowed CPU (a loaded machine, so the shape matters more than the numbers): per open and close of a sheet, 34 to 51 paints of the page into the glass's picture and 5 to 8 texture uploads → none; a close took 1.7 to 2.2 s at 3 to 4 fps → 0.8 to 1.1 s at 13 to 31 fps.

## [0.2.8] - 2026-12-05

### Changed

- Glass and controls told that marked content changed (came, went, or grew) find the content behind them from one read of the page's marks, and what's seen of each mark is measured once for all of them, as glass asked each frame already was: before, each control searched under every element around it, up to the body. The same content is found for every control: compared old against new over every element of the catalogue, the demo and five harness pages, at three scroll positions, in Chromium (desktop and as an iPhone) and WebKit, 12,341 lookups, no difference.
- Measured with 116 controls each told of one backdrop change, Chromium with a 4× slowed CPU, median of five: 55 → 4.5 ms on the catalogue, 100 → 4.4 ms with 1,000 cards added; WebKit 29 → 1 ms and 37 → 1 ms. Scrolling the catalogue while it grows eight times (1440 px, 4×, median of three), script time in the lookups 266 → 36 ms and in all script 492 → 275 ms. Screenshots of the catalogue at 390 and 1440 px, light and dark, and of a held press, are byte-identical.

### Fixed

- The hidden copy a control's first press is drawn on ahead (Glisse's rehearsal) keeps no `aria-label`, `aria-labelledby`, `aria-describedby` or `title` values, on it or inside it: a page or a test that looked a control up by its label, as `[aria-label="Sections"]`, could find two while a copy was there. They're emptied rather than taken off, so styles that ask only whether there is a label lay the copy out as the control.
- `e2e/idle.mjs` waits, after its scroll, for controls brought near to ready their first press and for the page's frames to stop, before it measures the page at rest: in software-drawn WebKit those last frames could run into the measurement.

## [0.2.7] - 2026-12-04

### Changed

- A control's first press, lift or switch drawn ahead on a hidden copy (Glisse's rehearsal) is no longer drawn again when the marked backdrop only changes size, as a page whose cards grow in as they scroll into view: it's drawn again only when what it's drawn as changes (the control's class, theme, lens height or scale, the marked content behind it, or the bend being turned off or on, now part of a control's kind). Marked content coming or going re-checks each control the same way.
- Rehearsals wait until their control is within a screen of being seen, and until the page hasn't been scrolled for 0.6 s (as after a press, at most 4 s); each of a rehearsal's 20 steps takes the next frame after the page has a moment to spare (`requestIdleCallback`; the next frame where there is none, as in Safari). What's drawn is unchanged: screenshots of a first press, mid-press and held, in light and dark, match.
- Measured on the production build of the catalogue, Chromium at 1440 px with a 4× slowed CPU, before → after (median of four): scrolling for 14 s while the page grows three cards at a time every 3.5 s, dropped frames 65 → 20 and main-thread time 80 → 31%, with 41 → 4 rehearsals during the scroll; the first 8 s after load 72 → 55% of the main thread, the first 20 s 35 → 28%, 18 → 13 rehearsals. With the page growing six times in its first 5 s, as content loading, 21 → 13 rehearsals and 36 → 29% of the main thread over the first 20 s.
- `e2e/idle.mjs` waits for the copies drawn ahead to be done before it measures a page at rest: in software-drawn WebKit each takes seconds.

## [0.2.6] - 2026-12-04

### Changed

- A sheet, dialog or popup opens without first drawing its rim light. Glass at rest drew its rim as one picture the size of the glass and encoded it as a PNG, on the tap that opened it, for every new size; it now draws the rim from a small tile of its corners with the straight sides stretched between them, as glass changing size already did. Glass with the same corners shares the tile at any size, and the rim looks the same: screenshots of the demo, the sheet and the glass harness at 390 and 1440 px, light and dark, in Chromium and WebKit differ by at most 2 of 255 per channel outside run-to-run noise.
- Measured on the production build, the demo's Review sheet, Chromium at 390 px and 3x with a 4× slowed CPU, its first opening, before → after (median of five): the press to the sheet's first frame 272 → 135 ms, its longest task 265 → 131 ms, the rim's own work 142 → 18 ms; as iPhone Safari (Glisse's WebKit paths) 293 → 144 ms to the first frame.

## [0.2.5] - 2026-12-02

### Added

- `springs.popup` and `springs.popupOut` (and their `linear()` easings, `easing.popup`/`popupMs` and `easing.popupOut`/`popupOutMs`): a popup appearing in about 0.2 s without visible overshoot (response 0.2 s, damping 0.9) and going in 0.15 s (response 0.09 s, critically damped).
- `e2e/perf.mjs` times popups: for a title menu, a button menu, a select (alone, and over the whole catalogue) and a popover, the lag from the press to the first moving frame, how long the motion takes to settle each way and its frame rate. It fails if the select, on the phone profile, moves under 55 fps or takes over 250 ms to settle, opening or closing. `PERF_ONLY=<name>` runs only the scenarios whose name holds it.

### Changed

- Popups appear and go at iOS's pace. A menu not opened from a glass button (a large title's, a context menu), a select, a popover and a tooltip grow from 0.9 of their size on `popup` (217 ms) instead of from 0.3 on `pop` (517 ms, with overshoot), and shrink to 0.9 on `popupOut` (150 ms) instead of to 0.5 on `dismiss` (304 ms). The glass fades in over 120 ms and out over 150, the content in over 160 (was 220) and out over 120. A menu morphing out of its glass button is unchanged, and so are dialogs and bar items, which keep `pop` and `dismiss`.
- A popover and a tooltip are marked `data-glisse-aside`, as menus and selects are: what changes or animates in them wakes no glass and isn't painted as content under other glass.
- Measured with `e2e/perf.mjs` on the production build, Chromium with iPhone Safari's user agent and a 4× slowed CPU, motion settled opening / closing, before → after: a select 533 / 350 → 233 / 200 ms (over the whole catalogue 550 / 383 → 250 / 217), a popover 533 / 350 → 233 / 183, the demo's large-title menu 567 / 350 → 250 / 183, each moving at 55–60 fps before and after. In WebKit (Windows' build, software drawn, for the relative change) a select 537 / 369 → 221 / 201 ms and a popover 531 / 329 → 219 / 172.

## [0.2.4] - 2026-12-02

### Added

- `TabsList` takes `stretch`: a row of tabs spans its container and its tabs share it in equal columns, each at least as wide as its label, as a stretched `SegmentedControl`'s segments do. A vertical list already fills its width and ignores it.
- `e2e/idle.mjs`: on the production build, a page left alone runs no `requestAnimationFrame` callbacks and next to no main-thread time over 3 s (Chromium as an iPhone with a 4× slowed CPU, Chromium desktop, WebKit), and goes back to sleep after a scroll wakes it.
- `e2e/perf.mjs`: idle main-thread ms/s and rAF/s, scroll, filter and tab switch frame rates, a large title's menu and a button's menu opening and closing, and a sheet, on the production build, as a phone (Chromium with iPhone Safari's user agent and a 4× slowed CPU) or in WebKit. It measures and doesn't fail.
- `e2e/swipe.mjs`: a row of tabs wider than its scroller swipes sideways under touch and chooses nothing; held first, a drag moves the lens and not the row.
- Catalogue: stretched tabs.

### Fixed

- A `SegmentedControl` or `TabsList` row wider than what scrolls it sideways can be swiped on a touch screen. Glisse's `touch-action: pan-y` kept it from scrolling; such a row now lets the browser pan it either way, a touch that moves before the 150 ms hold lets go and scrolls the row, and once held the drag moves the lens, not the row, as before.

### Changed

- Glass does no work while nothing changes. In WebKit (and anything with Safari's user agent), the loops that drew the bent rims, followed content under glass and placed lenses ran every frame for as long as glass was on the page; they now run only while the page may be changing (a scroll, input, a DOM or style change, a resize, fonts or pictures loading, an animation moving glass or what's under it, a video playing under glass) and stop a few frames after. Glass more than half a screen out of the window isn't drawn at all.
- Cheaper updates under glass in WebKit. Marked content is painted into its texture in 128px bands, a band only as glass comes over it and again only once something in it changed, so a change far from glass costs nothing until glass reaches it. A change inside the content finds again only the pieces in the elements that changed, not the whole content; content growing taller is measured again, not read again. The lenses' frost and backdrop are drawn at most at 2× (less under thick frost, which hides the detail), and all lenses drawn in a frame are copied off the WebGL stage together, one GPU wait a frame instead of one per lens. A page shrinking behind a sheet is drawn from the same texture, scaled.
- Menus open and close smoothly on a phone. Popups (a menu, a select) are marked `data-glisse-aside`: what changes or animates in them wakes no glass and isn't painted as content under other glass, so a menu opening in marked content (a large title's) no longer has the whole page read and painted again. On a phone their items, and the morphing menu's glyph, fade without a `filter: blur()`, which was redrawn each frame (the blur stays on desktop). The morph measures the button and the card once, and again only when the card is placed anew or the page scrolls or resizes, and fades the button with a held animation instead of a style written each frame, which had UI SDK place the card again each frame. A `MenuTrigger`'s press is attached once, not again (with a fresh rehearsal) on each render. A rim changing size is drawn at 2× at most and in whole px, and kept.
- The page's own changes that draw nothing new are let be: a modal's scroll lock on `<html>`, `aria-hidden` and `inert`, and a window only made taller (Safari's bars sliding away) no longer have marked content read again.
- Measured with `e2e/perf.mjs` on the demo's production build, Chromium with iPhone Safari's user agent and a 4× slowed CPU, before → after: at rest 140 → 1 main-thread ms/s and 120 → 0 rAF callbacks/s; scrolling 37 → 52 fps; the filter switch 28 → 51; a tab switch 22 → 54; the large title's menu opening / closing 12 / 11 → 52 / 57, the More button's 53 / 33 → 53 / 42; the review sheet 7 → 35. In WebKit (Windows' build, software drawn, for the relative change): at rest 124 → 0 rAF/s; the title's menu 14 / 19 → 26 / 42; a tab switch 35 → 59.

## [0.2.3] - 2026-12-02

### Added

- `ExpandingSearch` takes `weight` and `flat` for its open field, and opens thick and flat by default: over busy content its text stays readable and nothing behind it is bent (in WebKit the bend drew the rows under it as mirrored text). Closed, it is still a regular glass button that bends.
- `ExpandingSearch` takes `dock="viewport"`: open, it is laid over the visible viewport (`visualViewport`), the field at its foot, so on a phone it rides on the keyboard or above Safari's bar, clearing the home indicator when nothing covers it. Its `children` (or a function given `{ height }`, the room left) sit above the field: the results. It follows the viewport's `resize` and `scroll`, and lets go of them on close. The row keeps its height in the page meanwhile.
- `TabBarItem` (and `TabsTab`) takes `badge`: a count, or `true` for a dot, drawn as iOS 26's small red capsule on the icon's top end (after the label on a tab without one), and in the hold lens's copy too. It is read with the tab's name ("Needs you, 3"; a dot's "Alerts, new"); `badgeLabel` says something else in its place.
- `e2e/search.mjs`: the docked field's foot on the visual viewport's, as the window shrinks and under a pinch zoom (Chromium's page scale), undocked on close, flat glass open; a badge on its icon and in the lens's copy, and its tab's name. Phone and desktop, light and dark.
- Catalogue: a docked search over a feed, and a tab bar with badges.

## [0.2.2] - 2026-12-02

### Changed

- Faster glass, same look. In Chromium, glass over content marked `data-glisse-backdrop` (a page under a fixed bar) bends its live backdrop at its own size, as it does over anything else, instead of putting an SVG filter on the whole marked content: that filter was drawn again over the whole page each frame the glass moved over it, so a page scrolling under a bar or a sidebar ran at 6–12 fps on a desktop GPU (55–60 now), and a menu or sheet opening over it at 7–10 (48–59). Glass larger than 80,000 px² frosts there without bending, as it already did over unmarked content. A picture or film marked as the backdrop is still bent as before.
- In WebKit (and anything with Safari's user agent), where glass draws its bent rim from a painting of the marked content: text is placed a line, or a word, at a time instead of a letter at a time (one `getClientRects` per line, not per letter); the pieces' boxes are measured again only when the content changes, resizes or animates its layout (and every half second for a restyle that tells no one), not every frame; content changing every frame (a control's spring) is surveyed a few times a second; and the hidden copies controls rehearse their first press on no longer mark the content changed, which had it surveyed and painted again on every frame of every rehearsal. On a 4× slowed phone the companion page of the example hub spent ~470ms of each second idle in this; now ~95.
- `TopBar` reads the large title's place before restyling it, so a scroll frame lays the page out once.

- A tab or segment whose label held elements (an icon, a count) drew it about 4px high: the label is trimmed to its capitals and baseline, and the line's baseline was the first element's, an icon's bottom edge. Such a label is now centred by its boxes. `e2e/run.mjs` checks tabs with icons and counts in a row that scrolls sideways, before and after a late font: the thumb on the selected tab and every label centred within 1px.

## [0.2.1] - 2026-12-02

### Added

- `SelectItem` takes `description`: a quieter line under the item's text, in the list only. UI SDK's item text shows the item's label, so children put beside it never showed.
- `SidebarItem` takes `trailing`: what else ends the row (a quiet count, a state), unstyled; `badge` stays the red count. A long name now ends in an ellipsis instead of pushing the end out.
- `ConfirmDialog` takes `confirmProps` for the confirming button, such as `data-agent-confirm` so an AI agent leaves it to the person.
- `e2e/prod.mjs` (`bun run e2e:prod`): checks the production build, served by `vite preview`, for console errors, Glisse's stylesheet, hidden first-press copies off their controls and lens labels showing outside a hold, on the catalogue, the demo and every harness entry, phone and desktop. CI runs it after `build:site`, and the Pages workflow before it deploys.

### Fixed

- A production build of an app using the kit dropped Glisse's stylesheet: `package.json` named only CSS files as side effects, so bundlers tree-shook the module that inserts it, and segmented controls, tabs, the tab bar and the switch drew their lens copies as plain text. `src/glisse/index.ts` is now listed.
- Faint copies of button labels ("Review", "Delete") showed between cards and over other sections for the first seconds after a page loaded, with a huge pale capsule behind them. The press draws a button's first press ahead on a hidden copy laid over the button by absolute position; filled, tinted, plain and danger buttons aren't positioned, so the copy was laid over the page instead, stretched to its size. The button now holds the copy while it's there.
- The demo's coloured blocks between cards ("build-02 · disk 91%" on a full-width red bar, repeating the alert card above it) are status tiles: an icon, a title and a quieter line, on a gradient that still gives the glass colour to bend.
- The demo's desktop bar: the segmented control sat 5.6px above the circles and the search field beside it (4.2px in 0.1.0); it's centred on them now.

## [0.2.0] - 2026-12-02

### Added

- `Menu` opened from a glass button morphs out of it as on iOS 26, ported from Glisse's menu: the button's glass draws in, falls away as a drop leaning back towards it, fills out into a capsule while the items come into focus inside, and squares up into the card; the button's icon goes with it and is lost in it. Closing runs it back into the button. The card now sits over the button, lined up with its nearer edge. Menus opened from a context area or a bare title still grow from the press point.
- `e2e/menu-morph.mjs` and `e2e/nav-morph.mjs`: the morphs checked frame by frame in Chromium and WebKit, saved as contact sheets.
- `ExpandingSearch`: a glass search button that stretches into a search field across its row, with a close circle growing in where the button was, and draws back into the button on close, Escape or being left empty. The width runs on Glisse's button-width spring.
- `BackButton`: the bar's back circle, or a capsule with the previous page's title. A new label springs it to its new width as Glisse's button does, the chevron staying put.
- `TabBar` and `TabBarItem`: iOS 26's floating glass tab bar, icons over labels, on UI SDK's tabs. Its selection is a tinted well that springs between the tabs; held, it lifts into a lens that magnifies and bends the icons and labels under its rim, follows a drag and settles where it's let go. On its own it keeps its own value; inside `Tabs` it is that root's list.
- The hold lens, ported from Glisse: hold the selection of a `SegmentedControl` or a row of `Tabs` and it lifts into a bubble of clear glass 24px wider and 16px taller than the thumb, bending and splitting the labels at its rim, follows a drag and chooses where it's let go. Glisse's springs, lens options, light-page swap and first-lift rehearsal come with it, WebKit paths included.
- `pressRef`: Glisse's press for any element. Buttons (every variant but bare), and the dialog, popover and sheet triggers and closes, now grow by 15pt under a finger and 6pt under a mouse, stretch toward a drag, light up under the pointer, and bounce back on release; Enter and Space press them too. Glass buttons also light on hover.
- `SegmentedControl` takes `size` (`sm`, `md` or `lg`: 28, 32 or 40 px), and `TabsTab` an `icon`.
- `Icon`: `home` and `library`.
- `e2e/lens.mjs`: holds, drags and releases the segmented control, tab bar, switch and a button in Chromium and WebKit, and saves each drag as a contact sheet.

### Changed

- `TopBar`: the bar title comes in as Glisse's docs bar does it: once the large title's foot has gone up under the bar, fading in and rising 4px over 180 ms, and a new title rises in the same way. Leading items given to a bar already on screen grow in from half size on the pop spring, and taken away they shrink out before they go.
- `Toolbar`: a press on a button in a `ToolbarGroup` swells the whole capsule, the pressed button darkens at once, and `ToolbarTitle` is set as Glisse sets a window title (semibold, an 11px regular subtitle, cut short with an ellipsis).
- The demo's floating search button is now an `ExpandingSearch` along the foot of the screen, in place of the search dialog.
- `SegmentedControl` and a horizontal `TabsList` are drawn as Glisse's segmented control, sized as iOS 26.1's: a 32px capsule, 13px labels (the chosen one medium), a thumb inset 2px. A segmented control's segments are as wide as the widest; tabs keep their own widths. Vertical tabs keep the liquid indicator.
- `Switch` is Glisse's: 62 by 26, a capsule thumb that lifts while held into a lens over the track and can be dragged across, past the ends on a rubber band. A press no longer moves the focus to it.
- Glisse is vendored in `src/glisse` (MIT, with its licence) instead of installed: its package exports only its components, and the press and the lens are made of its engine underneath. The `glisse` dependency is gone; the material is unchanged.
- `pressHandlers` and `pressableWide` are removed, and `pressable` is now only the style a pressable control wants: give the control `ref={pressRef}` for the press.

## [0.1.0] - 2026-12-02

First release.

### Added

- Components themed on UI SDK parts: `Button`, `FloatingButton`, `SegmentedControl`, `Tabs`, `Menu` (with `MenuContextTrigger`), `Sheet`, `Dialog`, `ConfirmDialog`, `Toaster` and `toast`, `Popover`, `Tooltip`, `Select`, `Toolbar`, `Field`, `Input`, `Textarea`, `SearchField`, `Switch`, `Checkbox`, `RadioGroup`, `ChipGroup`, `Progress`, `Meter`, `Avatar` and `Disclosure`.
- Layout and content pieces: `TopBar`, `LargeTitle`, `ScrollEdge`, `Sidebar`, `Card`, `List`, `Row`, `Pill`, `Badge`, `Count`, `Tag`, `Skeleton` and `Icon`.
- `Glass` and `GlassLayer`: the Glisse material behind any element, with `backdrop` to mark the content WebKit bends.
- The liquid selection: one indicator engine for the segmented control, tabs, sidebar and the menu and select highlight. Its two edges ride separate springs, so it stretches toward its target and settles; it lifts into a lens while moving or pressed and can be dragged.
- Spring motion: `createSpring` (closed form, keeps its velocity when retargeted) and `springEasing`, which samples a spring into a CSS `linear()` easing for compositor transitions.
- StyleX tokens (`colors`, `glass`, `space`, `radius`, `text`, `font`) to override with `createTheme`, plus `setTheme` and `setSolid`.
- A contrast test that holds text on glass to 4.5:1 in both themes, solid surfaces under `prefers-contrast: more`, and no motion under `prefers-reduced-motion`.
- A catalogue, a demo app and a one-component harness, published to GitHub Pages.

[0.3.7]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.3.7
[0.3.6]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.3.6
[0.3.5]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.3.5
[0.3.4]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.3.4
[0.3.3]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.3.3
[0.3.2]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.3.2
[0.3.1]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.3.1
[0.3.0]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.3.0
[0.2.9]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.9
[0.2.8]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.8
[0.2.7]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.7
[0.2.6]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.6
[0.2.5]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.5
[0.2.4]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.4
[0.2.3]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.3
[0.2.2]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.2
[0.2.1]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.1
[0.2.0]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.0
[0.1.0]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.1.0
