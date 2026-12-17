import { readFileSync } from "node:fs";
import { parse } from "postcss";
import { describe, expect, it } from "vitest";
import { OPTION_KEYS, OPTIONS } from "./codex-theme/options";
import { settings as catSettings } from "./catppuccin-theme/options";
// @ts-expect-error — plain ESM build script without types.
import { buildTheme, generatedFiles, regions } from "./scripts/themes.mjs";

const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
const readCodex = (file: string) => read(`./codex-theme/${file}`);
const theme = readCodex("theme.css");
const themeBb = readCodex("theme-bb.css");
const palette = read("./shared/palettes/bb.css");
const manifest = JSON.parse(readCodex("package.json"));
const cat = read("./catppuccin-theme/theme.css");
const catManifest = JSON.parse(read("./catppuccin-theme/package.json"));

const luminance = (hex: string) => hex.match(/\w\w/g)!.reduce((sum, pair, i) => {
  const channel = parseInt(pair, 16) / 255;
  const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  return sum + [0.2126, 0.7152, 0.0722][i] * linear;
}, 0);

describe("theme files", () => {
  it("indexes both independent plugin directories under their existing IDs", () => {
    const collection = JSON.parse(read("./.bb/plugins.json"));
    expect(collection.schemaVersion).toBe(1);
    expect(collection.plugins).toEqual(["codex-theme", "catppuccin-theme"].map(name => ({
      name, source: `./${name}`,
    })));
    for (const { name, source } of collection.plugins) {
      const pkg = JSON.parse(read(`${source}/package.json`));
      expect(pkg.name).toBe(`bb-plugin-${name}`);
      for (const entry of [pkg.bb.server, pkg.bb.app, pkg.bb.branding.icon, ...pkg.bb.themes.map((t: {css: string}) => t.css)]) {
        expect(entry).toMatch(/^\.\//);
        expect(entry).not.toContain("..");
        expect(read(`${source}/${entry}`)).not.toBe("");
      }
    }
  });

  it("keeps root Codex installs compatible with the standalone plugin", () => {
    const root = JSON.parse(read("./package.json"));
    expect(root.name).toBe(manifest.name);
    expect(root.version).toBe(manifest.version);
    expect(root.engines).toEqual(manifest.engines);
    expect(JSON.stringify(root.bb).replaceAll("./codex-theme/", "./")).toEqual(JSON.stringify(manifest.bb));
    for (const { css } of root.bb.themes) expect(readCodex(css.replace("./codex-theme/", "./"))).toContain(read(css));
  });

  it("keeps both standalone plugins and the syntax files up to date", () => {
    for (const [file, expected] of Object.entries(generatedFiles(read))) {
      expect(read(file), file).toBe(expected);
    }
  });

  it("keeps the complete layout unchanged outside palette regions", () => {
    // Compare actual output independently of the generator and namespace swap.
    const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    const layout = stripComments(theme.replace(/\/\* @region [\s\S]*?@endregion [\w-]+ \*\//g, ""));
    for (const [output, source] of [
      [themeBb, palette],
      [cat.replaceAll("catppuccin-", "codex-"), read("./shared/palettes/catppuccin.css")],
    ]) {
      let shared = output;
      for (const body of regions(source).values()) {
        expect(shared).toContain(body.trimEnd());
        shared = shared.replace(body.trimEnd(), "");
      }
      expect(stripComments(shared)).toBe(layout);
    }
  });

  it("swaps every palette region", () => {
    expect([...regions(theme).keys()].sort()).toEqual([...regions(palette).keys()].sort());
    expect(themeBb).not.toContain("#1a1c1f"); // Codex light ink
    expect(themeBb).not.toContain("#cba6f7"); // Catppuccin Mocha mauve
  });

  it("uses Desktop's stock surfaces, foreground exception, text tiers and terminal", () => {
    const [light, dark] = regions(theme).get("palette").split("\n.dark {");
    for (const token of ["canvas: #ffffff", "ink: #1a1c1f", "primary: var(--ink)", "timeline-accent: #339cff", "warning: #ffc300"]) {
      expect(light).toContain(`--${token};`);
    }
    for (const token of [
      "canvas: #181818", "ink: #ffffff", "foreground: #dfdfdf", "primary: var(--ink)",
      "sidebar: #141414", "popover: #363636", "card: #232323", "timeline-accent: #339cff",
      "success: #40c977", "destructive: #fa423e", "pr-merged: #ad7bf9", "warning: #ffd240",
    ]) expect(dark).toContain(`--${token};`);
    const tiers = regions(theme).get("text-tiers");
    for (const percent of ["69.5", "49.5", "71", "49.8"]) expect(tiers).toContain(`var(--ink) ${percent}%`);
    expect(theme).toContain("--ansi-4: var(--timeline-accent);");
    expect(theme).not.toMatch(/catppuccin|#cba6f7|#8839ef|#1e1e2e|#eff1f5/i);
  });

  it.each([
    { mode: ":root:not(.dark), .light", hairline: 4.9, base: 7.8, heavy: 11.7, hover: 9.8, active: 19.6,
      editor: "var(--canvas)", selected: "#e5f2ff", ring: "#278be4" },
    { mode: ".dark", hairline: 4.2, base: 8.4, heavy: 15.6, hover: 6.8, active: 10,
      editor: "var(--muted)", selected: "#0d273f", ring: "rgb(131 195 255 / 76%)" },
  ])("maps Desktop borders, editor and interaction states in $mode", ({ mode, hairline, base, heavy, hover, active, editor, selected, ring }) => {
    const block = regions(theme).get("palette").split(`\n${mode} {`)[1].split("}")[0];
    for (const [token, percent] of [["border-hairline", hairline], ["border", base], ["input", heavy]]) {
      expect(block).toContain(`--${token}: color-mix(in srgb, var(--ink) ${percent}%, var(--canvas));`);
    }
    expect(block).toContain(`--surface-recessed: ${editor};`);
    if (mode === ".dark") expect(block).toContain("--muted: #282828;");
    else expect(block).toContain("--muted: color-mix(in srgb, var(--ink) 6%, var(--canvas));");
    expect(block).toContain(`--state-hover: color-mix(in srgb, var(--ink) ${hover}%, transparent);`);
    expect(block).toContain(`--state-active: color-mix(in srgb, var(--ink) ${active}%, transparent);`);
    expect(block).toContain(`--surface-selected: ${selected};`);
    expect(block).toContain(`--ring: ${ring};`);
    expect(block).toContain(mode === ".dark" ? "--sidebar-ring: var(--ring);" : "--sidebar-ring: #2587df;");
  });

  it("keeps sidebar hover neutral and the selection outline distinct from focus", () => {
    const shared = regions(theme).get("palette").split(":root, .light, .dark {")[1].split("}")[0];
    expect(shared).toContain("--border-seam: var(--border-hairline);");
    expect(shared).toContain("--sidebar-accent: var(--state-hover);");
    const [light, dark] = regions(theme).get("palette").split("\n.dark {");
    expect(light).toContain("--surface-selected-border: color-mix(in srgb, var(--timeline-accent) 35%, transparent);");
    expect(dark).toContain("--surface-selected-border: color-mix(in srgb, var(--ring) 35%, transparent);");
  });

  it("gives light focus at least 3:1 contrast on the canvas and sidebar", () => {
    const light = regions(theme).get("palette").split("\n.dark {")[0];
    expect(light).toContain("--canvas: #ffffff;");
    expect(light).toContain("--sidebar: #fefefe;");
    expect(light).toContain("--sidebar-border: #f2f2f2;");
    const ring = light.match(/--sidebar-ring: (#[\da-f]{6});/)[1];
    for (const background of ["#ffffff", "#fefefe", "#e8e8e8"]) {
      expect((luminance(background) + 0.05) / (luminance(ring) + 0.05)).toBeGreaterThanOrEqual(3);
    }
  });

  it("separates thread selection, sent text and fenced code in Codex light", () => {
    const light = regions(theme).get("palette");
    expect(light).toContain(':root:not(.dark) [data-bb-plugin="thread-list"] {\n  --state-active: #e8e8e8;');
    expect(light).toContain('[data-message-column=""] .bg-surface-recessed.border-border-seam {\n  --surface-recessed: #f3f4f4;');
    expect(light).toContain(".bg-surface-recessed:has(> pre.bb-code-highlight) {\n  --surface-recessed: #ebebeb;");
    expect(cat).not.toContain("--state-active: #e8e8e8;");
  });

  it("uses tertiary ink for light placeholders without fading the sidebar or changing dark placeholders", () => {
    const [light, dark] = regions(theme).get("text-tiers").split(":root.dark, .dark {");
    expect(light).toContain("--subtle-foreground: color-mix(in srgb, var(--ink) 49.5%, transparent);");
    expect(light).toContain("--codex-placeholder: var(--subtle-foreground);");
    expect(light).toContain("--codex-sidebar-foreground: color-mix(in srgb, var(--ink) 85%, transparent);");
    expect(dark).toContain("--codex-placeholder: color-mix(in srgb, var(--ink) 38%, transparent);");
  });

  it("keeps BB's shell prompt glyph fallbacks after Codex's Mac fonts in both modes", () => {
    const stock = regions(theme).get("palette");
    const terminal = stock.split(":root, .light {")[1].split("}")[0].match(/--font-terminal:\s*([^;]+);/);
    expect(terminal?.[1].split(/,\s*/)).toEqual([
      "ui-monospace", '"SFMono-Regular"', '"SF Mono"', "Menlo",
      '"JetBrainsMono Nerd Font Mono"', '"MesloLGS NF"', '"Symbols Nerd Font Mono"',
      "Consolas", '"Liberation Mono"', "monospace",
    ]);
    expect(stock.match(/--font-terminal:/g)).toHaveLength(1);
    for (const variant of [themeBb, cat]) expect(variant).not.toContain("--font-terminal:");
  });

  it("pairs Codex with local editor colors in both install modes", () => {
    const [codex] = manifest.bb.themes;
    expect(JSON.parse(read("./theme.json")).codeTheme).toEqual(codex.codeTheme);
    for (const type of ["light", "dark"]) {
      const syntax = JSON.parse(readCodex(codex.codeTheme[type]));
      expect(syntax.type).toBe(type);
      expect(syntax.colors["editor.background"]).toBe(type === "light" ? "#ffffff" : "#111111");
      expect(syntax.tokenColors.find((t: { scope: string[] }) => t.scope.includes("string")).settings.foreground)
        .toBe(type === "light" ? "#008809" : "#85df7b");
    }
  });

  it("contributes Latte and Mocha only through the standalone Catppuccin plugin", () => {
    expect(catManifest.name).toBe("bb-plugin-catppuccin-theme");
    expect(catManifest.bb.name).toBe("Catppuccin");
    expect(catManifest.bb.themes).toMatchObject([{
      id: "catppuccin", css: "./theme.css", codeTheme: { light: "catppuccin-latte", dark: "catppuccin-mocha" },
    }]);
    const [light, dark] = cat.split("\n.dark {");
    for (const [css, canvas, ink, primary, blue] of [
      [light, "#eff1f5", "#4c4f69", "#8839ef", "#1e66f5"],
      [dark, "#1e1e2e", "#cdd6f4", "#cba6f7", "#89b4fa"],
    ]) {
      expect(css).toContain(`--canvas: ${canvas};`);
      expect(css).toContain(`--ink: ${ink};`);
      expect(css).toContain(`--primary: var(--${css === light ? "latte" : "mocha"}-accent, ${primary});`);
      expect(css).toContain(`--ansi-4:  ${blue};`);
    }
    expect(cat).not.toMatch(/data-codex-|--codex-|plugin-homepage:codex-theme|\.codex-welcome/);
    expect(cat).toContain("plugin-homepage:catppuccin-theme:welcome");
  });

  it("pairs every accent with readable button text without overriding semantic colors", () => {
    const overrides = new Map<string, Record<string, string>>();
    parse(cat).walkRules(/^:root\[data-catppuccin-accent=/, rule => {
      const tokens: Record<string, string> = {};
      rule.walkDecls(decl => { tokens[decl.prop] = decl.value; });
      expect(Object.keys(tokens).sort()).toEqual(["--latte-accent", "--latte-on-accent", "--mocha-accent"]);
      overrides.set(rule.selector.split('"')[1], tokens);
    });
    const { options, default: fallback } = catSettings.accentColor;
    expect([...overrides.keys()]).toEqual(options.filter(name => name !== fallback));
    for (const name of options) {
      const tokens = overrides.get(name);
      for (const [bg, fg] of [
        [tokens?.["--latte-accent"] ?? "#8839ef", tokens?.["--latte-on-accent"] ?? "#eff1f5"],
        [tokens?.["--mocha-accent"] ?? "#cba6f7", "#1e1e2e"],
      ]) {
        const a = luminance(bg) + 0.05, b = luminance(fg) + 0.05;
        expect(Math.max(a, b) / Math.min(a, b), name).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("keeps Catppuccin small text legible over the canvas and composer", () => {
    for (const mode of regions(read("./shared/palettes/catppuccin.css")).get("palette").split("\n.dark {")) {
      const tokens = Object.fromEntries([...mode.matchAll(/--([\w-]+): (#[\da-f]{6});/g)]
        .map(([, key, hex]) => [key, luminance(hex) + 0.05]));
      for (const bg of [tokens.canvas, tokens.popover]) {
        for (const fg of [tokens.ink, tokens["muted-foreground"], tokens["readback-foreground"] ?? tokens["muted-foreground"]]) {
          expect(Math.max(fg, bg) / Math.min(fg, bg)).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
    expect(cat).toContain("--subtle-foreground: var(--readback-foreground);");
    expect(cat).toContain("--catppuccin-placeholder: var(--readback-foreground);");
  });

  it("rejects a palette that misses a region", () => {
    expect(() => buildTheme(theme, "")).toThrow(/missing regions/);
  });

  it.each(["./codex-theme/theme.css", "./codex-theme/theme-bb.css", "./catppuccin-theme/theme.css"])("%s stays under bb's 256 KB theme limit", (file) => {
    expect(read(file).length).toBeLessThan(256_000);
  });

  it("contributes one named palette per plugin", () => {
    expect(manifest.bb.themes).toMatchObject([{ id: "codex", name: "Codex", css: "./theme.css" }]);
    expect(catManifest.bb.themes).toMatchObject([{ id: "catppuccin", name: "Catppuccin", css: "./theme.css" }]);
  });
});

describe("optional blocks", () => {
  const optionalSection = theme.slice(theme.lastIndexOf("/*", theme.indexOf("   Optional: ")));
  const selectors: string[] = [];
  parse(optionalSection).walkRules(rule => {
    if (rule.parent?.type === "atrule" && rule.parent.name === "keyframes") return;
    selectors.push(...rule.selectors);
  });

  it("every option has CSS in theme.css", () => {
    for (const key of OPTION_KEYS) expect(theme).toContain(`[${OPTIONS[key].attribute}]`);
  });

  it("gates every selector in the optional section behind a data-codex-* attribute", () => {
    expect(selectors.length).toBeGreaterThan(20);
    for (const selector of selectors) {
      expect(selector, selector).toMatch(/^:root(\.dark)?\[data-codex-[a-z-]+\]/);
    }
  });

  // bb 0.50.1 wraps the wide new-thread column in an auto-height @container/page
  // inside the scrollport; without this rule the welcome stops filling the pane.
  it.each([
    ["theme.css", theme],
    ["theme-bb.css", themeBb],
  ])("%s fills the scrollport's page container on the wide new-thread screen", (_file, css) => {
    const wide = css.slice(css.indexOf("@media (min-width: 768px) and (min-height: 480px) {\n  :root[data-codex-welcome] {"));
    const block = wide.slice(0, wide.indexOf("\n}\n"));
    const rule =
      ':root[data-codex-welcome] .overflow-y-auto > [class~="@container/page"]:has(> [data-testid="root-compose-compact-home"] > [data-testid="plugin-homepage-sections"] > [id="plugin-homepage:codex-theme:welcome"]) {\n    height: 100%;\n  }';
    expect(block).toContain(rule);
    expect(css.split(rule)).toHaveLength(2);
    // The column rule it supports is still there.
    expect(block).toMatch(/\[class~="@container\/page"\] > div:has\(> \[data-testid="plugin-homepage-sections"\] > \[id="plugin-homepage:codex-theme:welcome"\]\) \{\n    min-height: 100%;/);
  });

  it("uses the plugin's own homepage section id", () => {
    expect(theme).not.toMatch(/:bb-codex:|bb-codex-/);
    expect(readCodex("app.css")).toContain("plugin-homepage:codex-theme:welcome");
  });
});

// Run the same layout regressions against all three palettes. Normalize only
// the plugin namespace; the test above checks the unmodified output.
describe.each([
  ["theme.css", theme],
  ["theme-bb.css", themeBb],
  ["catppuccin-theme/theme.css", cat.replaceAll("catppuccin-", "codex-")],
])("BB layout and interaction regressions in %s", (_file, css) => {
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
  /** Declarations of the one rule whose selector list is exactly `selector`. */
  const rule = (selector: string) => {
    const parts = bare.split(`${selector} {\n`);
    expect(parts, selector).toHaveLength(2);
    expect(parts[0].endsWith("\n") || parts[0] === "", selector).toBe(true);
    return parts[1].slice(0, parts[1].indexOf("}"));
  };
  const trigger = 'button[aria-haspopup="dialog"][aria-label^="Provider, model and reasoning"]';
  const picker = `:root:has(${trigger}:is([aria-expanded="true"], [data-state="open"])) [data-radix-popper-content-wrapper] > [role="dialog"]`;
  const row = ':is([role="option"], [cmdk-item], button:has([data-icon="Check"]))';
  const menu = ':is([data-radix-menu-content], [data-radix-dropdown-menu-content], [data-radix-context-menu-content], [role="menu"])';
  const welcomeColumn =
    ':root[data-codex-welcome] [class~="@container/page"] > div:has(> [data-testid="plugin-homepage-sections"] > [id="plugin-homepage:codex-theme:welcome"])';
  const wideWelcome = () => {
    const wide = css.slice(css.indexOf("@media (min-width: 768px) and (min-height: 480px) {\n  :root[data-codex-welcome] {"));
    return wide.slice(0, wide.indexOf("\n}\n"));
  };

  it("moves the outline rail, not the overlay column, to the left", () => {
    const moved = rule(':root[data-codex-outline-left] [data-scroll-overlay] [data-thread-rail]:has([data-thread-toc])');
    expect(moved).toContain("align-self: flex-start !important;");
    expect(moved).toContain("align-items: flex-start !important;");
    expect(bare).not.toContain("[data-scroll-overlay]:has([data-thread-toc])");
    expect(rule(':root[data-codex-outline-left] [data-thread-toc] [id^="thread-toc-panel-"]')).toContain("left: 100% !important;");
  });

  it("never pins the toast layer to both the top and the bottom", () => {
    const base = [...bare.matchAll(/\n\[data-sonner-toaster\] \{([^}]*)\}/g)].map((match) => match[1]);
    expect(base.length).toBeGreaterThanOrEqual(2);
    for (const declarations of base) expect(declarations).not.toMatch(/--offset-top|(^|\s)(top|bottom|right):/);
    expect(bare).not.toMatch(/\[data-y-position="top"\] \{\s*top: 32px/);
    expect(bare).toContain('[data-sonner-toaster][data-y-position="bottom"] {\n  bottom: 32px !important;');
    expect(bare).toContain('[data-sonner-toaster][data-x-position="right"] {\n  right: 32px !important;');
    expect(bare).toContain('[data-sonner-toaster][data-x-position="left"] {\n  left: 32px !important;');
  });

  it("takes clicks off the toast layer at every width", () => {
    const layer = bare.indexOf("\n[data-sonner-toaster] {\n  pointer-events: none !important;\n}");
    const toast = bare.indexOf("\n[data-sonner-toaster] [data-sonner-toast] {\n  pointer-events: auto !important;\n}");
    expect(layer).toBeGreaterThan(-1);
    expect(toast).toBeGreaterThan(layer);
    // Top level, so no media query gates them.
    expect(bare.match(/pointer-events: (none|auto) !important;\n\}/g)?.length).toBeGreaterThanOrEqual(2);
    expect(bare).not.toMatch(/@media[^{]*\{\s*\[data-sonner-toaster\] \{\s*pointer-events/);
  });

  it("finds the model button by its label on every platform", () => {
    expect(css).not.toContain("aria-keyshortcuts");
    expect(rule(`[data-promptbox] ${trigger} span.contents > span.truncate:not(.text-destructive-text)`))
      .toContain("color: var(--foreground);");
  });

  it("styles only the model picker popover, not a parent dialog", () => {
    const dialogRules = bare.match(/^:root.*\[role="dialog"\].*\{$/gm)!;
    expect(dialogRules.length).toBeGreaterThanOrEqual(7);
    for (const selector of dialogRules) {
      expect(selector, selector).toContain('[data-radix-popper-content-wrapper] > [role="dialog"]');
      expect(selector, selector).toContain(trigger);
    }
  });

  it("highlights hovered and keyboard-active model rows, including plain button rows", () => {
    const hover = rule(`${picker} ${row}:is(:hover, :focus-visible, [data-highlighted], [aria-selected="true"])`);
    expect(hover).toContain("background-color: color-mix(in srgb, var(--ink) 9%, transparent) !important;");
    expect(hover).not.toContain("box-shadow");
  });

  it("marks the model in use, not the keyboard-active row", () => {
    const selector = `${picker} ${row}:is([data-selected="true"], [data-state="checked"], :has([data-icon="Check"].opacity-100))`;
    const selected = rule(selector);
    expect(selector).not.toContain("aria-selected");
    // A subtle neutral highlight, as in Codex: no accent color and no left bar.
    expect(selected).toContain("background-color: color-mix(in srgb, var(--ink) 6%, transparent) !important;");
    expect(selected).toContain("color: var(--foreground) !important;");
    expect(selected).not.toContain("var(--primary)");
    expect(selected).not.toContain("box-shadow");
    // Later than the hover rule, so the model in use keeps its state under the pointer.
    expect(bare.indexOf(selector)).toBeGreaterThan(bare.indexOf(`${row}:is(:hover,`));
  });

  it("keeps the picker's sticky headings opaque", () => {
    expect(rule(`${picker} [class~="bg-background"]`).trim()).toBe("background-color: var(--popover) !important;");
  });

  it("leaves the new-thread footer's pickers visible on mobile", () => {
    expect(css).not.toContain("data-new-thread-footer");
    expect(bare).toContain(
      '@media (max-width: 767px) {\n  :root:root:root:root:not([data-codex-composer-footer]) [data-follow-up-composer-footer] {\n    display: none !important;\n  }\n}',
    );
  });

  it("limits the arrow to native send glyphs and keeps unfamiliar action labels visible", () => {
    const masks: string[] = [];
    const hiddenLabels: string[] = [];
    parse(css).walkRules(rule => {
      rule.walkDecls(decl => {
        if (decl.prop.includes("mask") && decl.value.includes("url(") && !rule.selector.includes("data-codex-filled-nav-icons")) {
          masks.push(...rule.selectors);
        }
        if (decl.prop === "display" && decl.value === "none" && rule.selector.includes("data-promptbox-submit-label")) {
          hiddenLabels.push(...rule.selectors);
        }
      });
    });
    expect(masks).toEqual([
      ':is([data-promptbox-submit-action][type="submit"], [data-promptbox-voice-controls]) [data-icon="CornerDownLeft"]:not([data-plugin-icon-asset])',
    ]);
    expect(hiddenLabels).toEqual([
      '[data-promptbox-submit-action][aria-label]:not([aria-label=""]):has([data-icon="MessageSquarePlus"], [data-icon="CornerDownLeft"]) [data-promptbox-submit-label]',
    ]);
  });

  it("does not brighten unrelated disabled controls outside the timeline", () => {
    const selectors: string[] = [];
    parse(css).walkRules(/opacity-40|\.items-center\.overflow-hidden\.text-left/, rule => {
      selectors.push(...rule.selectors);
    });
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors) expect(selector).toMatch(/^:where\(\[data-timeline-row/);
  });

  it("keeps bb's gutters for menu checkmarks, radio dots and inset labels", () => {
    const items = `${menu}\n  :is([role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"])`;
    const base = rule(items);
    expect(base).toContain("padding-block: 6px !important;");
    expect(base).toContain("padding-inline: 10px !important;");
    expect(base).not.toMatch(/padding: /);
    const checkbox = `${menu} [role="menuitemcheckbox"]`;
    const inset = `${menu} :is([role="menuitemradio"], [role="menuitem"].pl-8)`;
    expect(rule(checkbox).trim()).toBe("padding-right: 2rem !important;");
    expect(rule(inset).trim()).toBe("padding-left: 2rem !important;");
    // Same specificity as the base rule, so they must come later to win.
    expect(bare.indexOf(`${checkbox} {`)).toBeGreaterThan(bare.indexOf(`${items} {`));
    expect(bare.indexOf(`${inset} {`)).toBeGreaterThan(bare.indexOf(`${items} {`));
  });

  it("opens the mention and command menus upward on the centered welcome", () => {
    const selector = `${welcomeColumn} [data-promptbox-typeahead-menu]`;
    expect(wideWelcome()).toContain(
      `  ${selector} {\n    top: auto !important;\n    bottom: 100% !important;\n    margin-top: 0 !important;\n    margin-bottom: 0.5rem !important;\n  }`,
    );
    expect(css.split(`${selector} {`)).toHaveLength(2);
  });

  it("keeps other plugins' homepage sections below the composer", () => {
    const selector =
      ':root[data-codex-welcome] [data-testid="plugin-homepage-sections"]:has(> [id="plugin-homepage:codex-theme:welcome"]) > :not([id="plugin-homepage:codex-theme:welcome"])';
    const block = wideWelcome();
    expect(block).toContain(`  ${selector} {\n    order: 3;\n    flex-shrink: 0;\n    margin-block: 0 !important;\n  }`);
    // The composer keeps order 2 and the welcome stays first.
    expect(block).toContain('> :not([data-testid="plugin-homepage-sections"]) {\n    order: 2;');
    expect(block).toMatch(/\[id="plugin-homepage:codex-theme:welcome"\] \{\n    flex: 1 0 12rem;\n    order: -1;/);
    // Keep the one-line inline welcome heading and soft mark.
    expect(block).toContain("font-weight: 430;");
    expect(block).toContain("opacity: 0.36;");
    expect(block).not.toContain(".codex-welcome > h1 > span");
  });

  it.each([
    ["success", ["CheckCircle2", "CircleCheck"]],
    ["destructive", ["XCircle", "AlertCircle", "CircleX"]],
  ])("colors %s toast icons under old and new icon names", (color, icons) => {
    const names = `svg:is(${icons.map((icon) => `[data-icon="${icon}"]`).join(", ")})`;
    const colored = bare.slice(bare.indexOf(`[data-sonner-toast] div:has(> ${names}),\n[data-sonner-toast] ${names} {`));
    expect(colored.slice(0, colored.indexOf("}"))).toContain(`color: var(--${color}) !important;`);
  });

  it("widens only sent messages and keeps the body on a 21px line at 14px", () => {
    expect(rule('[data-message-column=""] > [class~="group/message"]')).toContain("max-width: 77%;");
    expect(rule('[data-message-column] [data-markdown-preview]')).toContain("line-height: 1.5;");
  });

  it("leaves the collapsed composer's single-row layout to bb", () => {
    // Never a bare rule, and never one that reaches bb's real compact layout.
    expect(bare).not.toContain("[data-promptbox] [data-promptbox-editor-scroll] {");
    expect(bare).not.toContain("[data-promptbox] [data-promptbox-action-row] {");
    const rows = bare.match(/^.*\[data-promptbox-(?:editor-scroll|action-row)\] \{$/gm)!;
    expect(rows).toHaveLength(4);
    for (const selector of rows) expect(selector).toContain(":not([data-promptbox-compact])");
  });

  it("gives the composer the same compact rows with and without focus", () => {
    // bb 0.52.0 sets data-promptbox-collapsed on every unfocused thread composer.
    const base = "[data-promptbox]:not([data-promptbox-compact])";
    const states = ':is(:not([data-promptbox-collapsed]), [data-promptbox-voice-active], :not([data-follow-up-composer] *))';
    const editor = rule(`${base}${states} [data-promptbox-editor-scroll]`);
    const actions = rule(`${base}${states} [data-promptbox-action-row]`);
    expect(editor).toContain("min-height: 42px !important;");
    expect(editor).toContain("padding-top: 10px !important;");
    expect(actions).toContain("padding-top: 8px !important;");
    expect(editor).toContain("padding-left: 12px !important;");
    expect(actions).toContain("padding-right: 8px !important;");

    // The unfocused composer gets them only outside bb's compact container.
    const query = "@container follow-up-composer not style(--follow-up-composer-container-compact: true) {\n";
    expect(bare.split(query)).toHaveLength(2);
    const block = bare.split(query)[1];
    const inBlock = (selector: string) => {
      const parts = block.slice(0, block.indexOf("\n}\n")).split(`  ${selector} {\n`);
      expect(parts, selector).toHaveLength(2);
      return parts[1].slice(0, parts[1].indexOf("}"));
    };
    const declarations = (body: string) => body.split("\n").map((line) => line.trim()).filter(Boolean);
    const collapsed = "[data-promptbox][data-promptbox-collapsed]:not([data-promptbox-compact])";
    expect(declarations(inBlock(`${collapsed} [data-promptbox-editor-scroll]`))).toEqual(declarations(editor));
    expect(declarations(inBlock(`${collapsed} [data-promptbox-action-row]`))).toEqual(declarations(actions));
  });

  it("stops the window edge's transition with the instant sidebar", () => {
    const list = bare.slice(bare.indexOf(':root[data-codex-instant-sidebar] [data-sidebar="gap"],'));
    const selectors = list.slice(0, list.indexOf("{"));
    expect(selectors).toContain(':root[data-codex-instant-sidebar] [data-sidebar="inset-edge"],');
    expect(list.slice(list.indexOf("{"), list.indexOf("}"))).toContain("transition: none !important;");
  });
});
