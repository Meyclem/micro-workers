import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("fragment/product/:id", "routes/fragment.product.tsx"),
  route("api/product/:id", "routes/api.product.tsx"),
] satisfies RouteConfig;
