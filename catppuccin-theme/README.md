# Catppuccin Theme for bb

Use Catppuccin Latte in light mode and Mocha in dark mode, including code and terminal colors. This plugin shares the [Codex Theme](https://github.com/steveafrost/bb-theme-codex) layout and spacing. It doesn't require Codex Theme.

```bash
bb plugin install git:https://github.com/steveafrost/bb-theme-codex.git --subdirectory catppuccin-theme --yes
bb theme set plugin:catppuccin-theme:catppuccin
```

The install selects Catppuccin if you use BB's default palette. Otherwise, use the second command or select Catppuccin in Settings → Appearance.

Settings → Plugins → Catppuccin Theme has seven optional changes: the centered welcome, composer footer, left outline, instant sidebar, hidden empty sections, thread status indicators, and filled navigation icons. They start off and don't affect Codex Theme.

To build this directory alone, run `bb plugin build`. To change the layout or behavior, edit the shared sources in the repository root and run `npm run build:themes` there. Edit colors in `palettes/catppuccin.css`.
