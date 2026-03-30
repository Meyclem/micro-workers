import type { UserContext } from "./types.js";

export const FRAGMENT_HEADER = "x-fragment";
export const USER_CONTEXT_HEADER = "x-user-context";

export function getUserFromRequest(request: Request): UserContext | null {
  const header = request.headers.get(USER_CONTEXT_HEADER);
  if (!header) return null;
  try {
    return JSON.parse(header) as UserContext;
  } catch {
    return null;
  }
}

export function createFragmentRequest(
  path: string,
  userContext: UserContext
): Request {
  return new Request(`https://internal${path}`, {
    headers: {
      [FRAGMENT_HEADER]: "true",
      [USER_CONTEXT_HEADER]: JSON.stringify(userContext),
    },
  });
}
