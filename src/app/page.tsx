import { Suspense } from "react";
import { connection } from "next/server";
import { HomeClient } from "@/components/landing/HomeClient";

async function DynamicHome() {
  await connection();
  const currentYear = new Date().getUTCFullYear();
  return <HomeClient currentYear={currentYear} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <DynamicHome />
    </Suspense>
  );
}
