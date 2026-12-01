# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/). Releases are git tags (`vX.Y.Z`); install one with `bun add github:Radwan-Albahrani/liquid-glass-ui#vX.Y.Z`.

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

[0.1.0]: https://github.com/Radwan-Albahrani/liquid-glass-ui/releases/tag/v0.1.0
