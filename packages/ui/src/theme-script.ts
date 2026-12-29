export const THEME_STORAGE_KEY = "hms-theme";

/**
 * Blocking script for <head> to prevent flash of wrong theme (FOUC).
 * Exported from a server-safe module (no "use client") so Server Components
 * receive a plain string instead of a Next.js Client Reference proxy.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k='${THEME_STORAGE_KEY}';var s=localStorage.getItem(k);var d=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}})();`;
