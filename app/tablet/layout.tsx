import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";

// Texte de la charte Resto Rouen (les titres restent en Geist, voir tablet-views)
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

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
