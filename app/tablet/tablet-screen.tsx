"use client";

import { memo, useEffect, useState } from "react";
import { Gift, RotateCw, ScanLine, ShoppingBag, TabletSmartphone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import { cn } from "@/lib/utils";
import { addOrder, formatRemaining, NEW_ORDER_MS, type TabletOrder } from "./order-queue";
import { useTabletSocket, useTabletToken, type TabletStatus } from "./use-tablet-socket";

/**
 * Écran de la tablette posée près de la caisse, face au client.
 * Quand une commande est terminée, l'API envoie son token : il s'affiche en QR code, que le client
 * scanne avec l'app pour récupérer ses points. Les commandes arrivées entre-temps attendent en
 * pastilles sous le QR code ; le client touche la sienne pour l'afficher.
 */
export default function TabletScreen() {
  const token = useTabletToken();
  const [orders, setOrders]         = useState<TabletOrder[]>([]);
  const [selectedId, setSelectedId] = useState<number>();
  const status = useTabletSocket(token, (payload) => setOrders((prev) => addOrder(prev, payload, Date.now())));
  const now = useNow(1000);
  useWakeLock();

  const active  = orders.filter((o) => o.endsAt > now);
  // La commande touchée, sinon la plus ancienne encore affichée
  const current = active.find((o) => o.id === selectedId) ?? active[0];

  let content: React.ReactNode;
  if (!token || status === "rejected") content = <SetupMessage rejected={!!token} />;
  else if (current) content = <OrderView current={current} orders={active} now={now} onSelect={setSelectedId} />;
  else content = <IdleView />;

  return (
    <main className="relative flex h-dvh w-full flex-col overflow-hidden text-white select-none">
      <TabletBackground />
      <div className="relative flex flex-1 flex-col">{content}</div>
      {token && status !== "rejected" && <StatusPill status={status} />}
    </main>
  );
}

// ─── Hooks ───────────────────────────────────────────────────────────────────

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** Garde l'écran allumé tant que la page est visible (perdu à chaque mise en arrière-plan) */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    const request = async () => {
      try {
        lock = await navigator.wakeLock?.request("screen");
      } catch {
        // Non supporté ou refusé (contexte non sécurisé, batterie faible…)
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void request();
    };

    void request();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      void lock?.release();
    };
  }, []);
}

// ─── Fond ────────────────────────────────────────────────────────────────────

function TabletBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-[oklch(0.19_0.03_45)]">
      <div className="absolute -left-[25%] -top-[30%] size-[85vmax] rounded-full bg-[radial-gradient(closest-side,oklch(0.7_0.16_60/0.5),transparent)] animate-[tablet-drift_36s_ease-in-out_infinite_alternate] motion-reduce:animate-none" />
      <div className="absolute -bottom-[35%] -right-[20%] size-[80vmax] rounded-full bg-[radial-gradient(closest-side,oklch(0.62_0.19_28/0.42),transparent)] animate-[tablet-drift_44s_ease-in-out_-12s_infinite_alternate-reverse] motion-reduce:animate-none" />
      {/* Trame de points et vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(oklch(1_0_0/0.07)_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,oklch(0.12_0.02_45/0.75))]" />
    </div>
  );
}

// ─── Écrans ──────────────────────────────────────────────────────────────────

const STEPS = [
  { icon: ShoppingBag, label: "Commandez" },
  { icon: ScanLine,    label: "Scannez le QR code" },
  { icon: Gift,        label: "Profitez de vos récompenses" },
];

function IdleView() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-12 px-8 text-center animate-in fade-in-0 duration-700">
      <div className="max-w-3xl space-y-5">
        <h1 className="text-balance text-5xl font-semibold tracking-tight md:text-6xl">
          Vos points fidélité, en un scan
        </h1>
        <p className="mx-auto max-w-2xl text-pretty text-xl text-white/70 md:text-2xl">
          Quand votre commande est prête, un QR code s&apos;affiche ici. Scannez-le avec l&apos;application
          pour cumuler vos points.
        </p>
      </div>
      <ol className="grid w-full max-w-3xl gap-4 sm:grid-cols-3">
        {STEPS.map(({ icon: Icon, label }, i) => (
          <li
            key={label}
            className="flex flex-col items-center gap-3 rounded-3xl bg-white/[0.07] px-5 py-6 ring-1 ring-white/10"
          >
            <span className="flex size-14 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
              <Icon className="size-7" />
            </span>
            <span className="text-lg font-medium">
              <span className="text-white/50">{i + 1}. </span>
              {label}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function OrderView({ current, orders, now, onSelect }: {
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
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-8 md:gap-8">
      {/* key : chaque commande affichée rejoue l'animation d'entrée */}
      <div key={current.id} className="flex flex-col items-center gap-5 animate-in fade-in-0 zoom-in-95 duration-500">
        <div className="text-center">
          <p className="text-lg font-medium uppercase tracking-[0.18em] text-amber-300">
            {current.ref ? `Commande n° ${current.ref}` : "Votre commande est prête"}
          </p>
          <p className="mt-1 text-5xl font-semibold tracking-tight md:text-6xl">
            +{current.points} point{current.points > 1 ? "s" : ""}
          </p>
        </div>

        <div className="rounded-[2rem] bg-white p-6 text-neutral-900 shadow-2xl shadow-black/40">
          <OrderQr value={current.token} small={hasQueue} />
          <div className="mt-5 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200">
              <div
                className="h-full rounded-full bg-amber-500 transition-[width] duration-1000 ease-linear"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            <span className="w-11 text-right font-mono text-sm tabular-nums text-neutral-500">
              {formatRemaining(remaining)}
            </span>
          </div>
        </div>

        <p className="flex items-center gap-2.5 text-center text-xl text-white/80">
          <ScanLine className="size-6 shrink-0 text-amber-300" />
          Scannez avec l&apos;application pour récupérer vos points
        </p>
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
    <div className="w-full max-w-4xl animate-in fade-in-0 slide-in-from-bottom-4 duration-500">
      <p className="mb-3 text-center text-base font-medium text-white/60">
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
                "relative min-w-32 rounded-2xl px-5 py-3 text-left ring-1 transition-colors animate-in fade-in-0 zoom-in-90 duration-300",
                selected
                  ? "bg-white text-neutral-900 ring-white"
                  : "bg-white/10 text-white ring-white/15 active:bg-white/20",
                isNew && "ring-2 ring-amber-300",
              )}
            >
              <span className="block text-lg font-semibold">
                {order.ref ? `n° ${order.ref}` : `Prête à ${formatClock(order.receivedAt)}`}
              </span>
              <span className={cn("block text-sm", selected ? "text-neutral-500" : "text-white/60")}>
                +{order.points} pts · {formatRemaining(order.endsAt - now)}
              </span>
              {isNew && (
                <span className="absolute -right-2 -top-2.5 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-semibold text-neutral-900 animate-in zoom-in-50 duration-300">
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

/** Mémoïsé : l'écran se rafraîchit chaque seconde pour le décompte */
const OrderQr = memo(function OrderQr({ value, small }: { value: string; small: boolean }) {
  return (
    <QRCodeSVG
      value={value}
      size={512}
      level="M"
      marginSize={0}
      title="QR code de la commande"
      className={cn(
        "block aspect-square h-auto transition-[width] duration-500",
        small ? "w-[min(38dvh,64vw)]" : "w-[min(46dvh,72vw)]",
      )}
    />
  );
});

function SetupMessage({ rejected }: { rejected: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-7 px-8 text-center animate-in fade-in-0 duration-500">
      <span className="flex size-20 items-center justify-center rounded-3xl bg-white/10 ring-1 ring-white/15">
        <TabletSmartphone className="size-9 text-white/80" />
      </span>
      <div className="max-w-xl space-y-3">
        <h1 className="text-4xl font-semibold tracking-tight">
          {rejected ? "Tablette non reconnue" : "Tablette non configurée"}
        </h1>
        <p className="text-pretty text-lg text-white/70">
          {rejected && "Son QR code n'est plus valable. "}
          Dans le tableau de bord, ouvrez Restaurant, dépliez le point de vente et générez un QR code
          dans «&nbsp;Tablette&nbsp;». Scannez-le ensuite avec cette tablette.
        </p>
      </div>
      {rejected && (
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-base font-medium ring-1 ring-white/15 active:bg-white/20"
        >
          <RotateCw className="size-4" />
          Réessayer
        </button>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: TabletStatus }) {
  const connected = status === "connected";
  return (
    <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-black/25 px-3 py-1.5 text-xs text-white/60">
      <span className={cn("size-2 rounded-full", connected ? "bg-emerald-400" : "bg-amber-400 animate-pulse")} />
      {connected ? "Connectée" : status === "connecting" ? "Connexion…" : "Reconnexion…"}
    </div>
  );
}

function formatClock(time: number) {
  return new Date(time).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}
