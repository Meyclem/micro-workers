import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  basename: "/_mfe-cart/",
  future: {
    v8_viteEnvironmentApi: true,
  },
} satisfies Config;
