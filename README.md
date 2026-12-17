# Codex Theme for bb

Two independent bb plugins share the Codex layout, spacing, and seven optional switches.
**Codex Theme** uses the default Codex Desktop colors. [**Catppuccin Theme**](catppuccin-theme/) uses Latte in light mode and Mocha in dark mode.

## Features

- **Codex / ChatGPT Typography**: Uses the macOS system font (`SF Pro`) matching the desktop app, with tuned `430` text weight and a 14px type scale.
- **Codex Left Rail**: Glyphs at 18px (22.5px on touch) inside 34px controls (larger hover pills) with a tight 4px row gap, in a 52px rail.
- **Codex Send Indicator Arrow**: Replaces the return icon (`CornerDownLeft`) with the upward send arrow from Codex (`arrow-up-lg-light-20`).
- **Codex Composer Geometry**:
  - `26px` rounded container corners (matching Codex's `calc(var(--spacing) * 7)` radius).
  - Compact box height with symmetric padding, so text and action buttons share one centerline.
  - Circular `32px` send button (`rounded-full`).
- **Codex colors**: White canvas in light mode. In dark mode the canvas is `#181818`, the sidebar is `#141414`, and the composer is `#363636`. Default dark text is `#dfdfdf`, not the white ink used for contrast calculations.
- **Codex Context Menus & Dropdowns**:
  - `16px` rounded container corners (matching Codex's `--menu-radius: var(--radius-2xl)`).
  - Concentric `10px` rounded menu items with tuned padding, hover states, and preserved destructive actions.
- **Codex Notification Popups**:
  - `16px` rounded toast containers matching Codex alert geometry.
  - On phones the toast layer is sized to its cards and ignores taps, so a notification never blocks typing, scrolling, or the composer behind it.
  - Semantic icon accents, clean typography, and pill action buttons.
- **Decluttered View**: Removes the top-right collapse chevron and bottom composer footer for a minimal, focused prompt area.
- **Contained wide tables**: Tables stay in the message column, scroll sideways, and fade at the right edge until the last column.
- **Quieter menus**: Menus fade in and settle by 2px instead of zooming, and skip the animation with reduced motion.

## Palettes

Select a palette in Settings → Appearance. Codex Theme adds the first two. Catppuccin Theme adds the third.

| Theme | Colors | Code highlighting |
| --- | --- | --- |
| **Codex** (`plugin:codex-theme:codex`) | Codex Desktop light / dark | Codex colors for common syntax scopes |
| **Codex (BB colors)** (`plugin:codex-theme:codex-bb`) | BB's default light and dark palette | Pierre |
| **Catppuccin** (`plugin:catppuccin-theme:catppuccin`) | Latte / Mocha | Catppuccin Latte / Mocha |

The Codex colors and terminal tokens follow Desktop 26.1212.42035. BB has different UI controls, so the mapping isn't pixel-for-pixel. The code themes map the editor colors to common TextMate scopes. They don't include Desktop's language-specific rules.

## Optional changes

Open Settings → Plugins → Codex Theme or Catppuccin Theme. All switches default to off.
Catppuccin also has an **Accent color** dropdown. Choose one of 14 colors (default: Mauve). The shade follows light and dark mode.

The two Codex palettes share settings. Catppuccin keeps its own settings, even when you install both plugins.
If you used Mocha in an earlier Codex release, install Catppuccin and set its switches separately.

From the CLI, use `bb plugin config codex-theme set <key> true` or substitute `catppuccin-theme`. Use `false` to turn it off.

| Setting | Key | What it does |
| --- | --- | --- |
| Center the new thread welcome | `welcome` | Show a greeting and move the composer down in windows at least 768 × 480 px. |
| Show the composer footer | `composerFooter` | Show the environment and context ring below replies, without the new thread button. |
| Move the thread outline left | `outlineOnLeft` | BB’s built-in outline opens toward the messages. |
| Instant sidebar | `instantSidebar` | Skip animations when opening or closing the sidebar and its sections. |
| Hide empty sidebar sections | `hideEmptySections` | Collapsed sections keep their headings. |
| Use thread status dots and rings | `threadStatus` | In BB’s thread list, blue dots mark unread finished threads. Rings mark work in progress. |
| Fill the active navigation icon | `filledNavIcons` | Highlight the current page in the navigation rail. |

The BB colors palette, the optional changes, the table and menu refinements come from
[Jaryd Diamond](https://github.com/jarydo)'s bb-codex fork, folded back in as options.

## Installation

### As a plugin (recommended)

Install either plugin or both:

```bash
bb plugin install git:https://github.com/steveafrost/bb-theme-codex.git --yes
bb plugin install git:https://github.com/steveafrost/bb-theme-codex.git --subdirectory catppuccin-theme --yes
```

Each fresh install selects its palette only if you still use BB's default.
To switch later, use Settings → Appearance or `bb theme set` with an ID from the table above.

### As a custom theme directory

Clone into your custom themes directory and activate it. The folder name is the
displayed theme name:

```bash
git clone https://github.com/steveafrost/bb-theme-codex.git ~/.bb/theme/Codex
bb theme set Codex
```

Either way the theme takes effect immediately in running windows without a restart.
The custom theme directory gets only the Codex theme, without the optional
changes: those need the plugin's settings and app entry.

Pick one. If the plugin is installed, use the plugin alone — a clone of this repo
sitting in the custom themes directory is a second copy of the same `theme.css`
that drifts the moment one is updated without the other.

## Updating

```bash
bb plugin update codex-theme
bb plugin update catppuccin-theme
git -C ~/.bb/theme/Codex pull    # custom theme directory
```

### Stuck on 0.1.x?

If you installed from the marketplace before v0.2.0, `bb plugin update` will keep
reporting you are current even though newer releases exist. That install recorded
a `^0.1.0` range, and bb resolves updates against the range stored at install
time rather than the range the marketplace advertises today, so nothing from the
0.2 line is visible to it. `bb` also refuses to change an installed plugin's
source in place, so re-installing over the top fails with *"already installed
from…"*.

Remove and install again to move to the 0.2 line:

```bash
bb plugin config codex-theme --json   # note your settings first
bb plugin remove codex-theme
bb plugin install codex-theme --yes
```

**Removal deletes the plugin's settings**, so re-enable the optional changes you
had on once it is back. The new install records a `>=0.1.0 <1.0.0` range and
updates normally from then on.

Installs made with the plain `git:` command above are unaffected — that records
the default branch, not a range, and has always tracked `main`.

## Reset / Uninstall

```bash
bb plugin remove codex-theme     # or catppuccin-theme
bb theme reset                   # back to the default theme
```

## Layout

| Path | Purpose |
| --- | --- |
| `theme.css` | The Codex theme: palette, layout, and the optional blocks. The layout source for all three palettes. |
| `palettes/bb.css` / `palettes/catppuccin.css` | Replacements for each `/* @region */` block in `theme.css`. |
| `catppuccin-theme/` | Standalone plugin. Edit its manifest, icon, README, and accent setting (`options.ts`) here. Generate its other files from the root. |
| `scripts/syntax.mjs` | Codex syntax colors and scope mappings. Generates `syntax/*.json`. |
| `theme-bb.css` | Generated **Codex (BB colors)** theme. Do not edit; run `npm run build:themes`. |
| `options.ts` | The optional changes: setting keys, labels, and the `data-codex-*` attribute each one sets on `<html>`. |
| `server.ts` | Declares the settings. |
| `app.tsx` / `app.css` | Mirrors the settings onto `<html>` (cached so they apply at startup) and renders the new-thread welcome. |
| `bb-logo.ts` | BB's logo for the welcome. |
| `theme.json` | Code-theme pairing for the custom-theme-directory install (same JSON files as the plugin). |
| `package.json` | Plugin manifest: both `bb.themes`, `bb.server`, and `bb.app`. |
| `assets/icon.svg` | Plugin icon shown in bb's plugin list and the marketplace. |

Custom theme CSS is injected unlayered, so it beats bb's `@layer base` defaults and
no bb source change is ever needed. An optional change is a block in `theme.css`
whose selectors all start with `:root[data-codex-<name>]`, plus an entry in
`options.ts`.

## Development

```bash
npm ci
npm run build:themes             # regenerate both variants and the syntax files
node scripts/build-themes.mjs --check
npm run typecheck
npm test
bb plugin build
(cd catppuccin-theme && bb plugin build)
```

Commit generated files with their sources. BB can build the Catppuccin subdirectory alone, without a checkout of the parent or a generation step.
