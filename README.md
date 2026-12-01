# Liquid Glass UI

Liquid Glass components for React, built on [UI SDK](https://ui-sdk.dev).

UI SDK supplies the behaviour: keyboard, focus, ARIA, dismissal, dragging and sheet physics. This kit themes UI SDK's own parts through their state attributes and CSS variables. The glass material comes from [Glisse](https://github.com/0kzh/glisse), the motion from one spring helper, and the look from StyleX tokens you can override.

- **Glass only where it floats.** Bars, circles, segmented controls, menus, sheets, toasts and the floating button are glass. Cards, rows and fields stay solid and use the same design language.
- **A liquid selection.** One indicator engine drives the segmented control, tabs, the sidebar and the menu highlight. It moves to the box UI SDK measures, at any width. Its two edges ride separate springs, so it stretches toward its target and then settles. It lifts into a lens while moving or pressed, and you can drag it.
- **Springs, not curves.** One closed-form spring (stiffness, damping, mass) keeps its velocity when interrupted. The same springs are sampled into CSS `linear()` easings, so popups and toasts run on the compositor. Only `transform` and `opacity` animate, and nothing animates under `prefers-reduced-motion`.
- **Readable glass.** Tints have a contrast floor, and a test checks it in both themes. Surfaces turn solid under `prefers-contrast: more` and with the kit's Solid switch.

## Demo

- `bun run dev`, then open `http://localhost:4320/` for the catalogue and `/demo.html` for the demo app.
- `bun run demo` writes a single self-contained page, `dist-demo/liquid-glass.html`, with no network loads. Open it on a phone.

## Install

```sh
bun add liquid-glass-ui-sdk @ui-sdk/react@0.1.0-beta.19 @ui-sdk/core@0.1.0-beta.19 @stylexjs/stylex@0.19.2 react react-dom
```

The package ships its TypeScript and StyleX **source**, not prebuilt CSS. Your StyleX build compiles it with your own styles, so you end up with one atomic stylesheet, and `createTheme` overrides reach every component. That means your app needs StyleX set up:

```ts
// vite.config.ts
import stylex from '@stylexjs/unplugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({ plugins: [stylex.vite(), react()] });
```

Add the kit's base stylesheet once. It declares UI SDK's cascade layer, maps `data-theme` to `color-scheme`, and sets the body:

```ts
import 'liquid-glass-ui-sdk/base.css';
```

Give the project a `browserslist` that supports `light-dark()`, such as `chrome >= 123, safari >= 17.5, ios_saf >= 17.5, firefox >= 120`. Otherwise StyleX's CSS step rewrites `light-dark()` into a fallback that ignores the theme.

## Use

Each component keeps UI SDK's composition: a root and its parts, themed.

```tsx
import {
  Button,
  Icon,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  SegmentedControl,
  SegmentedControlItem,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  Toaster,
  toast,
} from 'liquid-glass-ui-sdk';

export function Inbox() {
  return (
    <>
      <SegmentedControl aria-label="Show" defaultValue="all" glass stretch>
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

      <Sheet>
        <SheetTrigger variant="filled">Review</SheetTrigger>
        <SheetContent>
          <SheetTitle>Send invoice #2041?</SheetTitle>
          <SheetClose variant="filled">Approve</SheetClose>
        </SheetContent>
      </Sheet>

      <Toaster />
    </>
  );
}
```

Mark the content that glass floats over, so WebKit can bend it too (see below):

```tsx
import { backdrop } from 'liquid-glass-ui-sdk';

<main {...backdrop}>…</main>;
```

### Components

| Component                                                                                                                                                                   | UI SDK part it themes                                       |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `Glass`, `GlassLayer`                                                                                                                                                       | none (Glisse's material behind any element)                 |
| `Button`, `FloatingButton`                                                                                                                                                  | `button`                                                    |
| `SegmentedControl`, `SegmentedControlItem`                                                                                                                                  | `segmented-control` (its indicator part does the measuring) |
| `Tabs`, `TabsList`, `TabsTab`, `TabsTabIcon`, `TabsPanel`                                                                                                                   | `tabs`                                                      |
| `Menu`, `MenuTrigger`, `MenuContent`, `MenuItem`, `MenuItemIcon`, `MenuRadioItem`, `MenuCheckboxItem`, `MenuGroup`, `MenuGroupLabel`, `MenuSeparator`, `MenuContextTrigger` | `menu`                                                      |
| `Sheet`, `SheetTrigger`, `SheetContent`, `SheetTitle`, `SheetDescription`, `SheetClose`, `SheetOutlet`                                                                      | `drawer`                                                    |
| `Dialog`, `DialogTrigger`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`, `ConfirmDialog`                                                              | `dialog`, `alert-dialog`                                    |
| `Toaster`, `toast`                                                                                                                                                          | `toast`                                                     |
| `Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverTitle`, `PopoverDescription`, `Tooltip`                                                                              | `popover`, `tooltip`                                        |
| `Select`, `SelectTrigger`, `SelectContent`, `SelectItem`                                                                                                                    | `select`                                                    |
| `Toolbar`, `ToolbarGroup`, `ToolbarButton`, `ToolbarSeparator`, `ToolbarTitle`                                                                                              | `toolbar`                                                   |
| `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `Input`, `Textarea`, `SearchField`                                                                                 | `field`, `input`, `textarea`                                |
| `Switch`                                                                                                                                                                    | `switch`                                                    |
| `Checkbox`, `CheckboxRow`, `RadioGroup`, `Radio`, `RadioRow`, `RadioCard`, `ChipGroup`                                                                                      | `checkbox`, `radio`, `toggle`                               |
| `Progress`, `Meter`                                                                                                                                                         | `progress`, `meter`                                         |
| `Avatar`                                                                                                                                                                    | `avatar`                                                    |
| `Disclosure`                                                                                                                                                                | `collapsible`                                               |
| `TopBar`, `LargeTitle`, `ScrollEdge`                                                                                                                                        | none (scroll-linked large title and progressive edge blur)  |
| `Sidebar`, `SidebarNav`, `SidebarItem`                                                                                                                                      | none (links, with the shared liquid selection)              |
| `Card`, `List`, `Row`, `Pill`, `Badge`, `Count`, `Tag`, `Skeleton`, `Icon`                                                                                                  | none (solid content)                                        |

### Theming

All tokens live in `src/tokens/tokens.stylex.ts` as `defineVars` groups: `colors`, `glass`, `space`, `radius`, `text` and `font`. Override any of them with `createTheme` on a root element:

```ts
import * as stylex from '@stylexjs/stylex';
import { colors, glass } from 'liquid-glass-ui-sdk/tokens.stylex';

export const brand = stylex.createTheme(colors, {
  accent: 'light-dark(#7a3ee0, #b48cff)',
  accentFill: 'light-dark(#6c2bd9, #7d3be8)',
});
export const clearer = stylex.createTheme(glass, { tint: 'light-dark(rgb(250 250 252 / 0.72), rgb(32 32 36 / 0.72))' });
```

Each colour is `light-dark(light, dark)`, so the theme follows `color-scheme`. `setTheme('light' | 'dark' | 'system')` sets `data-theme` on `<html>`, and `base.css` turns that into `color-scheme`. Keep tints at or above the floors (0.72 behind labels, 0.82 behind muted or accent text). `bun run test` checks them.

`setSolid(true)` makes every glass surface opaque, with a visible edge, and turns refraction off. Offer it as a setting, because Safari doesn't report Reduce Transparency. `prefers-contrast: more` turns glass solid on its own.

### Motion

`createSpring(value, config, paint)` returns a spring on a shared `requestAnimationFrame` loop. `set(target)` keeps the current velocity. The presets are in `src/motion/presets.ts`. `springEasing(config)` turns a spring into a CSS `linear()` easing and a duration. `scripts/gen-easings.ts` writes those easings into `src/tokens/motion.stylex.ts` for StyleX, and a test fails if the two drift apart.

## Browser support

|                           | Glass                  | Bend (refraction)                                                                                           | Notes                                                       |
| ------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Chrome / Edge 123+        | frost, tint, rim light | yes: `backdrop-filter: url()` with dispersion; surfaces over 80,000 px² frost only                          | the richest version                                         |
| Safari 17.5+ (macOS, iOS) | frost, tint, rim light | over content marked with `backdrop` (Glisse paints it once into one shared WebGL2 canvas and bends the rim) | Safari can't filter a backdrop with SVG (WebKit bug 245510) |
| Firefox 120+              | frost, tint            | no                                                                                                          |                                                             |

Notes for WebKit:

- **Mark the scrolling content** with `backdrop`, and keep it under about 5,000 CSS px tall on a phone (Glisse's 8 megapixel texture limit), or window it.
- **Content that changes repaints the texture.** Batch live updates.
- **Popups frost without bending** (`GlassLayer flat`). They grow from a point and are too thickly tinted for a bend to show.
- **In a Safari tab, leave the bottom edge to Safari.** Its own glass bar sits there. Use top controls and one floating button.

## Accessibility

- Every interactive part is UI SDK's, with its roles, names, focus and keyboard maps. Name icon-only controls with `aria-label`.
- Text on glass meets 4.5:1 against the worst backdrop (no blur, pure black or white behind). The selected segment and tab are shown by a fill, never by colour alone.
- Under `prefers-reduced-motion`, springs jump to their end and transitions take no time. The menu highlight falls back to a plain fill.
- `prefers-contrast: more` and `setSolid(true)` give opaque surfaces.

## Develop

```sh
bun install
bun run dev        # catalogue at /, demo app at /demo.html, one component at /harness.html?c=segmented
bun run verify     # typecheck, lint, format check
bun run test       # unit and behaviour tests (Vitest, Testing Library)
bun run e2e        # pill alignment in Chromium and WebKit (Playwright; needs the dev server)
bun run build      # verify, build the site, then the single-file demo
```

## Credits

- [UI SDK](https://ui-sdk.dev): the behaviour under every component.
- [Glisse](https://github.com/0kzh/glisse) by Kelvin Zhang (MIT): the glass material. Its spring solver was the starting point for `src/motion/spring.ts`.
- [vice-city-ui](https://github.com/AlshehriAli0/vice-city-ui): the model for theming UI SDK one component at a time, with a catalogue and a harness.

## License

MIT
