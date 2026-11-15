import Image from "next/image";
import { memo } from "react";
import { Gift, RotateCw, ScanQrCode, ShoppingBag, Sparkle, TabletSmartphone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { Flower, HandUnderline } from "@/components/brand/doodles";
import { cn } from "@/lib/utils";
import appIcon from "./assets/app-icon.png";
import appScreenshot from "./assets/app-screenshot.webp";
import badgeAppStore from "./assets/badge-app-store.png";
import badgeGooglePlay from "./assets/badge-google-play.png";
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

// Images seulement, pas des liens : touchées, elles ouvriraient le store sur la tablette elle-même
const STORE_BADGES = [
  { src: badgeAppStore,   alt: "Télécharger dans l'App Store" },
  { src: badgeGooglePlay, alt: "Disponible sur Google Play" },
];

export function IdleView() {
  return (
    <div className="flex flex-1 items-center justify-center gap-[6vw] px-[6vw] py-[5vh] portrait:flex-col portrait:gap-[4vh]">
      <div className="flex min-w-0 max-w-2xl flex-col items-start portrait:items-center portrait:text-center">
        <div className="flex flex-col items-start animate-in fade-in-0 slide-in-from-bottom-3 duration-700 portrait:items-center">
          <Wordmark />
          <h1 className={`${TITLE} mt-[3vh] text-[clamp(2.75rem,4.6vw,5rem)] portrait:text-[clamp(2.75rem,7.5vw,5rem)]`}>
            Vos points fidélité,
            <br />
            <Underlined>en un scan</Underlined>
          </h1>
        </div>

        <ol className="mt-[max(5vh,2.5rem)] flex flex-col gap-[2.5vh] text-left [--step:clamp(3.25rem,min(5vw,8vh),4.5rem)]">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li
              key={title}
              className="relative flex items-start gap-5 animate-in fade-in-0 slide-in-from-bottom-4 fill-mode-both duration-700"
              style={{ animationDelay: `${200 + i * 150}ms` }}
            >
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden
                  className="absolute left-[calc(var(--step)/2_-_1px)] top-(--step) h-[calc(100%_-_var(--step)_+_2.5vh)] border-l-2 border-dashed border-brand-sand"
                />
              )}
              <span className="relative flex size-(--step) shrink-0 items-center justify-center rounded-full bg-brand-wine text-brand-vanilla">
                <Icon className="size-[42%]" strokeWidth={1.5} />
                {i === STEPS.length - 1 && (
                  <Sparkle className="absolute right-[12%] top-[10%] size-[20%] fill-brand-sun text-brand-sun" />
                )}
              </span>
              <span className="flex min-h-(--step) flex-col justify-center">
                <h2 className="text-[clamp(1.25rem,2vw,1.625rem)] font-bold leading-tight text-brand-ink">{title}</h2>
                <p className="mt-0.5 text-pretty text-[clamp(1rem,1.4vw,1.2rem)] leading-snug text-brand-ink/70">{text}</p>
              </span>
            </li>
          ))}
        </ol>

        <div
          className="mt-[max(5vh,2.5rem)] flex flex-col items-start animate-in fade-in-0 slide-in-from-bottom-4 fill-mode-both duration-700 portrait:items-center"
          style={{ animationDelay: "700ms" }}
        >
          <div className="flex items-center gap-4 text-left">
            <Image
              src={appIcon}
              alt=""
              className="size-[clamp(3.5rem,5.5vw,4.5rem)] rounded-[22%] shadow-[0_10px_24px_-12px_rgb(30_25_22/0.6)]"
            />
            <div>
              <p className="text-[clamp(1.25rem,2vw,1.625rem)] font-bold leading-tight text-brand-ink">
                Téléchargez l&apos;app
              </p>
              <p className="text-[clamp(1rem,1.4vw,1.2rem)] text-brand-ink/70">Gratuite sur iPhone et Android</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 portrait:justify-center">
            {STORE_BADGES.map(({ src, alt }) => (
              <Image key={alt} src={src} alt={alt} className="h-[clamp(3.25rem,5vw,4.25rem)] w-auto" />
            ))}
          </div>
        </div>
      </div>

      <AppShowcase />
    </div>
  );
}

/** Téléphone posé sur la fleur, comme dans la présentation de l'app */
function AppShowcase() {
  return (
    <div
      aria-hidden
      className="relative grid h-(--phone) w-[calc(var(--phone)*0.92)] shrink-0 place-items-center [--phone:min(72dvh,40vw)] portrait:[--phone:min(38dvh,64vw)] animate-in fade-in-0 zoom-in-95 duration-700"
    >
      <Flower className="absolute size-[calc(var(--phone)*0.92)] text-brand-wine motion-safe:animate-[spin_60s_linear_infinite]" />

      {/* Largeur : l'écran garde les proportions de la capture */}
      <div className="relative h-full w-[calc(var(--phone)*0.476)] -rotate-[4deg] rounded-[calc(var(--phone)*0.07)] bg-brand-ink p-[calc(var(--phone)*0.013)] shadow-[0_40px_70px_-30px_rgb(30_25_22/0.6)]">
        <div className="relative h-full overflow-hidden rounded-[calc(var(--phone)*0.058)] bg-white">
          <Image src={appScreenshot} alt="" sizes="20vw" className="size-full object-cover object-top" />
          <span className="absolute left-1/2 top-[1.3%] h-[4.3%] w-[32%] -translate-x-1/2 rounded-full bg-black" />
        </div>
      </div>

      <span
        className="absolute -left-[8%] top-[40%] flex -rotate-6 items-center gap-2 whitespace-nowrap rounded-full bg-brand-sun px-4 py-2 text-[clamp(1rem,1.5vw,1.25rem)] font-semibold text-brand-ink shadow-md animate-in fade-in-0 zoom-in-50 fill-mode-both duration-500"
        style={{ animationDelay: "900ms" }}
      >
        <Sparkle className="size-5 fill-current" />1 € = 1 point
      </span>

      {/* Notification de l'app */}
      <div
        className="absolute -right-[8%] bottom-[12%] flex w-[clamp(16rem,26vw,20rem)] items-center gap-3 rounded-[1.25rem] bg-white/95 p-3 text-left shadow-[0_20px_40px_-20px_rgb(30_25_22/0.5)] animate-in fade-in-0 slide-in-from-right-4 fill-mode-both duration-500"
        style={{ animationDelay: "1100ms" }}
      >
        <Image src={appIcon} alt="" className="size-12 shrink-0 rounded-[22%]" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2 text-xs text-brand-ink/50">
            <span className="font-medium uppercase tracking-wide">Resto Rouen</span>
            <span className="shrink-0">maintenant</span>
          </div>
          <p className="mt-0.5 text-[clamp(0.9375rem,1.3vw,1.0625rem)] font-semibold leading-tight text-brand-ink">
            Points récupérés
          </p>
          <p className="text-pretty text-[clamp(0.8125rem,1.1vw,0.9375rem)] leading-snug text-brand-ink/70">
            +12 points pour la commande n°&nbsp;42
          </p>
        </div>
      </div>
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
