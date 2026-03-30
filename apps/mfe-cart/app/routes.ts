import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("fragment/add-to-cart/:productId", "routes/fragment.add-to-cart.tsx"),
] satisfies RouteConfig;
