# BB themes

Two independent bb plugins share the Codex layout, spacing, and seven optional switches.
[**Codex Theme**](codex-theme/) uses the default Codex Desktop colors. [**Catppuccin Theme**](catppuccin-theme/) uses Latte in light mode and Mocha in dark mode.

## Features

- **Codex / ChatGPT Typography**: Uses the macOS system font (`SF Pro`) matching the desktop app, with tuned `430` text weight and a 14px type scale.
- **Codex Left Rail**: Glyphs at 18px (22.5px on touch) inside 34px controls (larger hover pills) with a tight 4px row gap, in a 52px rail.
- **Codex Send Indicator Arrow**: Replaces the return icon (`CornerDownLeft`) with the upward send arrow from Codex (`arrow-up-lg-light-20`).
- **Codex Composer Geometry**:
  - `20px` rounded corners and a soft shadow.
  - Compact box height with symmetric padding, so text and action buttons share one centerline.
  - Circular `32px` send button (`rounded-full`).
- **Codex colors**: White canvas, `#fefefe` sidebar with a `#f2f2f2` divider, and neutral message bubbles in light mode. In dark mode the canvas is `#181818`, the sidebar is `#141414`, and the composer is `#363636`. Default dark text is `#dfdfdf`, not the white ink used for contrast calculations.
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

Select a palette in Settings → Appearance. Each plugin adds one entry. Choose the Catppuccin entry marked `catppuccin-theme` rather than BB’s built-in palette.

| Theme | Colors | Code highlighting |
| --- | --- | --- |
| **Codex** (`plugin:codex-theme:codex`) | Codex Desktop light / dark | Codex colors for common syntax scopes |
| **Catppuccin** (`plugin:catppuccin-theme:catppuccin`) | Latte / Mocha | Catppuccin Latte / Mocha |

The Codex colors and terminal tokens follow Desktop 26.1212.42035. BB has different UI controls, so the mapping isn't pixel-for-pixel. The code themes map the editor colors to common TextMate scopes. They don't include Desktop's language-specific rules.

## Optional changes

Open Settings → Plugins → Codex Theme or Catppuccin Theme. All switches default to off.
Catppuccin also has an **Accent color** dropdown. Choose one of 14 colors (default: Mauve). The shade follows light and dark mode.

Each plugin keeps its own settings.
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

The optional changes and the table and menu refinements come from
[Jaryd Diamond](https://github.com/jarydo)'s bb-codex fork, folded back in as options.

## Installation

### As a plugin (recommended)

Install either plugin or both:

```bash
bb plugin install git:https://github.com/steveafrost/bb-themes.git --subdirectory codex-theme --yes
bb plugin install git:https://github.com/steveafrost/bb-themes.git --subdirectory catppuccin-theme --yes
```

Each fresh install selects its palette only if you still use BB's default.
To switch later, use Settings → Appearance or `bb theme set` with an ID from the table above.

### As a custom theme directory

Clone into your custom themes directory and activate it. The folder name is the
displayed theme name:

```bash
git clone https://github.com/steveafrost/bb-themes.git ~/.bb/theme/Codex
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

If you used **Codex (BB colors)**, select **Codex** in Settings → Appearance after the update. Version 0.3.1 removes the extra palette.

Existing Git installs keep their original source, tag prefix and version range. Root installs still load Codex. A range such as `^0.1.0` does not include 0.2 or later. Save your settings with `bb plugin config codex-theme --json` before you remove a plugin to switch sources. Removal deletes its settings.

## Reset / Uninstall

```bash
bb plugin remove codex-theme     # or catppuccin-theme
bb theme reset                   # back to the default theme
```

## Repository layout

- [`.bb/plugins.json`](.bb/plugins.json) lists the two independent plugins. Use `codex-theme/vX.Y.Z` and `catppuccin-theme/vX.Y.Z` for their release tags.
- Edit each plugin’s manifest, icon and README in its directory. Catppuccin also has its own accent setting in `catppuccin-theme/options.ts`.
- Edit the shared layout and default Codex colors in the root `theme.css`. The other palettes replace its named regions with colors from `shared/palettes/`.
- Edit the welcome, settings and logo in `shared/`. The generator gives each plugin its own settings and CSS selectors.
- Edit the Codex syntax colors in `scripts/syntax.mjs`.
- Keep the root manifest compatible with Codex for existing installs. The root `theme.css`, `theme.json` and `syntax/` also support custom theme directories.

## Development

```bash
npm ci
npm run build:themes             # regenerate both variants and the syntax files
node scripts/build-themes.mjs --check
npm run typecheck
npm test
npm run build                    # build both plugins
bb plugin build                  # check the legacy root install
```

Commit generated files with their sources. BB can build either plugin directory on its own, without the parent directory or a generation step.
