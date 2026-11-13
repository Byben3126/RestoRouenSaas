import type { OrderCompletedPayload } from "./use-tablet-socket";

/** Durée d'affichage d'une commande, à partir de sa réception */
export const DISPLAY_MS = 2 * 60_000;

/** Une commande reste « nouvelle » (badge sur sa pastille) pendant ce délai */
export const NEW_ORDER_MS = 8_000;

export type TabletOrder = {
  id: number;
  token: string;
  points: number;
  ref?: string;
  receivedAt: number;
  /** Fin d'affichage : DISPLAY_MS après réception, ou plus tôt si le token expire avant */
  endsAt: number;
};

let lastId = 0;

/**
 * Ajoute une commande à la file, dans l'ordre d'arrivée, en retirant celles déjà terminées.
 * Un nouveau token pour une commande déjà affichée (même ref) remplace l'ancien à sa place.
 */
export function addOrder(orders: TabletOrder[], payload: OrderCompletedPayload, now: number): TabletOrder[] {
  const tokenEnd = Date.parse(payload.expiresAt);
  const order: TabletOrder = {
    id: ++lastId,
    token: payload.token,
    points: payload.points,
    ref: payload.ref,
    receivedAt: now,
    endsAt: Number.isNaN(tokenEnd) ? now + DISPLAY_MS : Math.min(now + DISPLAY_MS, tokenEnd),
  };

  const active = orders.filter((o) => o.endsAt > now);
  const sameRef = order.ref ? active.findIndex((o) => o.ref === order.ref) : -1;
  if (sameRef === -1) return [...active, order];

  // Même id : la commande reste sélectionnée si elle l'était
  return active.map((o, i) => (i === sameRef ? { ...order, id: o.id } : o));
}

/** Temps restant au format m:ss */
export function formatRemaining(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
