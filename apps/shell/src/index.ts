import type { UserContext } from "@micro-workers/sdk";
import type { Env } from "./types.js";
import { matchRoute } from "./router.js";
import { renderLayout } from "./layout.js";
import { composeFragments } from "./rewriter.js";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/auth/")) {
      return env.AUTH.fetch(request);
    }

    if (url.pathname.startsWith("/_mfe-product/")) {
      return env.MFE_PRODUCT.fetch(request);
    }

    if (url.pathname.startsWith("/_mfe-cart/")) {
      return env.MFE_CART.fetch(request);
    }

    const verifyRequest = new Request(`${url.origin}/auth/verify`, {
      headers: { cookie: request.headers.get("cookie") || "" },
    });
    const authResponse = await env.AUTH.fetch(verifyRequest);

    if (!authResponse.ok) {
      return new Response(null, {
        status: 302,
        headers: { Location: "/auth/login" },
      });
    }

    const userContext = (await authResponse.json()) as UserContext;

    const match = matchRoute(url);
    if (!match) {
      return new Response("Not Found", { status: 404 });
    }

    const shellHtml = renderLayout(userContext);
    return composeFragments(shellHtml, match.page.slots, env, userContext, match.params);
  },
} satisfies ExportedHandler<Env>;
