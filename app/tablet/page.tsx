"use client";

import dynamic from "next/dynamic";

// Écran 100 % client : token lu dans l'URL ou le localStorage, WebSocket, wake lock
const TabletScreen = dynamic(() => import("./tablet-screen"), {
  ssr: false,
  loading: () => <div className="h-dvh bg-[oklch(0.19_0.03_45)]" />,
});

export default function TabletPage() {
  return <TabletScreen />;
}
