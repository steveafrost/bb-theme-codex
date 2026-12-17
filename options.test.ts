import { describe, expect, it, vi } from "vitest";
import codex from "./codex-theme/server";
import catppuccin from "./catppuccin-theme/server";
import { OPTIONS as CAT_OPTIONS } from "./catppuccin-theme/options";
import { applyOptions, enabledOptions, OPTION_KEYS, OPTIONS } from "./codex-theme/options";

function fakeRoot(initial: string[] = []) {
  const attributes = new Set(initial);
  return {
    attributes,
    setAttribute: (name: string) => void attributes.add(name),
    removeAttribute: (name: string) => void attributes.delete(name),
  } as unknown as Element & { attributes: Set<string> };
}

describe("options", () => {
  it("uses a distinct data-codex-* attribute per option", () => {
    const attributes = OPTION_KEYS.map((key) => OPTIONS[key].attribute);
    expect(new Set(attributes).size).toBe(attributes.length);
    for (const attribute of attributes) expect(attribute).toMatch(/^data-codex-[a-z-]+$/);
  });

  it("keeps identical settings with separate attribute namespaces", () => {
    expect(Object.keys(CAT_OPTIONS)).toEqual(OPTION_KEYS);
    for (const key of OPTION_KEYS) {
      expect(CAT_OPTIONS[key]).toEqual({
        ...OPTIONS[key], attribute: OPTIONS[key].attribute.replace("data-codex-", "data-catppuccin-"),
      });
    }
  });

  it("treats only `true` as enabled", () => {
    expect(enabledOptions({ welcome: true, instantSidebar: "true", threadStatus: 1, other: true })).toEqual({
      welcome: true,
    });
    expect(enabledOptions(undefined)).toEqual({});
  });

  it("sets enabled attributes and removes the rest", () => {
    const root = fakeRoot(["data-codex-thread-status", "class"]);
    applyOptions(root, { welcome: true, outlineOnLeft: true });
    expect([...root.attributes].sort()).toEqual(["class", "data-codex-outline-left", "data-codex-welcome"]);
    applyOptions(root, {});
    expect([...root.attributes]).toEqual(["class"]);
  });
});

describe.each([
  { plugin: codex, own: "plugin:codex-theme:codex", other: "plugin:catppuccin-theme:catppuccin" },
  { plugin: catppuccin, own: "plugin:catppuccin-theme:catppuccin", other: "plugin:codex-theme:codex" },
])("$own", ({ plugin, own, other }) => {
  it("activates only on the default palette and never displaces the other plugin", async () => {
    const onInstall = vi.fn();
    const theme = { get: vi.fn(), set: vi.fn() };
    await plugin({
      settings: { define: vi.fn() }, log: { info: vi.fn() }, onInstall, sdk: { theme },
    } as unknown as Parameters<typeof plugin>[0]);
    const install = onInstall.mock.calls[0][0];
    theme.get.mockResolvedValue({ themeId: other });
    await install();
    expect(theme.set).not.toHaveBeenCalled();
    theme.get.mockResolvedValue({ themeId: "default" });
    await install();
    expect(theme.set).toHaveBeenCalledWith(own);
  });

  it("keeps the seven CLI switches off by default and groups related controls", async () => {
    const define = vi.fn();
    await plugin({
      settings: { define },
      log: { info: vi.fn() },
      onInstall: vi.fn(),
    } as unknown as Parameters<typeof plugin>[0]);
    expect(define).toHaveBeenCalledOnce();
    const { accentColor, ...schema } = define.mock.calls[0][0];
    if (plugin === catppuccin) {
      expect(accentColor).toMatchObject({
        type: "select", label: "Accent color", default: "Mauve",
        options: [
          "Rosewater", "Flamingo", "Pink", "Mauve", "Red", "Maroon", "Peach",
          "Yellow", "Green", "Teal", "Sky", "Sapphire", "Blue", "Lavender",
        ],
      });
    } else {
      expect(accentColor).toBeUndefined();
    }
    expect(Object.keys(schema)).toEqual([
      "welcome", "composerFooter", "outlineOnLeft",
      "instantSidebar", "hideEmptySections", "threadStatus", "filledNavIcons",
    ]);
    for (const descriptor of Object.values(schema)) {
      expect(descriptor).toMatchObject({ type: "boolean", default: false });
    }
  });
});
