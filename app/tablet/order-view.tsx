import Image from "next/image";
import { memo } from "react";
import { QRCodeSVG } from "qrcode.react";

import { cn } from "@/lib/utils";
import appIcon from "./assets/app-icon.png";
import phoneIcon from "./assets/poster/phone-icon.svg";
import rewardIcon from "./assets/poster/reward-icon.svg";
import { formatRemaining, NEW_ORDER_MS, type TabletOrder } from "./order-queue";
import { PosterColumn, PosterStage, type PosterStep, PosterSteps, PosterTitle, PosterUnderlined, u } from "./poster-layout";
import { PosterSplash, PosterTicket } from "./poster-shapes";

/** Écran d'une commande prête, repris de l'affiche « C'est le moment de récupérer tes points » */

const STEPS: PosterStep[] = [
  { label: "Scanner le Qr code.", icon: phoneIcon,  iconBox: [48, 72, 97], digitBox: [13, 10] },
  { label: "Récupère tes points", icon: PiggyIcon,  iconBox: [46, 77, 82], digitBox: [5, 0] },
  { label: <>Profiter de cadeaux<br />et promotions.</>, icon: rewardIcon, iconBox: [28, 92, 78], digitBox: [1, 0] },
];

export function OrderView({ current, orders, now, restaurantName, onSelect }: {
  current: TabletOrder;
  /** Commandes encore affichées, dans l'ordre d'arrivée (current comprise) */
  orders: TabletOrder[];
  now: number;
  /** Enseigne du point de vente, reçue à la connexion */
  restaurantName?: string;
  onSelect: (id: number) => void;
}) {
  const hasQueue = orders.length > 1;

  return (
    <PosterStage className={cn("landscape:pr-[calc(var(--u)*40)]", hasQueue && "pb-[calc(var(--u)*150)]")}>
      <PosterColumn width={785}>
        {/* key : chaque commande affichée rejoue l'animation d'entrée */}
        <PosterTitle key={current.id}>
          C&rsquo;est le moment
          <br />
          de récupérer tes
          <br />
          {current.points} <PosterUnderlined>point{current.points > 1 ? "s" : ""}</PosterUnderlined>&nbsp;!
        </PosterTitle>
        <PosterSteps steps={STEPS} marginTop={130} indent={62} fontSize={40} />
      </PosterColumn>

      {/* Ticket posé sur la fleur (cadre de 680 × 740) */}
      <div className="relative shrink-0" style={{ width: u(680), height: u(740) }}>
        <PosterSplash
          aria-hidden
          className="absolute rotate-[15deg] text-brand-wine animate-in fade-in-0 zoom-in-90 duration-700"
          style={{ left: u(-10), top: u(51), width: u(700) }}
        />
        <Ticket key={current.id} order={current} remaining={current.endsAt - now} restaurantName={restaurantName} />
      </div>

      {hasQueue && <OrderQueue current={current} orders={orders} now={now} onSelect={onSelect} />}
    </PosterStage>
  );
}

// ─── Ticket ──────────────────────────────────────────────────────────────────

// Cotes du ticket, avant sa rotation de 9° : ticket.svg (343 × 491, pointillé et encoches à y = 358) agrandi
const TICKET_SCALE = 466 / 343;
const TICKET_W = 343 * TICKET_SCALE;
const TICKET_H = 491 * TICKET_SCALE;
/** Hauteur de la ligne pointillée */
const DASHES_Y = 358 * TICKET_SCALE;
const QR_SIZE = 318;

function Ticket({ order, remaining, restaurantName }: { order: TabletOrder; remaining: number; restaurantName?: string }) {
  return (
    <div
      className="absolute rotate-[9deg] drop-shadow-[0_30px_40px_rgb(30_25_22/0.25)] animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-4 duration-500"
      style={{ left: u(112), top: u(29), width: u(TICKET_W), height: u(TICKET_H) }}
    >
      <div className="relative size-full text-brand-ink">
        <PosterTicket className="absolute inset-0 size-full text-white" />
        <div className="absolute flex items-center" style={{ left: u(36), right: u(36), top: u(36) }}>
          <Image
            src={appIcon}
            alt=""
            sizes="10vw"
            className="rounded-[22%]"
            style={{ width: u(46), height: u(46) }}
          />
          <span className="font-sans font-medium tracking-[-0.02em]" style={{ marginLeft: u(16), fontSize: u(27) }}>
            Resto Rouen
          </span>
          <span
            className="ml-auto font-sans font-medium tabular-nums"
            style={{ fontSize: u(20) }}
            aria-label={`Encore ${formatRemaining(remaining)}`}
          >
            {Math.max(0, Math.ceil(remaining / 1000))}s
          </span>
        </div>

        <div className="absolute" style={{ left: u((TICKET_W - QR_SIZE) / 2), top: u(108) }}>
          <OrderQr value={claimUrl(order)} />
        </div>

        <div
          className="absolute flex items-end justify-between font-sans"
          style={{ left: u(36), right: u(36), top: u(DASHES_Y + 38), bottom: u(36) }}
        >
          <dl className="flex flex-col" style={{ gap: u(14) }}>
            {/* Avant l'événement outlet (ou avec une API qui ne l'envoie pas), le numéro de commande */}
            {restaurantName ? (
              <TicketField label="Enseigne" value={restaurantName} />
            ) : (
              order.ref && <TicketField label="Commande" value={`n° ${order.ref}`} />
            )}
            <TicketField label="Date d'achat" value={formatDate(order.receivedAt)} />
          </dl>
          <dl className="text-right">
            <dt className="uppercase tracking-[0.04em] text-brand-ink/60" style={{ fontSize: u(15) }}>Points</dt>
            <dd className="font-semibold leading-none tracking-[-0.02em]" style={{ fontSize: u(60), marginTop: u(6) }}>
              {order.points}
            </dd>
          </dl>
        </div>
      </div>
    </div>
  );
}

