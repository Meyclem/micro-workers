import type { PageConfig } from "@micro-workers/sdk";
import { pages } from "./pages.js";

interface MatchResult {
  page: PageConfig;
  params: Record<string, string>;
}

const patterns = pages.map((page) => ({
  page,
  pattern: new URLPattern({ pathname: page.route }),
}));

export function matchRoute(url: URL): MatchResult | null {
  for (const { page, pattern } of patterns) {
    const match = pattern.exec(url);
    if (match) {
      const params: Record<string, string> = {};
      for (const [key, value] of Object.entries(match.pathname.groups)) {
        if (value !== undefined) params[key] = value;
      }
      return { page, params };
    }
  }
  return null;
}
