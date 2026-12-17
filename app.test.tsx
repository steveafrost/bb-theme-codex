import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PluginComposerScope } from "@get-bb/plugin-sdk/app";

const state = vi.hoisted(() => ({
  projects: [] as { id: string; name: string; isPersonal: boolean }[],
  scope: { kind: "new-thread", projectId: null } as PluginComposerScope,
  settings: { values: undefined, isLoading: true } as { values: Record<string, unknown> | undefined; isLoading: boolean },
  contentScripts: [] as { id: string; mount: () => () => void }[],
  layoutEffects: [] as (() => void)[],
  passiveEffects: 0,
}));
vi.mock("@get-bb/plugin-sdk/app", () => ({
  definePluginApp: (setup: (app: unknown) => void) => {
    setup({
      contentScripts: { register: (script: { id: string; mount: () => () => void }) => state.contentScripts.push(script) },
      slots: { experimental_appOverlay: () => {}, homepageSection: () => {} },
    });
    return {};
  },
  experimental_useSidebarThreads: () => state,
  useComposer: () => state,
  useSettings: () => state.settings,
}));
// The server renderer does not run effects, so capture them and run them by hand.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useLayoutEffect: (effect: () => void) => void state.layoutEffects.push(effect),
  useEffect: () => void state.passiveEffects++,
}));

import { CACHE_KEY, OptionAttributes, optionAttributesLifecycle, readCachedOptions, Welcome } from "./codex-theme/app";
import * as cat from "./catppuccin-theme/app";

describe("new-thread welcome", () => {
  beforeEach(() => {
    state.projects = [];
    state.scope = { kind: "new-thread", projectId: null };
  });

  it.each([null, "old"])("uses the composer project when the route project is %s", (projectId) => {
    state.projects = [
      { id: "old", name: "Other project", isPersonal: false },
      { id: "current", name: "checkout-web", isPersonal: false },
    ];
    state.scope = { kind: "new-thread", projectId: "current" };
    const html = renderToStaticMarkup(<Welcome projectId={projectId} />);
    expect(html).toContain("What should we build in <span>checkout-web</span>?");
    expect(html).not.toContain("Other project");
  });

  it.each([null, "missing", "personal"])("keeps a useful heading without a named project: %s", (projectId) => {
    state.projects = [
      { id: "personal", name: "Personal", isPersonal: true },
      { id: "old", name: "Previous project", isPersonal: false },
    ];
    state.scope = { kind: "new-thread", projectId };
    expect(renderToStaticMarkup(<Welcome projectId="old" />)).toContain("What should we build?</h1>");
  });

  it("follows project picker changes without a route change", () => {
    state.projects = [
      { id: "first", name: "First project", isPersonal: false },
      { id: "second", name: "Second project", isPersonal: false },
    ];
    state.scope = { kind: "new-thread", projectId: "first" };
    expect(renderToStaticMarkup(<Welcome projectId={null} />)).toContain("First project");
    state.scope = { kind: "new-thread", projectId: "second" };
    const html = renderToStaticMarkup(<Welcome projectId={null} />);
    expect(html).toContain("Second project");
    expect(html).not.toContain("First project");
  });

  it("renders project names as text", () => {
    state.projects = [{ id: "current", name: "<script>test</script>", isPersonal: false }];
    state.scope = { kind: "new-thread", projectId: "current" };
    const html = renderToStaticMarkup(<Welcome projectId="current" />);
    expect(html).toContain("&lt;script&gt;test&lt;/script&gt;");
    expect(html).not.toContain("<script>");
  });
});

describe("cached options", () => {
  const storage = (value: string | null) => ({ getItem: (key: string) => (key === CACHE_KEY ? value : null) });

  it("prefers the shipped cache, including an explicit all-off state", () => {
    const getItem = (key: string) => key === "codex-theme:options" ? "{}" : '{"welcome":true}';
    expect(readCachedOptions({ getItem })).toEqual({});
  });

  it("recovers from a malformed primary cache using the v1 snapshot", () => {
    const getItem = (key: string) => key === CACHE_KEY ? "bad json" : '{"welcome":true,"unknown":true}';
    expect(readCachedOptions({ getItem })).toEqual({ welcome: true });
  });

  it("returns only enabled, known options", () => {
    expect(readCachedOptions(storage(JSON.stringify({ welcome: true, threadStatus: false, bogus: true })))).toEqual({
      welcome: true,
    });
  });

  it.each([null, "not json", "[]", "null"])("falls back to no options for %s", (value) => {
    expect(readCachedOptions(storage(value))).toEqual({});
  });
});


