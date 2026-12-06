<p align="center">
  <a href="https://radwan-albahrani.github.io/liquid-glass-ui/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/hero-dark.webp">
      <img src=".github/assets/hero-light.webp" alt="Liquid Glass UI: the demo app on two phones, in light and dark, next to the desktop layout" width="100%">
    </picture>
  </a>
</p>

<h1 align="center">Liquid Glass UI</h1>

<p align="center">
  <b>Liquid Glass components for React, built on UI SDK.</b><br>
  Behaviour and accessibility from UI SDK, refraction from Glisse, spring motion and StyleX tokens from this kit.
</p>

<p align="center">
  <a href="https://github.com/Radwan-Albahrani/liquid-glass-ui/actions/workflows/pages.yml"><img alt="Build" src="https://github.com/Radwan-Albahrani/liquid-glass-ui/actions/workflows/pages.yml/badge.svg"></a>
  <a href="https://github.com/Radwan-Albahrani/liquid-glass-ui/tags"><img alt="Version" src="https://img.shields.io/github/v/tag/Radwan-Albahrani/liquid-glass-ui?sort=semver&label=version&color=0a66d8"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-0a66d8"></a>
  <a href="https://react.dev"><img alt="React 19" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white"></a>
  <a href="https://ui-sdk.dev"><img alt="Built on UI SDK" src="https://img.shields.io/badge/built%20on-UI%20SDK-6e56cf"></a>
  <a href="https://stylexjs.com"><img alt="Styled with StyleX" src="https://img.shields.io/badge/styled%20with-StyleX-1f1f24"></a>
</p>

<p align="center">
  <a href="https://radwan-albahrani.github.io/liquid-glass-ui/"><b>Live catalogue</b></a> ·
  <a href="https://radwan-albahrani.github.io/liquid-glass-ui/demo.html"><b>Demo app</b></a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#components">Components</a> ·
  <a href="#browser-support">Browser support</a>
</p>

## Features

- **Real Liquid Glass, not just blur.** The material bends and disperses what's behind it at the rim (Chromium), or bends content painted into a WebGL canvas (Safari), with frost, tint and rim light everywhere.
- **Glass only where it floats.** Bars, circular buttons, segmented controls, menus, sheets, toasts and the floating button are glass. Cards, rows and fields stay solid in the same design language, so content stays readable.
- **The hold lens, as iOS 26 draws it.** Hold the segmented control's thumb, a tab bar's selection or a switch's knob and it lifts into a bubble of clear glass that magnifies and bends what's under its rim; drag it and it follows, let go and it settles there. Glass buttons grow, stretch toward a drag and light up under the finger. Ported from Glisse, WebKit paths included.
- **A liquid selection.** Vertical tabs, the sidebar and the menu highlight share one indicator. It stretches toward its target, settles, and lifts into a lens while it moves.
- **Springs, not curves.** One closed-form spring that keeps its velocity when interrupted. The same springs are sampled into CSS `linear()` easings, so popups and toasts animate on the compositor.
- **Accessible because UI SDK is.** Roles, names, focus management, keyboard maps and dismissal come from UI SDK unchanged. The kit only adds the look.
- **Readable and themeable.** Text on glass meets 4.5:1 against the worst backdrop in both themes, checked by a test. Every token is a StyleX variable you override with `createTheme`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/screens-dark.webp">
  <img src=".github/assets/screens-light.webp" alt="Four phone screens: a glass menu, a context menu, a decision sheet and stacked toasts" width="100%">
</picture>

## Quick start

### 1. Install

Releases are git tags. Install one straight from GitHub, together with the peer dependencies:

```sh
bun add github:Radwan-Albahrani/liquid-glass-ui#v0.3.3
bun add @ui-sdk/react@0.1.0-beta.19 @ui-sdk/core@0.1.0-beta.19 @stylexjs/stylex@0.19.2 react react-dom
bun add -d @stylexjs/unplugin@0.19.2
```

<details>
<summary>npm, pnpm and Yarn</summary>

