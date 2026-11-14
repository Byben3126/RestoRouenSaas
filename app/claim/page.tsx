import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Clock, QrCode } from "lucide-react";

import { WarmBackground } from "@/components/brand/warm-background";
import { ClaimFlow, type Platform } from "./claim-flow";

export const metadata: Metadata = {
  title: "Récupérer mes points",
  robots: { index: false },
};

export const viewport: Viewport = {
  themeColor: "#2a1a10",
};

/**
 * Page ouverte par le QR code de la tablette (/claim?token=…&points=…), sur le téléphone du client.
 * Si l'app est installée et que les Universal Links / App Links sont configurés, le système ouvre
 * l'app directement et cette page ne s'affiche pas (voir app/.well-known).
 */
export default async function ClaimPage({ searchParams }: {
  searchParams: Promise<{ token?: string | string[]; points?: string | string[]; app?: string | string[] }>;
}) {
  const params = await searchParams;
  const token  = typeof params.token === "string" ? params.token : undefined;
  // Affichage seulement : les points crédités sont ceux de la commande, lus par l'API depuis le token signé
  const points = typeof params.points === "string" ? Number.parseInt(params.points, 10) : NaN;
  const tokenState = readTokenState(token);
  const platform   = detectPlatform((await headers()).get("user-agent") ?? "");

  let content: React.ReactNode;
  if (!token || tokenState.status === "invalid") {
    content = (
      <ClaimMessage
        icon={<QrCode className="size-8" />}
        title="Lien invalide"
        text="Ce lien ne permet pas de récupérer de points. Scannez à nouveau le QR code affiché sur la tablette du restaurant."
      />
    );
  } else if (tokenState.status === "expired") {
    content = (
      <ClaimMessage
        icon={<Clock className="size-8" />}
        title="QR code expiré"
        text="Ce QR code n'est plus valable. Demandez au restaurant de l'afficher à nouveau."
      />
    );
  } else {
    content = (
      <ClaimFlow
        token={token}
        points={Number.isNaN(points) || points <= 0 ? undefined : points}
        expiresAt={tokenState.expiresAt}
        platform={platform}
        stores={{ ios: process.env.APP_STORE_URL, android: process.env.PLAY_STORE_URL }}
        androidPackage={process.env.ANDROID_PACKAGE}
        appMissing={params.app === "missing"}
      />
    );
  }

  return (
    <main className="relative min-h-dvh w-full overflow-hidden text-white">
      <WarmBackground />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-8 pb-10">
        <p className="text-center text-sm font-semibold tracking-[0.2em] text-white/70 uppercase">RestoRouen</p>
        {content}
      </div>
    </main>
  );
}

function ClaimMessage({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl bg-white/10 text-white/80 ring-1 ring-white/15">
        {icon}
      </span>
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-pretty text-base text-white/70">{text}</p>
    </div>
  );
}

type TokenState = { status: "invalid" } | { status: "expired" | "valid"; expiresAt: number };

/** Lit l'expiration du token (JWT de l'API), sans vérifier sa signature : c'est l'API qui la vérifie */
function readTokenState(token: string | undefined): TokenState {
  if (!token) return { status: "invalid" };
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")) as { exp?: unknown };
    if (typeof payload.exp !== "number") return { status: "invalid" };
    const expiresAt = payload.exp * 1000;
    return { status: expiresAt <= Date.now() ? "expired" : "valid", expiresAt };
  } catch {
    return { status: "invalid" };
  }
}

function detectPlatform(userAgent: string): Platform {
  if (/android/i.test(userAgent)) return "android";
  if (/iphone|ipad|ipod/i.test(userAgent)) return "ios";
  // iPadOS se présente comme un Mac : les deux stores sont proposés
  return "other";
}
