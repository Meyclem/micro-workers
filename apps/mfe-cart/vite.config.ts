import { reactRouter } from "@react-router/dev/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const port = Number(process.env.MFE_CART_PORT) || 10040;

export default defineConfig({
  base: "/_mfe-cart/",
  server: {
    port,
    allowedHosts: true,
    hmr: { protocol: "ws", host: "localhost", port },
  },
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" }, inspectorPort: 0 }),
    tailwindcss(),
    reactRouter(),
    tsconfigPaths(),
  ],
});
