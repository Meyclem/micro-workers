import type { Route } from "./+types/api.product";

export async function loader({ params, context }: Route.LoaderArgs) {
  const db = context.cloudflare.env.DB;
  const result = await db
    .prepare("SELECT id, name, price FROM products WHERE id = ?")
    .bind(params.id)
    .first<{ id: string; name: string; price: number }>();

  if (!result) {
    throw new Response(JSON.stringify({ error: "Product not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  return Response.json(result);
}
