import { Poppins } from "next/font/google";

/**
 * Texte de la charte Resto Rouen (tablette, page de récupération des points).
 * Pas de 700 : les chiffres des étapes de l'affiche sont en SVG (app/tablet/poster-shapes).
 */
export const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600"] });
