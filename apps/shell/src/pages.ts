import type { PageConfig } from "@micro-workers/sdk";

export const pages: PageConfig[] = [
  {
    route: "/product/:id",
    slots: [
      {
        slotName: "product",
        service: "MFE_PRODUCT",
        path: "/_mfe-product/fragment/product/:id",
        fallbackHtml: "<p>Product unavailable</p>",
      },
      {
        slotName: "cart",
        service: "MFE_CART",
        path: "/_mfe-cart/fragment/add-to-cart/:id",
        fallbackHtml: "<p>Cart unavailable</p>",
      },
    ],
  },
  {
    route: "/",
    slots: [
      {
        slotName: "product",
        service: "MFE_PRODUCT",
        path: "/_mfe-product/fragment/product/prod-1",
        fallbackHtml: "<p>Product unavailable</p>",
      },
      {
        slotName: "cart",
        service: "MFE_CART",
        path: "/_mfe-cart/fragment/add-to-cart/prod-1",
        fallbackHtml: "<p>Cart unavailable</p>",
      },
    ],
  },
];
