import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  basename: "/_mfe-product/",
  future: {
    v8_viteEnvironmentApi: true,
  },
} satisfies Config;
