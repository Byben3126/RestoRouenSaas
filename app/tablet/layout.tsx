import type { Metadata, Viewport } from "next";

import { poppins } from "@/components/brand/poppins";

export const metadata: Metadata = {
  title: "Tablette",
};

export const viewport: Viewport = {
  themeColor: "#efe9d3",
  // Écran tactile en libre-service : pas de zoom accidentel
  maximumScale: 1,
  userScalable: false,
};

export default function TabletLayout({ children }: { children: React.ReactNode }) {
  return <div className={poppins.className}>{children}</div>;
}
