# Catppuccin

Use Catppuccin Latte in light mode and Mocha in dark mode, including code and terminal colors. This plugin shares the [Codex Theme](https://github.com/steveafrost/bb-themes/tree/main/codex-theme) layout and spacing. It doesn't require Codex Theme.

![Catppuccin Mocha in BB](./screenshots/mocha.jpg)

![Catppuccin Latte in BB](./screenshots/latte.jpg)

```bash
bb plugin install git:https://github.com/steveafrost/bb-themes.git --subdirectory catppuccin-theme --yes
bb theme set plugin:catppuccin-theme:catppuccin
```

The install selects Catppuccin if you use BB's default palette. Otherwise, use the second command or select Catppuccin in Settings → Appearance.

In Settings → Plugins → Catppuccin, choose **Accent color** for primary actions, active navigation, selections and focus rings. All 14 colors have a Latte and a Mocha shade. Mauve is the default. Status, code and terminal colors stay the same.

The plugin also has seven optional changes: the centered welcome, composer footer, left outline, instant sidebar, hidden empty sections, thread status indicators, and filled navigation icons. They start off and don't affect Codex Theme.

![Catppuccin settings in BB](./screenshots/settings.jpg)

To build this directory alone, run `bb plugin build`. To change the layout or behavior, edit the shared sources in the repository root and run `npm run build:themes` there. Edit colors in `shared/palettes/catppuccin.css`.
