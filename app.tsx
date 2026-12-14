import { useLayoutEffect } from "react";
import {
  definePluginApp,
  experimental_useSidebarThreads,
  useComposer,
  useSettings,
  type PluginHomepageSectionProps,
} from "@get-bb/plugin-sdk/app";
import { bbLogoUrl } from "./bb-logo";
import { applyOptions, enabledOptions, type OptionValues } from "./options";
import "./app.css";

// Last applied options, so the attributes are on <html> as soon as the app
// starts instead of after settings load.
export const CACHE_KEY = "codex-theme:options";
// Prefer the key shipped in 0.2.5; keep versioned caches in sync as well.
const CACHE_KEYS = [CACHE_KEY, "codex-theme:options:v1"];

export function readCachedOptions(storage: Pick<Storage, "getItem">): OptionValues {
  for (const key of CACHE_KEYS) {
    try {
      const raw = storage.getItem(key);
      if (raw === null) continue;
      const values = JSON.parse(raw);
      if (values && typeof values === "object" && !Array.isArray(values)) return enabledOptions(values);
    } catch {
      // Try the other key if this one is unavailable or malformed.
    }
  }
  return {};
}

// The content script owns the attributes on <html>. Its cleanup can run before
// React unmounts the overlay (plugin disabled or reloaded); after that,
// OptionAttributes must not write the attributes back.
export const optionAttributesLifecycle = { disposed: false };

/** Mirrors the plugin settings onto <html> whenever they change, before paint. */
export function OptionAttributes() {
  const { values, isLoading } = useSettings();
  useLayoutEffect(() => {
    if (optionAttributesLifecycle.disposed || isLoading || values === undefined) return;
    const enabled = enabledOptions(values);
    applyOptions(document.documentElement, enabled);
    try {
      const serialized = JSON.stringify(enabled);
      for (const key of CACHE_KEYS) localStorage.setItem(key, serialized);
    } catch {
      // Storage can be unavailable; the attributes still apply for this window.
    }
  }, [values, isLoading]);
  return null;
}

// New-thread welcome by Jaryd Diamond (bb-codex). Shown only with the
// "Center the new thread welcome" setting on; theme CSS lays it out.
export function Welcome({ projectId }: PluginHomepageSectionProps) {
  const { projects } = experimental_useSidebarThreads();
  const { scope } = useComposer();
  // The homepage prop follows the route; the composer follows the project picker.
  const selectedProjectId = scope.kind === "new-thread" ? scope.projectId : projectId;
  const project = projects.find((item) => item.id === selectedProjectId);

  return (
    <div className="codex-welcome">
      <img className="codex-logo" src={bbLogoUrl} alt="" aria-hidden="true" />
      <h1>
        What should we build
        {project && !project.isPersonal ? <> in <span>{project.name}</span></> : null}?
      </h1>
    </div>
  );
}

export default definePluginApp((app) => {
  app.contentScripts.register({
    id: "option-attributes",
    mount() {
      optionAttributesLifecycle.disposed = false;
      try {
        applyOptions(document.documentElement, readCachedOptions(localStorage));
      } catch {
        // No storage: OptionAttributes applies the settings once they load.
      }
      return () => {
        optionAttributesLifecycle.disposed = true;
        applyOptions(document.documentElement, {});
      };
    },
  });
  app.slots.experimental_appOverlay({ id: "option-attributes", component: OptionAttributes });
  app.slots.homepageSection({ id: "welcome", title: "New thread", component: Welcome });
});

