import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Tablette",
};

export const viewport: Viewport = {
  themeColor: "#2a1a10",
  // Écran tactile en libre-service : pas de zoom accidentel
  maximumScale: 1,
  userScalable: false,
};

export default function TabletLayout({ children }: { children: React.ReactNode }) {
  return children;
}
