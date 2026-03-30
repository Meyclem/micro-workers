import { createRequestHandler } from "react-router";
import {
  FRAGMENT_HEADER,
  getUserFromRequest,
} from "@micro-workers/sdk";
import type { UserContext } from "@micro-workers/sdk";

declare module "react-router" {
  export interface AppLoadContext {
    cloudflare: {
      env: Env;
      ctx: ExecutionContext;
    };
    isFragment: boolean;
    userContext: UserContext | null;
  }
}

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE
);

export default {
  async fetch(request, env, ctx) {
    const isFragment = request.headers.get(FRAGMENT_HEADER) === "true";
    const userContext = getUserFromRequest(request);

    return requestHandler(request, {
      cloudflare: { env, ctx },
      isFragment,
      userContext,
    });
  },
} satisfies ExportedHandler<Env>;
