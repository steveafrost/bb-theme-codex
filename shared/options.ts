// Optional changes, from Jaryd Diamond's bb-codex. Each one is a boolean plugin
// setting. The app adds its attribute to <html> and the active palette
// applies the matching CSS. All default to off.
export const OPTIONS = {
  // New threads and conversation layout
  welcome: {
    attribute: "data-codex-welcome",
    label: "Center the new thread welcome",
    description: "Show a greeting and move the composer down in windows at least 768 × 480 px.",
  },
  composerFooter: {
    attribute: "data-codex-composer-footer",
    label: "Show the composer footer",
    description: "Show the environment and context ring below replies, without the new thread button.",
  },
  outlineOnLeft: {
    attribute: "data-codex-outline-left",
    label: "Move the thread outline left",
    description: "BB’s built-in outline opens toward the messages.",
  },
  // Sidebar and navigation
  instantSidebar: {
    attribute: "data-codex-instant-sidebar",
    label: "Instant sidebar",
    description: "Skip animations when opening or closing the sidebar and its sections.",
  },
  hideEmptySections: {
    attribute: "data-codex-hide-empty-sections",
    label: "Hide empty sidebar sections",
    description: "Collapsed sections keep their headings.",
  },
  threadStatus: {
    attribute: "data-codex-thread-status",
    label: "Use thread status dots and rings",
    description: "In BB’s thread list, blue dots mark unread finished threads. Rings mark work in progress.",
  },
  filledNavIcons: {
    attribute: "data-codex-filled-nav-icons",
    label: "Fill the active navigation icon",
    description: "Highlight the current page in the navigation rail.",
  },
} as const;

export type OptionKey = keyof typeof OPTIONS;
export type OptionValues = Partial<Record<OptionKey, boolean>>;

export const OPTION_KEYS = Object.keys(OPTIONS) as OptionKey[];

type BooleanSetting = { type: "boolean"; label: string; description: string; default: boolean };

export const settings = Object.fromEntries(
  OPTION_KEYS.map((key) => [
    key,
    { type: "boolean", label: OPTIONS[key].label, description: OPTIONS[key].description, default: false },
  ]),
) as Record<OptionKey, BooleanSetting>;

/** Pick the enabled options out of raw settings values. */
export function enabledOptions(values: Record<string, unknown> | undefined): OptionValues {
  const enabled: OptionValues = {};
  for (const key of OPTION_KEYS) if (values?.[key] === true) enabled[key] = true;
  return enabled;
}

/** Make <html> carry exactly the attributes of the enabled options. */
export function applyOptions(root: Element, enabled: OptionValues): void {
  for (const key of OPTION_KEYS) {
    const { attribute } = OPTIONS[key];
    if (enabled[key]) root.setAttribute(attribute, "");
    else root.removeAttribute(attribute);
  }
}
