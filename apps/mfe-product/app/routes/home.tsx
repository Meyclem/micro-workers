import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "MFE Product" },
    { name: "description", content: "Product micro-frontend" },
  ];
}

export default function Home() {
  return (
    <main className="pt-16 p-4 container mx-auto">
      <h1 className="text-2xl font-bold">Product MFE</h1>
      <p className="mt-2 text-gray-600">Welcome to the Product micro-frontend.</p>
    </main>
  );
}