```sh
npm install github:Radwan-Albahrani/liquid-glass-ui#v0.3.3
pnpm add github:Radwan-Albahrani/liquid-glass-ui#v0.3.3
yarn add liquid-glass-ui-sdk@github:Radwan-Albahrani/liquid-glass-ui#v0.3.3
```

Then add the same peer dependencies and `@stylexjs/unplugin` with your package manager.

</details>

The package is imported as `liquid-glass-ui-sdk`. UI SDK is in beta, so its version is pinned exactly.

### 2. Compile it with StyleX

The package ships its TypeScript and StyleX **source**, not prebuilt CSS. Your StyleX build compiles it together with your own styles into one atomic stylesheet, which is what lets `createTheme` reach every component.

```ts
// vite.config.ts
import stylex from '@stylexjs/unplugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({ plugins: [stylex.vite(), react()] });
```

Give the project a `browserslist` that supports `light-dark()`, or StyleX's CSS step rewrites it into a fallback that ignores the theme:

```json
"browserslist": ["chrome >= 123", "safari >= 17.5", "ios_saf >= 17.5", "firefox >= 120"]
```

### 3. Add the base stylesheet

Import it once. It declares UI SDK's cascade layer, maps `data-theme` to `color-scheme` and sets the body.

```ts
import 'liquid-glass-ui-sdk/base.css';
```

### 4. Use a component

Each component keeps UI SDK's composition: a root and its parts.

```tsx
import {
  backdrop,
  Icon,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  SegmentedControl,
  SegmentedControlItem,
  toast,
  Toaster,
} from 'liquid-glass-ui-sdk';

export function Inbox() {
  return (
    <main {...backdrop}>
      <SegmentedControl aria-label="Show" defaultValue="all" glass>
        <SegmentedControlItem value="all">All</SegmentedControlItem>
        <SegmentedControlItem value="approvals">Approvals</SegmentedControlItem>
        <SegmentedControlItem value="alerts">Alerts</SegmentedControlItem>
      </SegmentedControl>

      <Menu>
        <MenuTrigger aria-label="More">
          <Icon name="more" />
        </MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={() => toast.success('Archived')}>Archive</MenuItem>
          <MenuItem destructive>Delete</MenuItem>
        </MenuContent>
      </Menu>

      <Toaster />
    </main>
  );
}
```

