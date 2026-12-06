# Design

How to build with liquid-glass-ui so every screen looks and behaves as one app. The tokens are
`src/tokens/tokens.stylex.ts`; the components are `src/components/`; the catalogue (`bun run dev`) shows each one in
its states. An app fills the colour roles with its own palette (`stylex.createTheme(colors, {...})`) and keeps
everything else.

## Foundations

### Colour roles

Colour means something or it is grey.

| Role                                             | Use                                                                      |
| ------------------------------------------------ | ------------------------------------------------------------------------ |
| `bg`, `panel`, `raised`, `sunk`                  | the page, a grouped panel, something lifted off it, a recessed well      |
| `fg`, `muted`, `faint`                           | text: primary, secondary, tertiary (all at least 4.5:1 on every surface) |
| `line`, `separator`                              | hairlines between rows, borders of fields                                |
| `accent` / `accentFill` / `accentSoft`           | the one thing to do next: links, the primary button, the selection       |
| `ok`, `warn`, `bad`, `info` (+ `…Soft`, `…Fill`) | states: done, needs attention, failed or destructive, in progress        |
| `tileFill`                                       | the neutral tile behind a row's glyph                                    |
| `onAccent`                                       | text and glyphs on any `…Fill`                                           |

Every value is `light-dark()`, so `color-scheme` picks the theme. Under `prefers-contrast: more` an app darkens its
secondary text and lines (`media.contrast`). `src/tokens/contrast.test.ts` checks the pairs.

### Type

iOS's scale on a phone, one step denser on a desktop: `largeTitle` 34, `title` 22, `section` 20, `headline` 17
(semibold), `body` 17, `subhead` 15, `groupHeader` 13 (uppercase), `footnote` 13. Mono (`font.mono`) is for
identifiers only.

### Space, radius, size

- Space is a 4-pt grid in eight steps: `xs` 4, `md` 8, `lg` 12, `xl` 16, `xxl` 20, `xxxl` 24, `huge` 32, `giant` 44.
  `xxs` 2 and `sm` 6 are half-steps for the insides of controls.
- Radii: `tile` 7, `xs` 6, `sm` 10, `md` 14 (groups, cards), `lg` 20, `menu` 24, `sheet` 34, `pill`.
- Touch targets are at least 44 pt on a phone (`size.touch`) and 32 px with a mouse. Rows are 46 pt (`size.row`),
  two-line rows 64 pt (`size.rowTwo`).

### Glass

Glass is for controls that float over content: the tab bar, a bar's buttons, a floating action. At most three glass
surfaces on screen at once, and never glass over glass: sheets, menus, palettes and toasts can be `material="solid"`,
and should be whenever they cover glass. `prefers-reduced-transparency` (and `setSolid(true)`) turns every surface
solid. A scroll edge blurs in one band, not a stack; pass `blur={false}` where the content under it is plain.

### Motion

`duration.quick` 120 ms for presses, `base` 200 ms for rows and switches, `slow` 320 ms for sheets and pages; sheets
and the tab bar's lens use springs (`src/motion`). Under `prefers-reduced-motion` every duration is 0 and nothing
loops except a status that is live.

### Layers and breakpoints

`layer.edge` < `bar` < `float` < `sheet` < `palette` < `toast`; nothing sets its own z-index. One breakpoint, 900 px
(`media.phone`, `media.desktop`): a tab bar, sheets and cards below it; a sidebar, split views and keys above.

## Components

| Part                                                | When                                                                                                                                                       |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Group` (+ `GroupHeader`, `Footnote`)               | every list of rows: a header names it, a footnote explains it in one or two lines                                                                          |
| `Row`                                               | one thing: a tile, a title, one detail line, and a value, control or chevron at the end; `variant` action or destructive; `loading`; `swipe` for shortcuts |
| `SwitchRow`                                         | an on/off setting: the switch is the row's end, named by its title                                                                                         |
| `Tile`, `Avatar`                                    | what leads a row: a glyph on a neutral or toned square; a person                                                                                           |
| `Status`, `Count`, `Pill`                           | where something stands (a dot and a word; the word carries the meaning), how many                                                                          |
| `ChipGroup`, `SegmentedControl`                     | filters and views over the same list                                                                                                                       |
| `Button`                                            | `filled` (one per screen), `gray`, `plain`, `destructive`; `loading` keeps its name and says it's busy                                                     |
| `Sheet`, `ConfirmDialog`                            | a task that needs input; a question before something that can't be undone                                                                                  |
| `FullSheet` (+ `FullSheetDock`, `ScrollRow`)        | writing something new (an issue, a message): the whole screen on a phone with × · context · send on top, its chips and keys docked on the keyboard         |
| `Toaster`                                           | what just happened, with Undo when it can be undone                                                                                                        |
| `EmptyState`, `Skeleton`, `SkeletonRows`, `Spinner` | nothing yet; loading in the shape of what's coming; a busy control                                                                                         |
| `CommandPalette`                                    | search and actions from anywhere (⌘K)                                                                                                                      |
| `TabBar`, `TopBar`, `Sidebar`                       | the app's places; a page's title and actions; places on a desktop                                                                                          |
| `KeyboardToolbar`                                   | choices for the field being typed in, riding on the on-screen keyboard                                                                                     |
| `SplitView`                                         | a list and the open item side by side on a desktop; one at a time on a phone                                                                               |
| `SwipeRow`                                          | swipe shortcuts on a row; the same actions must exist elsewhere (they are hidden from assistive technology)                                                |

## Patterns

- **Row or card.** A row is a thing you open. A card is a thing you act on where it is. No action of its own: a row.
- **One primary action per screen.** One `filled` button; everything else `gray` or `plain`.
- **Text budget.** A title is one line, a detail one line ("who · where · when", never a sentence), a footnote two
  sentences. More than that is a page.
- **Controls at the end of their row.** A label above a control is a form; forms live in sheets.
- **Advanced last.** Destructive and rare actions are the last group, each behind a `ConfirmDialog`.
- **Four states for every list.** Loading (`SkeletonRows`), empty (`EmptyState` with the one thing to do), error (a
  toast, the last data kept), and keyboard open (the tab bar leaves; the field's sheet and its `KeyboardToolbar` ride
  above the keyboard).
- **Copy.** Plain words, sentence case. Say what happened ("Moved to Done"), not that it succeeded. Buttons are
  verbs; an ellipsis means more input follows.
