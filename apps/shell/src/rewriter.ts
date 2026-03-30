import type { SlotConfig, UserContext } from "@micro-workers/sdk";
import { FRAGMENT_HEADER, USER_CONTEXT_HEADER } from "@micro-workers/sdk";
import type { Env } from "./types.js";

function resolveSlotPath(path: string, params: Record<string, string>): string {
  let resolved = path;
  for (const [key, value] of Object.entries(params)) {
    resolved = resolved.replace(`:${key}`, value);
  }
  return resolved;
}

export function composeFragments(
  shellHtml: string,
  slots: SlotConfig[],
  env: Env,
  userContext: UserContext,
  params: Record<string, string>
): Response {
  const shellResponse = new Response(shellHtml, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });

  let rewriter = new HTMLRewriter();

  for (const slot of slots) {
    const resolvedPath = resolveSlotPath(slot.path, params);
    rewriter = rewriter.on(`[data-slot="${slot.slotName}"]`, {
      async element(el) {
        try {
          const service = env[slot.service as keyof Env] as Fetcher;
          const res = await service.fetch(
            new Request(`https://internal${resolvedPath}`, {
              headers: {
                [FRAGMENT_HEADER]: "true",
                [USER_CONTEXT_HEADER]: JSON.stringify(userContext),
              },
              signal: AbortSignal.timeout(3000),
            })
          );
          if (!res.ok) {
            el.replace(slot.fallbackHtml, { html: true });
            return;
          }
          const html = await res.text();
          el.replace(html, { html: true });
        } catch {
          el.replace(slot.fallbackHtml, { html: true });
        }
      },
    });
  }

  return rewriter.transform(shellResponse);
}
