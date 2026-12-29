"use client";

import * as React from "react";

/**
 * Registers the PWA service worker cleanly in production/supported browsers.
 * Never throws or blocks rendering when service workers are unavailable.
 */
export function PwaRegistrar() {
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Silent fallback in unsupported or restricted browser contexts
      });
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
      return () => window.removeEventListener("load", register);
    }
  }, []);

  return null;
}