function TicketField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="uppercase tracking-[0.04em] text-brand-ink/60" style={{ fontSize: u(15) }}>{label}</dt>
      <dd className="font-medium leading-tight" style={{ fontSize: u(27) }}>{value}</dd>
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
      fgColor="#000000"
      title="QR code de la commande"
      className="block aspect-square h-auto w-[calc(var(--u)*318)]"
    />
  );
});

// ─── File d'attente ──────────────────────────────────────────────────────────

/** Pastilles des commandes prêtes : le client touche la sienne pour afficher son QR code */
function OrderQueue({ current, orders, now, onSelect }: {
  current: TabletOrder;
  orders: TabletOrder[];
  now: number;
  onSelect: (id: number) => void;
}) {
  return (
    <div
      className="absolute inset-x-0 flex flex-col items-center px-[6vw] animate-in fade-in-0 slide-in-from-bottom-4 duration-500"
      style={{ bottom: u(32) }}
    >
      <p className="font-medium text-brand-ink/70" style={{ fontSize: u(20), marginBottom: u(12) }}>
        {orders.length} commandes prêtes · touchez votre numéro
      </p>
      <div className="flex flex-wrap justify-center" style={{ gap: u(14) }}>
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
                "relative text-left transition-colors animate-in fade-in-0 zoom-in-90 duration-300",
                selected
                  ? "bg-brand-wine text-brand-vanilla"
                  : "bg-white text-brand-ink shadow-[0_10px_20px_-14px_rgb(30_25_22/0.5)] active:bg-brand-vanilla",
              )}
              style={{ borderRadius: u(20), padding: `${u(10)} ${u(24)}`, minWidth: u(160) }}
            >
              <span className="block font-semibold" style={{ fontSize: u(24) }}>
                {order.ref ? `n° ${order.ref}` : `Prête à ${formatClock(order.receivedAt)}`}
              </span>
              <span className={cn("block", selected ? "text-brand-vanilla/75" : "text-brand-ink/60")} style={{ fontSize: u(17) }}>
                +{order.points} pts · {formatRemaining(order.endsAt - now)}
              </span>
              {isNew && (
                <span
                  className="absolute -right-2 -top-2.5 rounded-full bg-brand-sun font-semibold text-brand-ink shadow-sm animate-in zoom-in-50 duration-300"
                  style={{ fontSize: u(14), padding: `${u(2)} ${u(10)}` }}
                >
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

// ─── Utilitaires ─────────────────────────────────────────────────────────────

/** Tirelire et sa pièce, dessinée dans le style des icônes de l'affiche (contour noir, fond blanc) */
function PiggyIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 77 82" fill="none" stroke="#000" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      <path
        fill="#fff"
        d="M10 53C10 39 22 31 38 31c8 0 14 2 18 5l7-5v11c3 3 4 6 5 9h5v10l-6 1c-2 5-6 9-10 11v8h-8l-1-5c-5 1-12 1-17 0l-1 5h-8l-1-9c-7-4-11-11-11-19Z"
      />
      <path d="M10 51c-5 0-7-4-5-7M30 38h9" />
      <circle cx={58} cy={47} r={1.2} fill="#000" />
      <circle cx={34} cy={13} r={9} fill="#fff" />
      <circle cx={34} cy={13} r={1.5} fill="#000" />
    </svg>
  );
}

/** « 12 sept 2026 », comme sur l'affiche : mois abrégé sans son point */
function formatDate(time: number) {
  return new Date(time)
    .toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })
    .replace(".", "");
}

function formatClock(time: number) {
  return new Date(time).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}
