import { reactRouter } from "@react-router/dev/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  base: "/_mfe-cart/",
  server: {
    port: 5175,
    allowedHosts: true,
    hmr: { protocol: "ws", host: "localhost", port: 5175 },
  },
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" }, inspectorPort: 9232 }),
    tailwindcss(),
    reactRouter(),
    tsconfigPaths(),
  ],
});
