import { redirect } from "react-router";
import type { Route } from "./+types/fragment.add-to-cart";

export async function loader({ context, params }: Route.LoaderArgs) {
  const productId = params.productId;

  const [productResponse, cartResult] = await Promise.all([
    context.cloudflare.env.MFE_PRODUCT.fetch(
      new Request(`https://internal/_mfe-product/api/product/${productId}`)
    ).catch(() => null),
    context.cloudflare.env.DB.prepare(
      "SELECT COALESCE(SUM(quantity), 0) as count FROM cart_items"
    ).first<{ count: number }>(),
  ]);

  let price = 0;
  if (productResponse?.ok) {
    const product = (await productResponse.json()) as { price: number };
    price = product.price;
  }

  return {
    productId,
    price,
    cartCount: cartResult?.count ?? 0,
  };
}

export async function action({ context, params, request }: Route.ActionArgs) {
  const productId = params.productId;
  const id = crypto.randomUUID();

  await context.cloudflare.env.DB.prepare(
    "INSERT INTO cart_items (id, product_id, quantity) VALUES (?, ?, 1) ON CONFLICT(product_id) DO UPDATE SET quantity = quantity + 1"
  )
    .bind(id, productId)
    .run();

  const referer = request.headers.get("referer");
  if (referer) {
    return redirect(new URL(referer).pathname);
  }
  return redirect("/");
}

export default function AddToCart({ loaderData }: Route.ComponentProps) {
  return (
    <div>
      <form method="post">
        <button type="submit">
          Add to cart - ${loaderData.price}
        </button>
      </form>
      <p>Cart items: {loaderData.cartCount}</p>
    </div>
  );
}
