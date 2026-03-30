import type { Route } from "./+types/fragment.product";

export async function loader({ params, context }: Route.LoaderArgs) {
  const db = context.cloudflare.env.DB;
  const result = await db
    .prepare("SELECT * FROM products WHERE id = ?")
    .bind(params.id)
    .first<{ id: string; name: string; price: number; description: string }>();

  if (!result) {
    throw new Response("Product not found", { status: 404 });
  }

  return {
    product: result,
    userContext: context.userContext,
  };
}

export default function FragmentProduct({ loaderData }: Route.ComponentProps) {
  const { product } = loaderData;

  return (
    <div className="rounded-lg border border-gray-200 p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{product.name}</h2>
      <p className="mt-2 text-2xl font-bold text-green-600">
        ${product.price.toFixed(2)}
      </p>
      <p className="mt-3 text-gray-600">{product.description}</p>
    </div>
  );
}
