import { memo } from "react";
import { Gift, RotateCw, ScanQrCode, ShoppingBag, Sparkle, TabletSmartphone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { Flower, HandUnderline } from "@/components/brand/doodles";
import { cn } from "@/lib/utils";
import { formatRemaining, NEW_ORDER_MS, type TabletOrder } from "./order-queue";
import type { TabletStatus } from "./use-tablet-socket";

/*
 * Vues de l'écran tablette, dans la charte de la présentation de l'app : fond crème, bordeaux,
 * titres serrés en Geist (proche de Heading Now, la police des titres), texte en Poppins.
 */

// Concaténé sans cn : tailwind-merge retirerait leading-* devant une taille text-[…]
const TITLE = "font-sans font-semibold leading-[1.02] tracking-[-0.035em] text-balance text-brand-ink";

function Wordmark() {
  return (
    <p className="font-sans text-[clamp(1.25rem,2vw,1.625rem)] font-semibold tracking-[-0.02em] text-brand-ink">
      Resto Rouen
    </p>
  );
}

/** Mot souligné du trait bordeaux à main levée */
function Underlined({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <HandUnderline className="absolute -left-[3%] top-[92%] h-auto w-[106%] text-brand-wine" />
    </span>
  );
}

// ─── Attente ─────────────────────────────────────────────────────────────────

const STEPS = [
  { icon: ShoppingBag, title: "Commandez", text: "Au comptoir, comme d'habitude." },
  { icon: ScanQrCode,  title: "Scannez",   text: "Le QR code de votre commande s'affiche ici." },
  { icon: Gift,        title: "Profitez",  text: "Échangez vos points contre des cadeaux dans l'app." },
];

export function IdleView() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-[7vh] px-10 py-[5vh] text-center">
      <div className="flex flex-col items-center animate-in fade-in-0 slide-in-from-bottom-3 duration-700">
        <Wordmark />
        <h1 className={`${TITLE} mt-[3vh] text-[clamp(3rem,6.2vw,5.5rem)]`}>
          Vos points fidélité,
          <br />
          <Underlined>en un scan</Underlined>
        </h1>
        <p className="mt-[max(6vh,3rem)] max-w-2xl text-pretty text-[clamp(1.125rem,1.9vw,1.5rem)] text-brand-ink/75">
          À chaque commande, cumulez des points et échangez-les contre des cadeaux.
        </p>
      </div>

      {/* Cercles reliés en pointillés, comme les étapes de la présentation */}
      <ol className="relative grid w-full max-w-5xl grid-cols-3 gap-8 [--circle:clamp(6rem,min(9.5vw,16vh),9.5rem)]">
        <span
          aria-hidden
          className="absolute inset-x-[16.67%] top-[calc(var(--circle)/2)] border-t-2 border-dashed border-brand-sand"
        />
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li
            key={title}
            className="relative flex flex-col items-center animate-in fade-in-0 slide-in-from-bottom-4 fill-mode-both duration-700"
            style={{ animationDelay: `${200 + i * 150}ms` }}
          >
            <span className="relative flex size-(--circle) items-center justify-center rounded-full bg-brand-wine text-brand-vanilla">
              <Icon className="size-[38%]" strokeWidth={1.5} />
              {i === STEPS.length - 1 && (
                <Sparkle className="absolute right-[15%] top-[13%] size-[17%] fill-brand-sun text-brand-sun" />
              )}
            </span>
            <h2 className="mt-[3vh] text-[clamp(1.375rem,2.3vw,1.875rem)] font-bold text-brand-ink">{title}</h2>
            <p className="mt-2 max-w-[18rem] text-pretty text-[clamp(1rem,1.5vw,1.25rem)] leading-snug text-brand-ink/70">
              {text}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ─── Commande prête ──────────────────────────────────────────────────────────

export function OrderView({ current, orders, now, onSelect }: {
  current: TabletOrder;
  /** Commandes encore affichées, dans l'ordre d'arrivée (current comprise) */
  orders: TabletOrder[];
  now: number;
  onSelect: (id: number) => void;
}) {
  const remaining = current.endsAt - now;
  const progress  = Math.max(0, remaining / (current.endsAt - current.receivedAt));
  const hasQueue  = orders.length > 1;

  return (
    <div className="flex flex-1 flex-col">
      {/* --qr : côté du QR code, réduit quand des commandes attendent en dessous */}
      <div
        className={cn(
          "flex flex-1 items-center justify-center gap-[6vw] px-[6vw] py-[4vh] portrait:flex-col portrait:gap-[3vh]",
          hasQueue
            ? "[--qr:min(36dvh,27vw)] portrait:[--qr:min(26dvh,52vw)]"
            : "[--qr:min(44dvh,28vw)] portrait:[--qr:min(32dvh,62vw)]",
        )}
      >
        {/* key : chaque commande affichée rejoue l'animation d'entrée */}
        <div
          key={current.id}
          className="flex min-w-0 max-w-xl flex-col items-start animate-in fade-in-0 slide-in-from-left-6 duration-500 portrait:items-center portrait:text-center"
        >
          <Wordmark />
          <span className="mt-[5vh] rounded-full bg-brand-wine px-5 py-2 text-[clamp(1rem,1.6vw,1.25rem)] font-medium text-brand-vanilla">
            {current.ref ? `Commande n° ${current.ref}` : "Votre commande est prête"}
          </span>
          <h1 className={`${TITLE} mt-[3vh] text-[clamp(3.5rem,7.5vw,6.5rem)] portrait:text-[clamp(3.5rem,10vw,6.5rem)]`}>
            +{current.points} <Underlined>point{current.points > 1 ? "s" : ""}</Underlined>
          </h1>
          <p className="mt-[5vh] max-w-md text-pretty text-[clamp(1.125rem,1.9vw,1.5rem)] text-brand-ink/75">
            Scannez le QR code avec l&apos;appareil photo de votre téléphone pour les récupérer.
          </p>
        </div>

        {/* QR code posé sur la fleur, comme le téléphone de la présentation */}
        <div
          key={`qr-${current.id}`}
          className="relative grid size-[calc(var(--qr)*1.7)] shrink-0 place-items-center transition-[width,height] animate-in fade-in-0 zoom-in-90 duration-500"
        >
          <Flower className="absolute inset-0 size-full text-brand-wine motion-safe:animate-[spin_60s_linear_infinite]" />
          <div className="relative rounded-[1.75rem] bg-white p-[calc(var(--qr)*0.07)] shadow-[0_30px_60px_-24px_rgb(30_25_22/0.55)]">
            <OrderQr value={claimUrl(current)} />
            <div className="mt-4 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-sand/60">
                <div
                  className="h-full rounded-full bg-brand-wine transition-[width] duration-1000 ease-linear"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
              <span className="w-11 text-right text-sm font-medium tabular-nums text-brand-ink/60">
                {formatRemaining(remaining)}
              </span>
            </div>
            {/* Déborde du coin sans toucher la marge du QR code */}
            <span className="absolute -right-6 -top-4 flex -translate-y-1/2 items-center gap-2 rounded-full bg-brand-sun px-4 py-2 text-[clamp(1rem,1.5vw,1.125rem)] font-semibold text-brand-ink shadow-md">
              <ScanQrCode className="size-5" />
              Scannez-moi
            </span>
          </div>
        </div>
      </div>

      {hasQueue && <OrderQueue current={current} orders={orders} now={now} onSelect={onSelect} />}
    </div>
  );
}

/** Pastilles des commandes prêtes : le client touche la sienne pour afficher son QR code */
function OrderQueue({ current, orders, now, onSelect }: {
  current: TabletOrder;
  orders: TabletOrder[];
  now: number;
  onSelect: (id: number) => void;
}) {
  return (
    <div className="w-full px-[6vw] pb-[4vh] animate-in fade-in-0 slide-in-from-bottom-4 duration-500">
      <p className="mb-3 text-center text-base font-medium text-brand-ink/70">
        {orders.length} commandes prêtes · touchez votre numéro
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {orders.map((order) => {
          const selected = order.id === current.id;
          const isNew    = !selected && now - order.receivedAt < NEW_ORDER_MS;
          return (
            <button
              key={order.id}
              type="button"
              onClick={() => onSelect(order.id)}
              aria-pressed={selected}
              className={cn(
                "relative min-w-36 rounded-2xl px-5 py-3 text-left transition-colors animate-in fade-in-0 zoom-in-90 duration-300",
                selected
                  ? "bg-brand-wine text-brand-vanilla"
                  : "bg-white/70 text-brand-ink ring-1 ring-brand-sand active:bg-white",
              )}
            >
              <span className="block text-xl font-semibold">
                {order.ref ? `n° ${order.ref}` : `Prête à ${formatClock(order.receivedAt)}`}
              </span>
              <span className={cn("block text-sm", selected ? "text-brand-vanilla/75" : "text-brand-ink/60")}>
                +{order.points} pts · {formatRemaining(order.endsAt - now)}
              </span>
              {isNew && (
                <span className="absolute -right-2 -top-2.5 rounded-full bg-brand-sun px-2.5 py-0.5 text-xs font-semibold text-brand-ink shadow-sm animate-in zoom-in-50 duration-300">
                  Nouvelle
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Page de récupération des points (app/claim), sur le domaine de la tablette : ouverte par l'appareil
 * photo du client, ou directement par l'app si les Universal Links / App Links sont configurés.
 * points : affichage seulement, les points crédités sont lus par l'API depuis le token signé.
 */
function claimUrl(order: TabletOrder) {
  return `${window.location.origin}/claim?token=${encodeURIComponent(order.token)}&points=${order.points}`;
}

/** Mémoïsé : l'écran se rafraîchit chaque seconde pour le décompte */
const OrderQr = memo(function OrderQr({ value }: { value: string }) {
  return (
    <QRCodeSVG
      value={value}
      size={512}
      level="M"
      marginSize={0}
      fgColor="#1e1916"
      title="QR code de la commande"
      className="block aspect-square h-auto w-(--qr) transition-[width] duration-500"
    />
  );
});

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

function formatClock(time: number) {
  return new Date(time).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}
