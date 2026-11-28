import { useEffect, useEffectEvent, useState } from "react";
import { io } from "socket.io-client";

import { API_URL } from "@/lib/api-client";

const STORAGE_KEY = "tablet-token";

/** Événement `order.completed` du namespace /tablet de l'API (OrderCompletedEvent sans outletId) */
export type OrderCompletedPayload = {
  /** Token signé de la commande, à afficher en QR code */
  token: string;
  /** Expiration du token (date ISO) */
  expiresAt: string;
  points: number;
  ref?: string;
};

/** Événement `outlet` reçu à la connexion : le point de vente de la tablette (TabletOutletPayload de l'API) */
export type TabletOutletPayload = {
  /** Enseigne affichée sur le ticket */
  restaurantName: string;
  outletName: string;
};

export type TabletStatus = "connecting" | "connected" | "reconnecting" | "rejected";

function readTabletToken(): string | null {
  const fromUrl = new URL(window.location.href).searchParams.get("token");
  if (fromUrl) return fromUrl;
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Token de la tablette : `?token=` (QR code du tableau de bord), sinon celui du localStorage.
 * Celui de l'URL est gardé pour les ouvertures suivantes. À n'utiliser que côté client (page sans SSR).
 */
export function useTabletToken(): string | null {
  const [token] = useState(readTabletToken);

  useEffect(() => {
    const url = new URL(window.location.href);
    const fromUrl = url.searchParams.get("token");
    if (!fromUrl) return;
    try {
      localStorage.setItem(STORAGE_KEY, fromUrl);
    } catch {
      // Stockage indisponible : le token ne sert que pour cette session
    }
    // Retiré de l'URL : il ne reste ni dans l'historique ni sur une capture d'écran
    url.searchParams.delete("token");
    window.history.replaceState(null, "", url);
  }, []);

  return token;
}

/** Connexion au namespace /tablet de l'API, authentifiée par le token de la tablette */
export function useTabletSocket(token: string | null, onOrder: (order: OrderCompletedPayload) => void) {
  const [status, setStatus] = useState<TabletStatus>("connecting");
  const [outlet, setOutlet] = useState<TabletOutletPayload>();
  const handleOrder = useEffectEvent(onOrder);

  useEffect(() => {
    if (!token) return;

    const socket = io(`${API_URL}/tablet`, { auth: { token } });
    socket.on("connect", () => setStatus("connected"));
    socket.on("connect_error", () => setStatus("reconnecting"));
    socket.on("disconnect", (reason) => {
      // Le serveur ne coupe lui-même que les tablettes au token refusé, et socket.io ne s'y reconnecte pas
      setStatus(reason === "io server disconnect" ? "rejected" : "reconnecting");
    });
    socket.on("outlet", setOutlet);
    socket.on("order.completed", (order: OrderCompletedPayload) => handleOrder(order));

    return () => {
      socket.disconnect();
    };
  }, [token]);

  return { status, outlet };
}
