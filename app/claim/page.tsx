import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { headers } from "next/headers";
import { Clock, QrCode } from "lucide-react";

import { poppins } from "@/components/brand/poppins";
import { cn } from "@/lib/utils";
import appIcon from "../tablet/assets/app-icon.png";
import { PosterComet, PosterSpiral } from "../tablet/poster-shapes";
import { ClaimFlow, type Platform } from "./claim-flow";

type ClaimSearchParams = { token?: string | string[]; points?: string | string[]; app?: string | string[] };

/**
 * - Smart App Banner (Safari iOS) : bandeau « Ouvrir » si l'app est installée, sinon lien vers l'App Store.
 *   app-argument : l'URL de la page, transmise à l'app qui l'ouvre (comme un Universal Link).
 * - Manifeste (related_applications) : permet à Chrome Android de dire si l'app est installée (voir claim-flow).
 */
export async function generateMetadata({ searchParams }: { searchParams: Promise<ClaimSearchParams> }): Promise<Metadata> {
  const appStoreId = process.env.APP_STORE_URL?.match(/\/id(\d+)/)?.[1];
  let appArgument: string | undefined;
  if (appStoreId) {
    const host  = (await headers()).get("host");
    const query = new URLSearchParams(
      Object.entries(await searchParams).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
    );
    if (host) appArgument = `https://${host}/claim?${query}`;
  }

  return {
    title: "Récupérer mes points",
    robots: { index: false },
    manifest: process.env.ANDROID_PACKAGE ? "/claim/manifest.webmanifest" : undefined,
    itunes: appStoreId ? { appId: appStoreId, appArgument } : undefined,
  };
}

export const viewport: Viewport = {
  themeColor: "#efe9d3",
};

/**
 * Page ouverte par le QR code de la tablette (/claim?token=…&points=…), sur le téléphone du client.
 * Si l'app est installée et que les Universal Links / App Links sont configurés, le système ouvre
 * l'app directement et cette page ne s'affiche pas (voir app/.well-known).
 */
export default async function ClaimPage({ searchParams }: {
  searchParams: Promise<ClaimSearchParams>;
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
        text="Ce lien ne permet pas de récupérer de points. Scanne à nouveau le QR code affiché sur la tablette du restaurant."
      />
    );
  } else if (tokenState.status === "expired") {
    content = (
      <ClaimMessage
        icon={<Clock className="size-8" />}
        title="QR code expiré"
        text="Ce QR code n'est plus valable. Demande au restaurant de l'afficher à nouveau."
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
    <main data-page="claim" className={cn(poppins.className, "relative min-h-dvh w-full overflow-hidden bg-brand-cream text-brand-ink")}>
      <ClaimBackground />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <header className="flex items-center gap-2.5">
          <Image src={appIcon} alt="" sizes="32px" className="size-8 rounded-[22%]" priority />
          <span className="text-base font-medium tracking-[-0.02em]">Resto Rouen</span>
        </header>
        {content}
      </div>
    </main>
  );
}

/** Formes sable des affiches, dans les coins */
function ClaimBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden text-brand-sand">
      <PosterComet viewBox="0 0 240 314" className="absolute -right-6 -top-10 w-40" />
      <PosterSpiral className="absolute -bottom-20 -left-24 w-64 rotate-[100deg]" />
    </div>
  );
}

function ClaimMessage({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl border border-brand-ink/10 bg-white text-brand-wine">
        {icon}
      </span>
      <h1 className="text-[32px] font-medium leading-tight tracking-[-0.02em]">{title}</h1>
      <p className="text-pretty text-base text-brand-ink/70">{text}</p>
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
