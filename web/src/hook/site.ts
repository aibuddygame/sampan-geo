"use client";

import { useEffect, useState } from "react";
import type { SiteConfig } from "@/src/interface/site";

export function createDefaultSiteConfig(): SiteConfig {
  return {
    updatedAt: Date.now(),
    domain: "",
    brandName: "",
    brandAliases: [],
    prompts: [],
    competitors: [],
    baseline: {
      summary: "",
      keyFacts: [],
    },
    enabledEngines: ["chatgpt", "gemini", "claude"],
  };
}

export function useSiteConfig(): SiteConfig {
  const [config, setConfig] = useState<SiteConfig>(createDefaultSiteConfig);

  useEffect(() => {
    let active = true;

    fetch("/api/geo-config", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data?.success || !data?.config) return;
        setConfig((prev) => ({
          ...prev,
          ...data.config,
          baseline: {
            ...prev.baseline,
            ...(data.config.baseline ?? {}),
          },
        }));
      })
      .catch(() => {
        // Keep default config on error
      });

    return () => {
      active = false;
    };
  }, []);

  return config;
}