`backdrop` marks the content that glass floats over, so Safari can bend it too (see [Browser support](#browser-support)).

## Components

Every tile opens that component in the live catalogue. The [demo app](https://radwan-albahrani.github.io/liquid-glass-ui/demo.html) puts them together.

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#glass"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/glass-dark.webp"><img src=".github/assets/gallery/glass-light.webp" alt="Glass: regular and thick glass over a photo" width="100%"></picture></a><br>
      <b>Glass</b><br><sub>Glisse material</sub>
    </td>
    <td align="center" width="33%">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#buttons"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/buttons-dark.webp"><img src=".github/assets/gallery/buttons-light.webp" alt="Buttons: glass circles and pill, filled, tinted and destructive" width="100%"></picture></a><br>
      <b>Buttons</b><br><sub><code>button</code></sub>
    </td>
    <td align="center" width="33%">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#segmented"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/segmented-dark.webp"><img src=".github/assets/gallery/segmented-light.webp" alt="Segmented control on glass and solid" width="100%"></picture></a><br>
      <b>Segmented control</b><br><sub><code>segmented-control</code></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#tabs"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/tabs-dark.webp"><img src=".github/assets/gallery/tabs-light.webp" alt="Horizontal and vertical tabs" width="100%"></picture></a><br>
      <b>Tabs</b><br><sub><code>tabs</code></sub>
    </td>
    <td align="center">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#menu"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/menu-dark.webp"><img src=".github/assets/gallery/menu-light.webp" alt="An open glass menu with Share, Archive and Delete" width="100%"></picture></a><br>
      <b>Menu and context menu</b><br><sub><code>menu</code></sub>
    </td>
    <td align="center">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#sheet"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/sheet-dark.webp"><img src=".github/assets/gallery/sheet-light.webp" alt="A bottom sheet asking for a decision" width="100%"></picture></a><br>
      <b>Sheet</b><br><sub><code>drawer</code></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#dialog"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/dialog-dark.webp"><img src=".github/assets/gallery/dialog-light.webp" alt="A dialog with a text field" width="100%"></picture></a><br>
      <b>Dialog and confirm</b><br><sub><code>dialog</code>, <code>alert-dialog</code></sub>
    </td>
    <td align="center">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#toast"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/toast-dark.webp"><img src=".github/assets/gallery/toast-light.webp" alt="A toast with an Undo action" width="100%"></picture></a><br>
      <b>Toast</b><br><sub><code>toast</code></sub>
    </td>
    <td align="center">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#popover"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/popover-dark.webp"><img src=".github/assets/gallery/popover-light.webp" alt="An open popover" width="100%"></picture></a><br>
      <b>Popover and tooltip</b><br><sub><code>popover</code>, <code>tooltip</code></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#choices"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/choices-dark.webp"><img src=".github/assets/gallery/choices-light.webp" alt="Switch, checkboxes, radio rows, radio cards and chips" width="100%"></picture></a><br>
      <b>Switch, checkbox, radio, chips</b><br><sub><code>switch</code>, <code>checkbox</code>, <code>radio</code>, <code>toggle</code></sub>
    </td>
    <td align="center">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#fields"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/fields-dark.webp"><img src=".github/assets/gallery/fields-light.webp" alt="Text field, text area, select and search field" width="100%"></picture></a><br>
      <b>Fields, select and search</b><br><sub><code>field</code>, <code>input</code>, <code>select</code></sub>
    </td>
    <td align="center">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#content"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/content-dark.webp"><img src=".github/assets/gallery/content-light.webp" alt="A card with status pills, a list and a meter" width="100%"></picture></a><br>
      <b>Cards, lists and status</b><br><sub><code>avatar</code>, <code>progress</code>, <code>meter</code></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <a href="https://radwan-albahrani.github.io/liquid-glass-ui/#tab-bar"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/gallery/tab-bar-dark.webp"><img src=".github/assets/gallery/tab-bar-light.webp" alt="A floating glass tab bar with Home, Search and Library, and one of text tabs" width="100%"></picture></a><br>
      <b>Tab bar</b><br><sub><code>tabs</code></sub>
    </td>
  </tr>
</table>

<details>
<summary><b>Every export and the UI SDK part it themes</b></summary>

| Component                                                                                                                                                                   | UI SDK part                                                |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `Glass`, `GlassLayer`, `pressRef`                                                                                                                                           | none (Glisse's material behind any element, and its press) |
| `Button`, `FloatingButton`                                                                                                                                                  | `button`                                                   |
| `SegmentedControl`, `SegmentedControlItem`                                                                                                                                  | `segmented-control`                                        |
| `Tabs`, `TabsList`, `TabsTab`, `TabsTabIcon`, `TabsPanel`                                                                                                                   | `tabs`                                                     |
| `TabBar`, `TabBarItem` (iOS 26's floating tab bar, on its own or as a `Tabs` list; `badge` on a tab's icon)                                                                 | `tabs`                                                     |
| `Menu`, `MenuTrigger`, `MenuContent`, `MenuItem`, `MenuItemIcon`, `MenuRadioItem`, `MenuCheckboxItem`, `MenuGroup`, `MenuGroupLabel`, `MenuSeparator`, `MenuContextTrigger` | `menu`                                                     |
| `Sheet`, `SheetTrigger`, `SheetContent`, `SheetTitle`, `SheetDescription`, `SheetClose`, `SheetOutlet`                                                                      | `drawer`                                                   |
| `Dialog`, `DialogTrigger`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`, `ConfirmDialog`                                                              | `dialog`, `alert-dialog`                                   |
| `Toaster`, `toast`                                                                                                                                                          | `toast`                                                    |
| `Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverTitle`, `PopoverDescription`, `Tooltip`                                                                              | `popover`, `tooltip`                                       |
| `Select`, `SelectTrigger`, `SelectContent`, `SelectItem`                                                                                                                    | `select`                                                   |
| `Toolbar`, `ToolbarGroup`, `ToolbarButton`, `ToolbarSeparator`, `ToolbarTitle`                                                                                              | `toolbar`                                                  |
| `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `Input`, `Textarea`, `SearchField`                                                                                 | `field`, `input`, `textarea`                               |
| `ExpandingSearch` (a search button that stretches into the field; `dock="viewport"` rides the keyboard)                                                                     | `input`, `button`                                          |
| `Switch`                                                                                                                                                                    | `switch`                                                   |
| `Checkbox`, `CheckboxRow`, `RadioGroup`, `Radio`, `RadioRow`, `RadioCard`, `ChipGroup`                                                                                      | `checkbox`, `radio`, `toggle`                              |
| `Progress`, `Meter`                                                                                                                                                         | `progress`, `meter`                                        |
| `Avatar`                                                                                                                                                                    | `avatar`                                                   |
| `Disclosure`                                                                                                                                                                | `collapsible`                                              |
| `TopBar`, `LargeTitle`, `ScrollEdge`                                                                                                                                        | none (scroll-linked large title and progressive edge blur) |
| `BackButton` (grows into the bar, springs to a new label's width)                                                                                                           | `button`                                                   |
| `Sidebar`, `SidebarNav`, `SidebarItem`                                                                                                                                      | none (links, with the shared liquid selection)             |
| `Card`, `List`, `Row`, `Pill`, `Badge`, `Count`, `Tag`, `Skeleton`, `Icon`                                                                                                  | none (solid content)                                       |

</details>

## Theming

All tokens are StyleX `defineVars` groups in [`src/tokens/tokens.stylex.ts`](src/tokens/tokens.stylex.ts): `colors`, `glass`, `space`, `radius`, `text` and `font`. Override any of them with `createTheme` on a root element:

```ts
import * as stylex from '@stylexjs/stylex';
import { colors, glass } from 'liquid-glass-ui-sdk/tokens.stylex';

export const brand = stylex.createTheme(colors, {
  accent: 'light-dark(#7a3ee0, #b48cff)',
  accentFill: 'light-dark(#6c2bd9, #7d3be8)',
});
export const clearer = stylex.createTheme(glass, { tint: 'light-dark(rgb(250 250 252 / 0.72), rgb(32 32 36 / 0.72))' });
```

```tsx
<div {...stylex.props(brand, clearer)}>…</div>
```

- **Light and dark.** Each colour is `light-dark(light, dark)`, so the theme follows `color-scheme`. `setTheme('light' | 'dark' | 'system')` sets `data-theme` on `<html>`, and `base.css` turns that into `color-scheme`. `useShownTheme()` tells you which one is showing.
- **Solid surfaces.** `setSolid(true)` makes every glass surface opaque with a visible edge and turns refraction off. Offer it as a setting: Safari doesn't report Reduce Transparency. `prefers-contrast: more` turns glass solid on its own.
- **Contrast floors.** Keep glass tints at or above 0.72 behind labels and 0.82 behind muted or accent text. `bun run test` checks the shipped tokens in both themes.

## Motion

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/liquid-selection-dark.webp">
    <img src=".github/assets/liquid-selection-light.webp" alt="Animation: the segmented control's thumb springing to the next segment, then held, lifting into a clear lens that bends the labels at its rim, dragged back and settling" width="640">
  </picture>
  <br><sub>The segmented control at a quarter speed: a tap springs the thumb across; held, it lifts into a lens, follows the drag and settles.</sub>
</p>

**The hold lens.** Hold the selection of a `SegmentedControl`, a horizontal `TabsList` or a `TabBar`, or a `Switch`'s knob, and it lifts into a bubble of clear glass, 24px wider and 16px taller than the thumb, that magnifies the labels under it and bends and splits them at its rim. Drag it and it follows the finger (a stiffer spring while dragged); let go and the choice under it is chosen and the lens sets down there as the thumb. A quick swipe that starts on the control still scrolls the page, or the row, when the control is wider than what scrolls it sideways; a press held 150 ms keeps the touch, and only then does a drag move the lens. This is Glisse's engine (`src/glisse`, vendored), driven from UI SDK's parts: the drag ends in a click on the part it lands on, so selection, roles and keys stay UI SDK's. An end-to-end test (`e2e/lens.mjs`) holds, drags and releases each control in Chromium and WebKit and checks where it settles.

**The press.** A glass button (and a filled, tinted or destructive one) grows by 15pt under a finger and 6pt under a mouse, stretches and leans toward a drag on a rubber band, lights up under the pointer, and bounces back past its size on release: Glisse's press, given to any element with `ref={pressRef}`.

**The liquid selection.** Vertical tabs, the sidebar and the menu highlight move a pill to the box UI SDK's indicator part measures, with two springs, one per edge: the leading edge is quick, the trailing edge slower. So the pill stretches toward its target, thins slightly like a drop of liquid, and contracts as it lands. At rest it sits exactly on the measured box.

**Springs.** `createSpring(value, config, paint)` solves the damped spring in closed form on one shared `requestAnimationFrame` loop, and `set(target)` keeps the current velocity, so an interrupted animation never jerks. Presets are named the way iOS names them (response and damping ratio) in [`src/motion/presets.ts`](src/motion/presets.ts).

```ts
import { createSpring, springs } from 'liquid-glass-ui-sdk';

const x = createSpring(0, springs.pop, (v) => {
  el.style.transform = `translateX(${v}px)`;
});
x.set(240); // retarget any time; velocity carries over
```

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/menu-morph-dark.webp">
    <img src=".github/assets/menu-morph-light.webp" alt="Animation: a glass menu growing out of its trigger, the highlight gliding between items, then the menu shrinking back into the trigger" width="400">
  </picture>
  <br><sub>A menu grows out of its trigger on a spring, its highlight glides between items, and it shrinks back on close.</sub>
</p>

**A settled menu.** An open menu carries `data-settled` on its `role="menu"` element once it has finished growing or morphing out of its trigger, and loses it as soon as it starts to close. A test can wait for `[role="menu"][data-settled]` before it taps an item, so the tap never lands on a menu that is still moving.

**On the compositor.** `springEasing(config)` samples a spring into a CSS `linear()` easing and a duration. Popups, toasts, check marks and disclosure chevrons use these, so they run off the main thread. Only `transform` and `opacity` animate.

**Reduced motion.** Under `prefers-reduced-motion`, springs jump to their end, transitions take no time and the menu highlight becomes a plain fill.

The constants behind every spring, and why each one is tuned the way it is, are in [NOTES.md](NOTES.md#motion-constants).

## Browser support

| Browser                   | Glass                  | Refraction (the bend at the rim)                                                                 |
| ------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------ |
| Chrome, Edge 123+         | frost, tint, rim light | yes, with dispersion, through `backdrop-filter: url()`; surfaces over 80,000 px² frost only      |
| Safari 17.5+ (macOS, iOS) | frost, tint, rim light | over content marked with `backdrop` only: Glisse paints it into one WebGL2 canvas and bends that |
| Firefox 120+              | frost, tint            | no                                                                                               |

Safari can't apply an SVG filter to a backdrop ([WebKit bug 245510](https://bugs.webkit.org/show_bug.cgi?id=245510)), so the WebKit path works differently:

- **Mark the scrolling content** with `backdrop`, and keep it under about 5,000 CSS px tall on a phone (Glisse's 8 megapixel texture limit), or window it.
- **Content that changes repaints only the bands of the texture it changed in, once glass is over them**, and nothing is looked at while nothing on the page changes. Content changing every frame under glass (a counter, a progress bar) keeps it repainting: batch live updates.
- **Popups frost without bending.** They grow from a point and are too thickly tinted for a bend to show.
- **In a Safari tab, leave the bottom edge to Safari**, whose own glass bar sits there. Use top controls and one floating button.

Chromium and WebKit are tested on desktop builds. Motion feel at 120 Hz and the WebKit bend on a real iPhone are still on the [device checklist](NOTES.md#needs-a-real-iphone-and-a-mac).

## Accessibility

- Every interactive part is UI SDK's, with its roles, accessible names, focus handling and keyboard maps. Behaviour tests query each component by role and name. Name icon-only controls with `aria-label`.
- Text on glass meets 4.5:1 against the worst backdrop: no blur, pure black or white behind. The selected segment and tab are shown by a fill, never by colour alone.
- `prefers-reduced-motion` stops all motion, `prefers-contrast: more` and `setSolid(true)` give opaque surfaces.

## FAQ

<details>
<summary><b>Why not just <code>backdrop-filter: blur()</code>?</b></summary>

Blur alone is frosted glass. Liquid Glass also bends the backdrop at the rim like a lens, splits colour slightly at the edge and catches light along it. That needs a displacement filter (Chromium) or a WebGL pass (Safari), which [Glisse](https://github.com/0kzh/glisse) provides. Where neither is available the kit falls back to frost, tint and rim light, so it degrades to a good frosted look rather than breaking. Blur also isn't enough for legibility: the kit sets tint floors so text stays at 4.5:1 whatever is behind it.

</details>

<details>
<summary><b>Why build on UI SDK?</b></summary>

The hard part of a component library is behaviour: focus traps, roving focus, typeahead, dismissal, positioning, drawer physics, screen reader semantics. [UI SDK](https://ui-sdk.dev) does that headlessly and exposes state as `data-*` attributes and CSS variables, including the measurements the liquid selection rides on. The kit only styles UI SDK's own parts, so you keep its composition API and its accessibility, and behaviour fixes upstream reach you unchanged.

</details>

<details>
<summary><b>Why Glisse?</b></summary>

It is a small MIT library that renders the glass material in both engines: an SVG displacement filter in Chromium, and a shared WebGL2 canvas in Safari. It takes its tint, blur and saturation from CSS variables, so StyleX tokens drive it. The kit vendors its source in `src/glisse` (its package exports only its components, not the engine underneath): the material, behind `Glass.tsx`, and the press and hold lens its controls are made of, behind `press.ts`, `Selection.tsx` and `Switch.tsx`. Its stylesheet styles those parts by class; UI SDK's parts carry the classes.

</details>

<details>
<summary><b>Why ship source instead of compiled CSS?</b></summary>

StyleX compiles every style in your app, the kit's included, into one deduplicated atomic stylesheet. Shipping source is what lets `createTheme` override the kit's tokens everywhere. The cost is that your build needs the StyleX plugin.

</details>

## Contributing

Issues and pull requests are welcome. Design decisions, measurements and open questions are in [NOTES.md](NOTES.md).

```sh
bun install
bun run dev            # catalogue at /, demo at /demo.html, one component at /harness.html?c=menu
bun run verify         # typecheck, lint (oxlint with type info and StyleX rules), format check
bun run test           # unit and behaviour tests (Vitest, Testing Library)
bun run e2e            # pill alignment in Chromium and WebKit (Playwright; needs the dev server)
bun run e2e:prod       # the production build: no console errors, Glisse's stylesheet in, no stray hidden copies (after build:site)
node e2e/search.mjs    # the docked search on the visual viewport, and tab badges (needs the dev server)
node e2e/menu-move.mjs # an open menu the page moves stays shown (needs the dev server)
bun run build          # verify, build the site into dist/, then the single-file demo
bun run demo           # dist-demo/liquid-glass.html: the demo app in one file, no network loads
bun run readme-assets  # regenerate the README images in .github/assets (needs the dev server)
```

Pull requests run `verify`, `test` and `e2e:prod` in CI. Every push to `main` deploys the catalogue and demo to GitHub Pages, once `e2e:prod` passes on the build.

### Releasing

1. Bump `version` in `package.json`.
2. Add the release to [CHANGELOG.md](CHANGELOG.md).
3. Tag it: `git tag vX.Y.Z`.
4. Push the tag: `git push origin vX.Y.Z`.

## Credits

- [UI SDK](https://ui-sdk.dev): the behaviour under every component.
- [Glisse](https://github.com/0kzh/glisse) by Kelvin Zhang (MIT): the glass material, the press and the hold lens, vendored in `src/glisse` with its licence. Its spring solver was the starting point for `src/motion/spring.ts`.
- [vice-city-ui](https://github.com/AlshehriAli0/vice-city-ui): the model for theming UI SDK one component at a time, with a catalogue and a harness.

## License

[MIT](LICENSE)
