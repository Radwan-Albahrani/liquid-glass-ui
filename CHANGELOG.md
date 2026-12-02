# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/). Releases are git tags (`vX.Y.Z`); install one with `bun add github:Radwan-Albahrani/liquid-glass-ui#vX.Y.Z`.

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

[0.2.3]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.3
[0.2.2]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.2
[0.2.1]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.1
[0.2.0]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.2.0
[0.1.0]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.1.0
