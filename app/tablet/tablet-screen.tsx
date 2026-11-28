"use client";

import { useEffect, useState } from "react";

import { CreamBackground } from "@/components/brand/cream-background";
import { addOrder, type TabletOrder } from "./order-queue";
import { IdleView } from "./idle-view";
import { OrderView } from "./order-view";
import { SetupMessage, StatusPill } from "./tablet-views";
import { useTabletSocket, useTabletToken } from "./use-tablet-socket";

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
  const { status, outlet } = useTabletSocket(token, (payload) => setOrders((prev) => addOrder(prev, payload, Date.now())));
  const now = useNow(1000);
  useWakeLock();

  const active  = orders.filter((o) => o.endsAt > now);
  // La commande touchée, sinon la plus ancienne encore affichée
  const current = active.find((o) => o.id === selectedId) ?? active[0];

  let content: React.ReactNode;
  if (!token || status === "rejected") content = <SetupMessage rejected={!!token} />;
  else if (current) {
    content = (
      <OrderView
        current={current}
        orders={active}
        now={now}
        restaurantName={outlet?.restaurantName}
        onSelect={setSelectedId}
      />
    );
  }
  else content = <IdleView />;

  return (
    <main className="relative flex h-dvh w-full flex-col overflow-hidden text-brand-ink select-none">
      <CreamBackground />
      <div className="relative flex flex-1 flex-col">{content}</div>
      {token && status !== "rejected" && <StatusPill status={status} />}
    </main>
  );
}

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
