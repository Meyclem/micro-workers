import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "MFE Cart" },
    { name: "description", content: "Cart micro-frontend" },
  ];
}

export default function Home() {
  return (
    <div>
      <h1>MFE Cart</h1>
    </div>
  );
}
