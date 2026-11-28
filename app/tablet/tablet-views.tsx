import { RotateCw, TabletSmartphone } from "lucide-react";

import { HandUnderline } from "@/components/brand/doodles";
import { cn } from "@/lib/utils";
import type { TabletStatus } from "./use-tablet-socket";

/*
 * Vues de l'écran tablette, dans la charte de la présentation de l'app : fond crème, bordeaux,
 * titres serrés en Geist (proche de Heading Now, la police des titres), texte en Poppins.
 */

// Concaténé sans cn : tailwind-merge retirerait leading-* devant une taille text-[…]
const TITLE = "font-sans font-semibold leading-[1.02] tracking-[-0.035em] text-balance text-brand-ink";

/** Mot souligné du trait bordeaux à main levée */
function Underlined({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <HandUnderline className="absolute -left-[3%] top-[92%] h-auto w-[106%] text-brand-wine" />
    </span>
  );
}

// ─── Configuration et état ───────────────────────────────────────────────────

export function SetupMessage({ rejected }: { rejected: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-10 py-12 text-center animate-in fade-in-0 duration-500">
      <span className="flex size-28 items-center justify-center rounded-full bg-brand-wine text-brand-vanilla">
        <TabletSmartphone className="size-12" strokeWidth={1.5} />
      </span>
      <h1 className={`${TITLE} mt-8 text-[clamp(2.5rem,5vw,4rem)]`}>
        Tablette <Underlined>{rejected ? "non reconnue" : "non configurée"}</Underlined>
      </h1>
      <p className="mt-[max(7vh,3.5rem)] max-w-xl text-pretty text-lg text-brand-ink/75">
        {rejected &&"Son QR code n'est plus valable. "}
        Dans le tableau de bord, ouvrez Restaurant, dépliez le point de vente et générez un QR code
        dans «&nbsp;Tablette&nbsp;». Scannez-le ensuite avec cette tablette.
      </p>
      {rejected && (
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-8 flex items-center gap-2 rounded-full bg-brand-wine px-6 py-3 text-base font-medium text-brand-vanilla transition-colors active:bg-brand-wine/85"
        >
          <RotateCw className="size-4" />
          Réessayer
        </button>
      )}
    </div>
  );
}

export function StatusPill({ status }: { status: TabletStatus }) {
  const connected = status === "connected";
  return (
    <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-white/60 px-3 py-1.5 text-xs font-medium text-brand-ink/60 ring-1 ring-brand-sand">
      <span className={cn("size-2 rounded-full", connected ? "bg-emerald-500" : "bg-amber-500 animate-pulse")} />
      {connected ? "Connectée" : status === "connecting" ? "Connexion…" : "Reconnexion…"}
    </div>
  );
}
