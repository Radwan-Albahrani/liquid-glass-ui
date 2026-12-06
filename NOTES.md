# Design notes

How the kit is built and why, what was measured, and what still needs a real device.

## Layering

1. **UI SDK** owns behaviour, unchanged. Each component file imports UI SDK's parts and gives them a look through `data-*` state attributes and the CSS variables UI SDK sets, like `--active-tab-*`, `--transform-origin`, `--drawer-progress` and `--toast-*`. Nothing re-implements a role, a key map or focus handling. The behaviour the kit adds is the press and the hold lens's drag; a drag ends in a click on the UI SDK part it lands on, so UI SDK still does the choosing.
2. **Glisse** owns the material, the press and the hold lens. Its source is vendored in `src/glisse` (its package exports only its components, not the engine), unchanged but for one unused local, with its licence; `src/glisse/index.ts` inserts its stylesheet. `GlassLayer` is its `Glass`, placed as the first child of a UI SDK part (absolute, `inset: 0`, `z-index: -1`, `border-radius: inherit`), its tint, blur and saturation from our tokens through `--lg-glass`, `--lg-blur` and `--lg-saturate`. `press.ts`, `Selection.tsx` and `Switch.tsx` port its `usePress`, `segments.tsx` and `switch.tsx` onto UI SDK's parts: the parts carry Glisse's classes (`lg-segmented`, `lg-tab-bar`, `lg-tab`, `lg-switch`), so its stylesheet draws them, and our StyleX sets its variables from our tokens. Only these four files import Glisse (an oxlint rule).
3. **Motion** is ours elsewhere: `src/motion/spring.ts` (closed form), `indicator.ts` (the liquid selection) and `liquid.ts` (wires an indicator to UI SDK's measurements).

Why the material is a child layer rather than the part itself:

- **Opacity.** An `opacity` below 1 (or a `filter`) on an element turns it into a backdrop root, so the glass inside it frosts nothing until the fade ends and then pops. Popups therefore animate `transform` on the part, and fade the material and the content as separate children.
- **Element ownership.** The part keeps its element (`button`, `[role=menu]`, `dialog`) and its ARIA.

## Components and the UI SDK part each wraps

| File                                                            | Wraps                                                                                                              | Glass                                                             |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `Glass.tsx`                                                     | none: `GlassLayer`, `Glass`, `setSolid`/`useSolid`                                                                 | the material                                                      |
| `press.ts`                                                      | none: `pressRef`, Glisse's press for any element                                                                   | lights the glass layer inside                                     |
| `Selection.tsx`                                                 | none: Glisse's selection and hold lens, for the three below                                                        | the lens                                                          |
| `Button.tsx`                                                    | `button` (`Button`, `FloatingButton`, `buttonLook`/`ButtonFace` for other parts that look like buttons)            | glass pill and circle; filled, tinted, plain and danger are solid |
| `SegmentedControl.tsx`                                          | `segmented-control`, drawn by `Selection.tsx` (`lg-segmented`)                                                     | optional capsule                                                  |
| `Tabs.tsx`                                                      | `tabs`: a row is a segmented control, a column keeps the liquid indicator; `TabBar` (`lg-tab-bar`)                 | optional capsule; the tab bar is glass                            |
| `Menu.tsx`                                                      | `menu`, including `MenuContextTrigger`; also exports `popupMotion`, shared by every popup                          | thick, flat                                                       |
| `Sheet.tsx`                                                     | `drawer` (snap points, drag, rubber band and physics are UI SDK's); `SheetOutlet` = `DrawerOutlet` scales the page | thick                                                             |
| `Dialog.tsx`                                                    | `dialog`, `alert-dialog` (`ConfirmDialog`)                                                                         | thick, flat                                                       |
| `Toast.tsx`                                                     | `toast` (region, stacking variables, swipe)                                                                        | thick                                                             |
| `Popover.tsx`                                                   | `popover`, `tooltip`                                                                                               | thick / regular, flat                                             |
| `Select.tsx`                                                    | `select`                                                                                                           | thick, flat                                                       |
| `Toolbar.tsx`                                                   | `toolbar`                                                                                                          | groups are capsules                                               |
| `Field.tsx`                                                     | `field`, `input` (`InputGroup`, `InputClear`), `textarea`; `ExpandingSearch` adds `button`                         | `SearchField glass` and `ExpandingSearch`                         |
| `Switch.tsx`                                                    | `switch`, drawn as Glisse's (`lg-switch`)                                                                          | the held thumb is a lens                                          |
| `Choice.tsx`                                                    | `checkbox`, `radio`, `toggle` (`ChipGroup`)                                                                        | solid                                                             |
| `Progress.tsx`                                                  | `progress`, `meter`                                                                                                | solid                                                             |
| `Avatar.tsx`                                                    | `avatar`                                                                                                           | solid                                                             |
| `Collapsible.tsx`                                               | `collapsible` (`Disclosure`)                                                                                       | solid                                                             |
| `TopBar.tsx`                                                    | none: `TopBar`, `LargeTitle`, `ScrollEdge`, `useScrollFrame`; `BackButton` is a `Button`                           | circles come from `Button`                                        |
| `Sidebar.tsx`                                                   | none: links with `aria-current`, plus the liquid selection                                                         | panel                                                             |
| `Card.tsx`, `List.tsx`, `Badge.tsx`, `Skeleton.tsx`, `Icon.tsx` | none                                                                                                               | solid content                                                     |

Coverage compared with a typical app shell: Dialog/ConfirmDialog, Switch, Checkbox, Select, Tooltip/Popover, Collapsible/FoldRow (`Disclosure`), Pill/Badge/Count/Tag, Card, Row/List, Progress/Meter, Tabs, Segments, Toast, Field/Input/Textarea, Avatar and Skeleton are all here. Not yet here: a command palette, pagination, a table and a date picker. Each would be a themed UI SDK part, the same way.

## The liquid selection

- **Where it goes.** UI SDK's indicator part measures the selected item into CSS variables, fractional widths included, and measures again when the item or the control resizes. `liquid.ts` watches those variables (a `MutationObserver` on the part's `style`, plus a `ResizeObserver`) and reads them with `getComputedStyle`.
- **What counts as a new selection.** Attributes and measurements can land in either order, so the selection is decided by which item sits under the measured box (`itemAt`). A new item travels; the same item at a new size is re-placed without travel.
- **How it's drawn.** The pill element is given the target size once per move (a layout write on one absolutely positioned element, not per frame). Every frame only sets `transform: translate() scale()`, built from five springs:
  - the leading edge, on the `lead` spring;
  - the trailing edge, on the slower `trail` spring;
  - the top and the bottom, on `cross`;
  - `lift`.
- **The stretch.** The two edges arrive at different times, so the pill stretches toward its target and contracts as it lands. While stretched it thins by up to 14%, as a drop of liquid would.
- **The lift.** `lift` grows the pill by 10% and cross-fades its opaque thumb into a clear lens. It sets down once 65% of the way there, so the pill lands as a solid thumb.
- **At rest it's exact.** Settled springs snap to their target, so the scale is exactly 1.

It now draws vertical tabs, the sidebar and the menu and select highlight. The segmented control, a row of tabs and the tab bar have Glisse's selection instead (below).

## The hold lens (Glisse's, in `Selection.tsx`)

- **The parts.** Inside the UI SDK root: the bar's glass, a thumb (segmented only), the labels (UI SDK's items, with room hung around them for the lifted lens), a copy of the labels the lens shows (`lg-tab-lensed`), a tinted copy clipped to the selection (`lg-tab-tint`, the tab bar's coloured label), and the lens (`lg-tab-lens`, glass with a rim). The copies are `aria-hidden`, laid out as the items are and given their measured widths.
- **Lifted.** A press on any choice lifts the lens over it (`data-lifted`): it grows 24px wider and 16px taller (27 by 20 on a text tab bar), the thumb fades, and Glisse's `createLens` filters the copy of the labels through a displacement map of the lens's shape, so they are magnified and smeared along the rim, split into colours. On a light page the lens drops under the labels and bends the bar behind it too (Chromium's `backdrop-filter`). WebKit draws it on Glisse's WebGL stage instead (`drawn.ts`, `optics.ts`).
- **Drag and release.** Past 6px it follows the pointer on the stiffer drag springs. A press that moves more than 6px up or down before it has moved 6px sideways is a scroll, and one that strays more than 24px off the control (Glisse's tap reach, on every side) is let go: either chooses nothing, the lens settles back on the choice already made, and the browser's click is swallowed. Glisse picks the nearest choice wherever a drag ends, even off the bar, so a thumb scrolling up from a phone's corner chose the last tab; iOS's controls let go of a touch that leaves them. On release, a tap chooses what it pressed and a drag the choice nearest the lens; either is a click on that UI SDK part (focused first without a ring), and the browser's own click is swallowed. The lens settles on whatever UI SDK then says is chosen, read off `data-checked`/`data-selected`, so a controlled value that declines the change sends it back.
- **In a row that scrolls sideways.** Glisse gives the bar `touch-action: pan-y`, which kept a row of tabs wider than its scroller from being swiped. Such a row (its nearest `overflow-x: auto|scroll` ancestor narrower than its content, watched by a `ResizeObserver`) gets `pan-x pan-y` inline; a touch that moves sideways before the 150 ms hold lets go of the lens and the row scrolls, and once held the `touchmove` is cancelled, so the drag moves the lens and not the row. `e2e/swipe.mjs` swipes and hold-drags a scrolling row through Chromium's own touch input.
- **Stretched.** `TabsList stretch` lays the row across its container and its labels in equal columns (`equal`, as a segmented control's), each at least as wide as its label.
- **Widths.** Glisse's slots are equal. Ours are measured per item (a spring for the middle and one for the width), so a row of tabs keeps its own widths; a segmented control's items are as wide as the widest, as iOS's are.
- **Ahead of time.** While the page is idle, a hidden copy of each control lifts once (`rehearse`), so the browser has readied the filters before the first real press. One control of a kind (class, theme, lens height, scale, the marked backdrop behind it and whether it bends) rehearses for all of them; a control waits until it's within a screen of being seen and the page has stopped scrolling, each step takes a frame the page can spare, and a backdrop that only grows or shrinks, as a page whose cards load, isn't rehearsed over. A backdrop change is told to every control at once, and they find what's behind them from one read of the page's marks and one measure of each (Glisse searched under every element around each control). The copy has no id, role, name, test hook, label, description or title a page could find it by; labels and title are emptied rather than removed, so `:not([aria-label])` styles lay it out as the control.
- **Still exact.** `e2e/run.mjs` asserts the thumb's rect equals the checked segment's rect, less its 2px inset, within 1px: full width and intrinsic, every segment, four segments, after a resize, in Chromium and WebKit, at 393 and 1440 px. `e2e/lens.mjs` holds, drags and releases the segmented control, tab bar, switch and a button in both engines.

## Motion constants

| Spring                 | Response (s) | Damping ratio | Stiffness / damping (mass 1) | Settles      | Used for                                          |
| ---------------------- | ------------ | ------------- | ---------------------------- | ------------ | ------------------------------------------------- |
| `lead`                 | 0.26         | 0.80          | 584 / 38.7                   | 375 ms       | the pill's leading edge                           |
| `trail`                | 0.42         | 0.86          | 224 / 25.7                   | 558 ms       | the pill's trailing edge                          |
| `cross`                | 0.32         | 0.90          | 386 / 35.3                   | 342 ms       | the pill's other axis                             |
| `lift`                 | 0.30         | 0.70          | 439 / 29.3                   | 479 ms       | thumb into lens                                   |
| `glide` / `glideTrail` | 0.20 / 0.26  | 0.92 / 0.94   | 987 / 57.8, 584 / 45.4       | 233 / 321 ms | menu and select highlight                         |
| `pop`                  | 0.38         | 0.74          | 273 / 24.5                   | 517 ms       | dialogs and bar items grow in, about 3% overshoot |
| `dismiss`              | 0.20         | 1.00          | 987 / 62.8                   | 304 ms       | dialogs and bar items leave                       |
| `popup`                | 0.20         | 0.90          | 987 / 56.5                   | 217 ms       | popups grow from their anchor                     |
| `popupOut`             | 0.09         | 1.00          | 4874 / 139.6                 | 150 ms       | popups leave                                      |
| `toast`                | 0.50         | 0.80          | 158 / 20.1                   | 679 ms       | toasts arrive and restack; progress fills         |
| `press`                | 0.24         | 0.58          | 685 / 30.4                   | 421 ms       | check mark, disclosure chevron                    |

Glisse's springs, ported as its numbers (stiffness / damping, mass 1) and driven by its own spring loop, which its lens reads to know the page is moving:

| What                                | At rest     | While a finger drags or holds | Notes                                                                  |
| ----------------------------------- | ----------- | ----------------------------- | ---------------------------------------------------------------------- |
| selection: middle and width         | 1024 / 58.9 | 2500 / 94                     | the thumb, the tint and the lens move as one                           |
| selection: lift (0 to 1)            | 676 / 47.8  | 576 / 44.2                    | grows the lens by 24 × 16 px; the light page swaps over at lift 0.5    |
| press, finger                       | 250 / 11.8  | 515 / 27.3                    | grows 15px on its longer side; the release bounces past its size       |
| press, mouse and keys               | 230 / 23.7  | 417.6 / 29.2                  | grows 6px; a key's press shows for at least 120 ms                     |
| press, drag                         |             |                               | up to 8px toward the pointer on a rubber band, stretched along it      |
| switch: position and colour         | 1000 / 80   |                               | travel 57.9 of 160 at 26/67 scale; past the ends a 22nd of the overrun |
| switch: lift                        | 2000 / 80   |                               | the thumb from 0.65 to 0.9 of its drawn size, its face fading by 85%   |
| hold before the control keeps touch | 150 ms      |                               | a quicker vertical swipe scrolls the page                              |

- **Popups** (a menu not morphing out of a button, a context menu, a select, a popover, a tooltip) grow from `scale(0.9)` at `--transform-origin`, the trigger or the press point, on `popup` (217 ms), and leave to `scale(0.9)` on `popupOut` (150 ms), at iOS's pace: its menus and pickers are there in about 0.2 s and gone in about 0.15 s, with little scale. The glass layer fades in over 120 ms and out over 150; the content over 160 and 120, with a 4px blur on a desktop only. The blur is a `filter` on the content, never on a backdrop. A menu opened from a glass button morphs out of it instead (`morph`, `morphBack`).
- **Large title** (scroll-linked, rAF): `p = scrollTop / titleHeight`.
  - The large title scales to `1 - 0.12p` and fades over `smoothstep(0.3, 0.8, p)`.
  - Pulled past the top, the large title grows by up to 6%.
- **Bar title** (Glisse's docs bar): named once the large title's foot is above the bar's bottom edge, then it fades in and rises 4px over 180 ms `ease`, and is hidden only after it has faded. A new title (a push or pop) rises in the same way. With no large title it is always named.
- **Bar items**: a leading or trailing item mounted into a bar already on screen grows from `scale(0.5)` on `pop`, its glass fading in over 140 ms and its content over 220 ms with a 4px blur (the popup numbers). A leading item taken away is kept, inert, while it shrinks to `scale(0.5)` on `dismiss` and fades, then goes.
- **Width morphs** (`BackButton` labels, `ExpandingSearch`): Glisse's button-width spring, stiffness 600 and damping 46 (`springs.morph`). While a back button's width springs, its content stays at its near end and what doesn't fit is cut off, the chevron held where the circle centres it.
- **Expanding search**: one progress spring `p` (0 the button, 1 the field). Width `circle + (row − 2·circle − 8)·p`; its far margin grows to `circle + 8` so the close circle takes the button's place; the text fades over `p` 0.35–0.8; the close circle scales from 0 over `p` 0.2–1. Nothing about the field's layout changes between the two states, only its width, so the magnifier never moves. Open, its glass is thick and flat by default (`weight`, `flat`): Glisse bent list rows under it into mirrored text in WebKit.
- **Docked search** (`dock="viewport"`): open, the field's line and its results are laid `position: fixed` over `visualViewport` (`offsetTop`, `offsetLeft`, `width`, `height`), set again on its `resize` and `scroll` and the window's `resize`, so the field's foot is 8px over the visible viewport's: on the keyboard on a phone. With nothing under the viewport's foot it clears `env(safe-area-inset-bottom)` instead; over the keyboard that inset is covered. A transformed ancestor moves a fixed element, so it is placed from where it lands; one that clips would still cut it off. The results get the height left above the field. `e2e/search.mjs` checks it as the window shrinks and under a pinch zoom (Chromium's page scale, panned).
- **Tab badges**: drawn in the tab's face, so the lens's and the tint's copies have them too. The tab's name comes from one hidden run of text, "Needs you, 3": a separate hidden run for ", 3" is out of the line, and Chromium and WebKit both put a space before it ("Needs you , 3").
- **Edge blur.** Five stacked `backdrop-filter` bands (1, 2, 4, 8 and 16 px), each masked to its own band, plus a wash of the page colour. They fade in as content scrolls under them, using the opacity of the blurred element itself. Blur radii never animate.
- **Reduced motion.** Springs jump to their end (`createSpring` checks on every `set`). Every transition has a `0s` branch under `prefers-reduced-motion`, and the skeleton shimmer stops.

## Contrast

`src/tokens/contrast.test.ts` reads the tokens and checks both themes:

- **Glass, worst case.** No blur, tint over pure black (light theme) or pure white (dark theme):
  - labels on regular glass (0.74 tint) reach 4.5:1;
  - muted, accent and destructive text on thick glass (0.86) reach 4.5:1.
- **Content text.** fg, muted, faint, accent and the tone inks reach 4.5:1 on the page and on panels, each tone on its own tint, and white on fills.

The test caught one real failure while it was being written: the dark destructive ink on thick glass, now fixed.

## Budgets

- **Phone:** back, more, segmented control and floating button, plus one transient (menu, sheet, toast or dialog). That is 5.
- **Desktop:** sidebar, back, title, segmented control, search and more, plus one transient. That is 7.
- **Edge blur:** five layers at the top and five at the bottom. It isn't counted as a surface, but it is the first thing to cut (to three layers) if scrolling stutters on a device.
- **At rest, nothing.** Glisse's WebKit loops (`frames.ts`) run only while the page may be changing and stop four frames after; `e2e/idle.mjs` holds them to no rAF callbacks at rest. Changes inside a popup (a menu, a select, a popover or a tooltip, marked `data-glisse-aside`) don't wake them: they move nothing under other glass. Don't mark a popup that holds bending glass of its own.
- **Popups on a phone** fade without blurring (the menu morph's glyph and items too): a `filter: blur()` redrawn each frame cost more than the rest of the opening. The morph measures the button and the card once, and again only when the card is placed anew or the page scrolls or resizes. `e2e/perf.mjs` times a title menu, a button menu, a select and a popover opening and closing, and fails if the select, on Chromium's phone profile, moves under 55 fps or takes over 250 ms to settle either way (from its first frame; the lag before it, the page answering the press, is printed).

## What vice-city-ui gave this kit

- **One file per component.** Each file re-exports UI SDK's parts under the kit's names, with their composition intact, so a consumer writes `<Menu><MenuTrigger/><MenuContent><MenuItem/>…` just as in UI SDK.
- **A shared class-merge helper** (`merge.ts`, like its `class-names.ts`), so caller classes and UI SDK's state-function `className` both keep working.
- **Kit tokens in one place.** Here that is StyleX `defineVars`, not a CSS file, so `createTheme` works.
- **A catalogue and a harness.** The catalogue shows every component with live controls; the harness (`harness.html?c=<id>`) mounts one entry alone for tests and screenshots.
- **Behaviour tests per component** that query by role and name.

Not taken: its CSS files and BEM classes (StyleX instead), its game-screen layer, and its snap-not-slide indicator. Ours slides on springs.

## Verified here

- **Static checks:** `bun run verify` (typecheck, oxlint with type info and the StyleX rules, format check) and `bun run test` (Vitest: spring maths against a numerical solution, frame-rate independence, velocity kept on retarget, easing tokens in sync, contrast, the indicator landing exactly and stretching, and role/keyboard checks for each component).
- **Pill alignment:** `node e2e/run.mjs`, in Chromium 159 and WebKit 27.2 (Windows builds).
- **The production build:** `node e2e/prod.mjs` serves `dist` with `vite preview` and, on the catalogue, the demo and each harness entry, phone and desktop, fails on a console error, a missing Glisse stylesheet, a hidden first-press or first-lift copy that isn't exactly over its control, or the lens's labels showing outside a hold. The dev server can't stand in: v0.2.0's build dropped Glisse's stylesheet (tree-shaken, see `sideEffects`), and the copies of unpositioned buttons were laid over the page. The copies are drawn at opacity 0.01, yet a misplaced one still showed in Chromium as faint text and a pale capsule, so where a copy lies matters.
- **A moved menu:** `node e2e/menu-move.mjs` moves an open context menu and an open button menu out of the document and back, as a reordered list does, in Chromium and WebKit: each stays shown, keeps its keys and closes, and a right-click opens the context menu again.
- **The press and the hold lens:** `node e2e/lens.mjs`, on the real clock in both engines at 393 and 1440 px (64 checks), plus frame-by-frame contact sheets of each press and drag recorded beside Glisse's own site (Chromium with an iPhone user agent and touch, so Glisse's WebKit paths run) and compared by eye.
- **Screenshots:** `node e2e/shoot.mjs chromium,webkit,iossim`, light and dark, at 393×852@3x and 1440×900. `iossim` is Chromium with an iPhone Safari user agent, so Glisse takes its WebKit code path while the blur still paints. The Windows WebKit build paints no `backdrop-filter` at all, so its shots show tint without frost.

## Needs a real iPhone (and a Mac)

1. **The WebKit bend over live DOM.** Glisse's canvas painter bends the marked feed under the circles, the segmented control and the floating button. Check the menus too: they are `flat` by design and should look frosted, not bent.
2. **Motion feel at 120 Hz:**
   - the hold lens on the segmented control, tab bar and switch, and the press on buttons, against Glisse's site on the same phone;
   - drag-to-select on the thumb with `touch-action: pan-y` and the 150 ms hold;
   - menu pop overshoot;
   - the sheet with UI SDK's scroll-snap driver: detents, rubber band, and the page scaling at the large detent.
3. **Scroll performance with both edge blurs** (ten backdrop layers) plus four glass controls, recorded in a Safari timeline. Drop to three layers per edge if frames drop.
4. **Long-press:**
   - the context menu opens instead of iOS's callout (`-webkit-touch-callout: none` is on the trigger);
   - the card lifts;
   - text selection elsewhere still works.
5. **The Safari tab:**
   - the floating button clears Safari's bottom bar in the compact, bottom and top tab layouts;
   - the bar tint follows `body`;
   - nothing jumps when the keyboard closes (the search dialog).
6. **Accessibility settings:** Increase Contrast turns the glass solid, and the Solid switch works with Reduce Motion both on and off.
7. **Mac Chrome:** refraction frame rate with the sidebar, toolbar and a menu open. Glisse frosts surfaces larger than 80,000 px² without bending them, which includes the sidebar.
