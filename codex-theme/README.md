# Codex Theme for BB

Use Codex Desktop colors, typography and spacing in BB. Select **Codex** in Settings → Appearance for light and dark colors with matching code themes.

If you used **Codex (BB colors)**, select **Codex** after the update. Version 0.3.1 removes the extra palette.

```bash
bb plugin install git:https://github.com/steveafrost/bb-themes.git --subdirectory codex-theme --yes
bb theme set plugin:codex-theme:codex
```

Open Settings → Plugins → Codex Theme to change the welcome, composer footer, thread outline, sidebar, status indicators and navigation icons. All seven switches start off.

This plugin builds on its own with `bb plugin build`. See the [repository guide](https://github.com/steveafrost/bb-themes#development) to change the shared layout or settings.
