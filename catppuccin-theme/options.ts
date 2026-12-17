// The generated switches are shared with Codex. Only this plugin has an accent.
import * as shared from "./shared-options";

export { OPTIONS } from "./shared-options";

const accents = [
  "Rosewater", "Flamingo", "Pink", "Mauve", "Red", "Maroon", "Peach",
  "Yellow", "Green", "Teal", "Sky", "Sapphire", "Blue", "Lavender",
];

export const settings = {
  accentColor: {
    type: "select" as const,
    label: "Accent color",
    description: "Use the matching Latte and Mocha shades for primary actions, selections and focus rings.",
    options: accents,
    default: "Mauve",
  },
  ...shared.settings,
};

export type OptionValues = shared.OptionValues & { accentColor?: string };

export function enabledOptions(values: Record<string, unknown> | undefined): OptionValues {
  const enabled: OptionValues = shared.enabledOptions(values);
  const accent = values?.accentColor;
  // Mauve is the CSS fallback, including before settings load and with older caches.
  if (typeof accent === "string" && accent !== settings.accentColor.default && accents.includes(accent)) {
    enabled.accentColor = accent;
  }
  return enabled;
}

export function applyOptions(root: Element, enabled: OptionValues): void {
  shared.applyOptions(root, enabled);
  if (enabled.accentColor) root.setAttribute("data-catppuccin-accent", enabled.accentColor);
  else root.removeAttribute("data-catppuccin-accent");
}