describe("option attributes", () => {
  const attributes = new Set<string>();
  const cache = new Map<string, string>();
  const root = {
    setAttribute: (name: string) => void attributes.add(name),
    removeAttribute: (name: string) => void attributes.delete(name),
  };
  const mount = () => state.contentScripts.find((script) => script.id === "option-attributes")!.mount();
  /** Render the overlay and run its layout effect, as React does before paint. */
  const commit = (Overlay = OptionAttributes) => {
    state.layoutEffects = [];
    state.passiveEffects = 0;
    expect(renderToStaticMarkup(<Overlay />)).toBe("");
    expect(state.layoutEffects).toHaveLength(1);
    state.layoutEffects[0]();
  };

  beforeEach(() => {
    attributes.clear();
    cache.clear();
    optionAttributesLifecycle.disposed = false;
    state.settings = { values: undefined, isLoading: true };
    vi.stubGlobal("document", { documentElement: root });
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => cache.get(key) ?? null,
      setItem: (key: string, value: string) => void cache.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("can mount, update and unload both plugins without leaking settings", () => {
    expect(CACHE_KEY).toBe("codex-theme:options");
    expect(cat.CACHE_KEY).toBe("catppuccin-theme:options");
    cache.set(CACHE_KEY, '{"welcome":true}');
    cache.set(cat.CACHE_KEY, '{"instantSidebar":true}');
    expect(state.contentScripts).toHaveLength(2);
    const cleanups = state.contentScripts.map((script) => script.mount());
    expect(attributes).toEqual(new Set(["data-codex-welcome", "data-catppuccin-instant-sidebar"]));
    state.settings = { values: { composerFooter: true }, isLoading: false };
    commit(cat.OptionAttributes);
    expect(attributes).toEqual(new Set(["data-codex-welcome", "data-catppuccin-composer-footer"]));
    expect(cache.get(CACHE_KEY)).toBe('{"welcome":true}');
    expect(cache.get("catppuccin-theme:options:v1")).toBe('{"composerFooter":true}');
    expect(renderToStaticMarkup(<cat.Welcome projectId={null} />)).toContain('class="catppuccin-welcome"');
    cleanups[1]();
    expect([...attributes]).toEqual(["data-codex-welcome"]);
    cleanups[0]();
    expect(attributes.size).toBe(0);
  });

  it("restores, changes and clears only valid Catppuccin accents", () => {
    const attr = "data-catppuccin-accent";
    const set = vi.spyOn(root, "setAttribute");
    cache.set(cat.CACHE_KEY, '{"accentColor":"Peach"}');
    const cleanup = state.contentScripts[1].mount();
    expect(set).toHaveBeenCalledWith(attr, "Peach");
    state.settings = { values: { accentColor: "Teal", welcome: true }, isLoading: false };
    commit(cat.OptionAttributes);
    expect(set).toHaveBeenCalledWith(attr, "Teal");
    expect(JSON.parse(cache.get(cat.CACHE_KEY)!)).toEqual(state.settings.values);
    expect(readCachedOptions({ getItem: () => cache.get(cat.CACHE_KEY)! })).toEqual({ welcome: true });
    for (const accentColor of ["Mauve", "unknown", true, null]) {
      state.settings.values = { accentColor, welcome: true };
      commit(cat.OptionAttributes);
      expect(attributes).toEqual(new Set(["data-catppuccin-welcome"]));
      expect(JSON.parse(cache.get(cat.CACHE_KEY)!)).toEqual({ welcome: true });
    }
    state.settings.values = { accentColor: "Sky" };
    commit(cat.OptionAttributes);
    cleanup();
    expect(attributes.size).toBe(0);
    set.mockRestore();
  });

  it("applies settings in a layout effect, not after paint", () => {
    state.settings = { values: { welcome: true, outlineOnLeft: true, threadStatus: false }, isLoading: false };
    commit();
    expect(state.passiveEffects).toBe(0);
    expect([...attributes].sort()).toEqual(["data-codex-outline-left", "data-codex-welcome"]);
    expect(JSON.parse(cache.get(CACHE_KEY)!)).toEqual({ welcome: true, outlineOnLeft: true });
  });

  it("works when rendered without the content script", () => {
    expect(optionAttributesLifecycle.disposed).toBe(false);
    state.settings = { values: { instantSidebar: true }, isLoading: false };
    commit();
    expect([...attributes]).toEqual(["data-codex-instant-sidebar"]);
  });

  it("leaves the cached attributes alone while settings load", () => {
    cache.set(CACHE_KEY, JSON.stringify({ welcome: true }));
    mount();
    commit();
    expect([...attributes]).toEqual(["data-codex-welcome"]);
    expect(JSON.parse(cache.get(CACHE_KEY)!)).toEqual({ welcome: true });
  });

  it("uses the v1 cache before paint and refreshes both keys from BB", () => {
    cache.set("codex-theme:options:v1", JSON.stringify({ threadStatus: true }));
    const cleanup = mount();
    expect([...attributes]).toEqual(["data-codex-thread-status"]);
    commit();
    expect([...attributes]).toEqual(["data-codex-thread-status"]);
    state.settings = { values: { composerFooter: true }, isLoading: false };
    commit();
    expect([...attributes]).toEqual(["data-codex-composer-footer"]);
    for (const key of ["codex-theme:options", "codex-theme:options:v1"]) {
      expect(JSON.parse(cache.get(key)!)).toEqual({ composerFooter: true });
    }
    cleanup();
    state.settings = { values: undefined, isLoading: true };
    mount();
    expect([...attributes]).toEqual(["data-codex-composer-footer"]);
    commit();
    expect([...attributes]).toEqual(["data-codex-composer-footer"]);
  });

  it("still applies the settings when storage fails", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    });
    state.settings = { values: { welcome: true }, isLoading: false };
    commit();
    expect([...attributes]).toEqual(["data-codex-welcome"]);
  });

  it("does not write attributes back after the content script cleanup", () => {
    state.settings = { values: { welcome: true }, isLoading: false };
    const cleanup = mount();
    commit();
    expect([...attributes]).toEqual(["data-codex-welcome"]);

    cleanup();
    expect(attributes.size).toBe(0);
    expect(optionAttributesLifecycle.disposed).toBe(true);

    // The overlay is still mounted and its settings change before React unmounts it.
    state.settings = { values: { welcome: true, threadStatus: true }, isLoading: false };
    commit();
    expect(attributes.size).toBe(0);
    expect(JSON.parse(cache.get(CACHE_KEY)!)).toEqual({ welcome: true });
  });

  it("applies settings again after the content script mounts again", () => {
    state.settings = { values: { threadStatus: true }, isLoading: false };
    mount()();
    commit();
    expect(attributes.size).toBe(0);

    mount();
    expect(optionAttributesLifecycle.disposed).toBe(false);
    commit();
    expect([...attributes]).toEqual(["data-codex-thread-status"]);
  });
});
