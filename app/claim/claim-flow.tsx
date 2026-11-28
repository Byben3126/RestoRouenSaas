"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { ArrowRight, Check, Clock, Download, Loader2, Mail, Smartphone } from "lucide-react";

import { claimPointsByEmail } from "@/features/orders/claim-api";
import { cn } from "@/lib/utils";
import appScreenshot from "../tablet/assets/app-screenshot.webp";
import iphoneMockup from "../tablet/assets/poster/iphone-mockup.png";
import underline from "../tablet/assets/poster/underline.svg";

export type Platform = "ios" | "android" | "other";

type Stores = { ios?: string; android?: string };

/** Schéma de l'app mobile (déclaré dans les trustedOrigins de l'API) */
const APP_SCHEME = "restorouen";

/**
 * Le client entre son e-mail : les points vont au compte de cette adresse (ou l'attendent jusqu'à
 * son inscription), puis on l'invite à télécharger l'app. S'il l'a déjà, il l'ouvre et elle récupère
 * les points avec le token.
 */
export function ClaimFlow({ token, points, expiresAt, platform, stores, androidPackage, appMissing: appMissingAtLoad }: {
  token: string;
  /** Points annoncés par la tablette (affichage seulement) */
  points?: number;
  expiresAt: number;
  platform: Platform;
  stores: Stores;
  androidPackage?: string;
  /** Retour de l'intent Android sans app installée */
  appMissing: boolean;
}) {
  const [email, setEmail]           = useState("");
  const [appMissing, setAppMissing] = useState(appMissingAtLoad);
  const appInstalled = useAppInstalled();
  const claim = useMutation({ mutationFn: claimPointsByEmail });

  function openApp() {
    const path = `claim?token=${encodeURIComponent(token)}`;
    if (platform === "android") {
      // Sans l'app, Chrome suit le lien de repli : le Play Store, sinon cette page avec ?app=missing
      const missing = new URL(window.location.href);
      missing.searchParams.set("app", "missing");
      const fallback = stores.android ?? missing.toString();
      const pkg = androidPackage ? `package=${androidPackage};` : "";
      window.location.href = `intent://${path}#Intent;scheme=${APP_SCHEME};${pkg}S.browser_fallback_url=${encodeURIComponent(fallback)};end`;
    } else {
      window.location.href = `${APP_SCHEME}://${path}`;
    }
    // Page toujours au premier plan : l'app n'a pas pris le relais
    window.setTimeout(() => {
      if (document.visibilityState === "visible") setAppMissing(true);
    }, 2000);
  }

  if (claim.isSuccess) {
    return <DownloadStep email={email.trim()} points={claim.data.points ?? points} platform={platform} stores={stores} />;
  }

  return (
    <>
      <form
        className="flex flex-1 flex-col justify-center py-10"
        onSubmit={(e) => {
          e.preventDefault();
          claim.mutate({ token, email: email.trim() });
        }}
      >
        <h1 className="text-[34px] font-medium leading-[1.18] tracking-[-0.02em] animate-in fade-in-0 slide-in-from-bottom-3 duration-700">
          Récupère tes
          <br />
          {points && <>{points} </>}
          <Underlined>point{points === 1 ? "" : "s"}</Underlined>&nbsp;!
        </h1>
        <p className="mt-4 text-pretty text-base text-brand-ink/70 animate-in fade-in-0 fill-mode-both duration-700 [animation-delay:150ms]">
          Entre ton e&#8209;mail, on les garde au chaud sur ton compte Resto Rouen.
        </p>

        <div className="mt-8 animate-in fade-in-0 slide-in-from-bottom-4 fill-mode-both duration-700 [animation-delay:250ms]">
          <label htmlFor="claim-email" className="sr-only">Adresse e-mail</label>
          <div className="relative">
            <Mail aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-brand-ink/40" />
            {/* 16 px minimum : en dessous, iOS zoome sur le champ */}
            <input
              id="claim-email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              enterKeyHint="send"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="ton@email.fr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={claim.isError}
              aria-describedby={claim.isError ? "claim-error" : undefined}
              className="h-13 w-full rounded-xl border border-brand-ink/10 bg-white pl-12 pr-4 text-base text-brand-ink outline-none transition-colors placeholder:text-brand-ink/35 focus:border-brand-wine aria-invalid:border-red-600"
            />
          </div>
          {claim.isError && (
            <p id="claim-error" role="alert" className="mt-2.5 px-1 text-sm text-red-700">{claimErrorMessage(claim.error)}</p>
          )}
          <button
            type="submit"
            disabled={claim.isPending}
            className="mt-3 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-brand-wine text-base font-semibold text-white transition active:scale-[0.98] active:bg-[#7f2b40] disabled:opacity-70"
          >
            Valider
            {claim.isPending ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-5" />}
          </button>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-sm text-brand-ink/55">
            <Clock className="size-3.5" />
            À récupérer avant {formatTime(expiresAt)}
          </p>
        </div>
      </form>

      <div className="text-center animate-in fade-in-0 fill-mode-both duration-700 [animation-delay:400ms]">
        {appMissing && (
          <div role="status" className="mb-4 rounded-xl border border-brand-ink/10 bg-white p-4 text-left text-sm animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
            <p className="font-medium">L&apos;app ne s&apos;est pas ouverte&nbsp;?</p>
            <p className="mt-1 text-brand-ink/70">
              Entre ton e&#8209;mail ci-dessus pour garder tes points, puis télécharge l&apos;app.
            </p>
          </div>
        )}
        {appInstalled ? (
          <button
            type="button"
            onClick={openApp}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl border border-brand-ink/10 bg-white text-base font-semibold text-brand-ink transition active:scale-[0.98]"
          >
            <Smartphone className="size-5" />
            Ouvrir l&apos;app Resto Rouen
          </button>
        ) : (
          <button
            type="button"
            onClick={openApp}
            className="px-4 py-3 text-base font-medium text-brand-ink underline underline-offset-4 active:opacity-60"
          >
            J&apos;ai déjà l&apos;app Resto Rouen&nbsp;?
          </button>
        )}
      </div>
    </>
  );
}

type RelatedAppsNavigator = Navigator & { getInstalledRelatedApps?: () => Promise<{ platform: string; id?: string }[]> };

/**
 * L'app est-elle installée ? Seul Chrome Android sait répondre (manifeste claim/manifest.webmanifest
 * et asset_statements dans l'app) ; ailleurs, toujours false. Une réponse vide ne prouve pas l'absence
 * de l'app (asset_statements manquant, autre navigateur…) : on ne s'en sert que pour proposer de l'ouvrir.
 */
function useAppInstalled() {
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    (navigator as RelatedAppsNavigator).getInstalledRelatedApps?.()
      .then((apps) => setInstalled(apps.length > 0))
      .catch(() => {});
  }, []);
  return installed;
}

/** Points mis de côté : on pousse le téléchargement de l'app */
function DownloadStep({ email, points, platform, stores }: {
  email: string;
  points?: number;
  platform: Platform;
  stores: Stores;
}) {
  const links = storeLinks(platform, stores);

  return (
    <div className="flex flex-1 flex-col justify-center py-8 text-center">
      <PhonePreview points={points} />

      <h1 className="mt-8 text-[32px] font-medium leading-[1.18] tracking-[-0.02em] animate-in fade-in-0 slide-in-from-bottom-3 fill-mode-both duration-700 [animation-delay:150ms]">
        C&apos;est dans la poche&nbsp;!
      </h1>
      <p className="mx-auto mt-3 max-w-[22rem] text-pretty text-base text-brand-ink/70 animate-in fade-in-0 fill-mode-both duration-700 [animation-delay:250ms]">
        {points ? `Tes ${points} point${points > 1 ? "s" : ""} t'attendent` : "Tes points t'attendent"} sur le compte{" "}
        <strong className="break-all font-medium text-brand-ink">{email}</strong>. Télécharge l&apos;app et
        connecte-toi avec cette adresse pour en profiter.
      </p>

      {links.length > 0 && (
        <div className="mt-8 flex flex-col gap-2.5 animate-in fade-in-0 slide-in-from-bottom-4 fill-mode-both duration-700 [animation-delay:350ms]">
          {links.map(({ href, label }, i) => (
            <a
              key={href}
              href={href}
              className={cn(
                "flex h-13 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold transition active:scale-[0.98]",
                i === 0
                  ? "bg-brand-wine text-white active:bg-[#7f2b40]"
                  : "border border-brand-ink/10 bg-white text-brand-ink",
              )}
            >
              <Download className="size-5" />
              {label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// Écran du mockup (iphone-mockup.png, 388 × 800), comme sur l'affiche de la tablette
const MOCKUP_SCREEN = { left: 17 / 388, top: 15 / 800, width: 355 / 388, height: 771 / 800, radius: 55 / 388 };

/** L'app dans son téléphone, avec la pastille des points gagnés */
function PhonePreview({ points }: { points?: number }) {
  return (
    <div className="relative mx-auto h-[260px] w-[126px] -rotate-6 animate-in fade-in-0 zoom-in-90 duration-700">
      <div
        className="absolute overflow-hidden bg-black"
        style={{
          left: `${MOCKUP_SCREEN.left * 100}%`,
          top: `${MOCKUP_SCREEN.top * 100}%`,
          width: `${MOCKUP_SCREEN.width * 100}%`,
          height: `${MOCKUP_SCREEN.height * 100}%`,
          borderRadius: `${MOCKUP_SCREEN.radius * 126}px`,
        }}
      >
        <Image src={appScreenshot} alt="" sizes="126px" className="size-full object-cover object-top" priority />
      </div>
      <Image src={iphoneMockup} alt="" sizes="126px" className="absolute inset-0 size-full drop-shadow-[0_20px_30px_rgb(30_25_22/0.3)]" priority />
      <span className="absolute -right-12 top-10 flex size-[76px] rotate-12 flex-col items-center justify-center rounded-full bg-brand-sun text-brand-ink animate-in zoom-in-50 fill-mode-both duration-500 [animation-delay:500ms]">
        {points ? (
          <>
            <span className="text-2xl font-semibold leading-none">+{points}</span>
            <span className="text-xs font-medium">point{points > 1 ? "s" : ""}</span>
          </>
        ) : (
          <Check className="size-8" strokeWidth={3} />
        )}
      </span>
    </div>
  );
}

/** Mot souligné du trait bordeaux des affiches */
function Underlined({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block">
      {children}
      <Image src={underline} alt="" unoptimized className="absolute left-[4%] top-[0.91em] h-auto w-[86%] max-w-none" />
    </span>
  );
}

/** Le store de la plateforme, les deux si elle est inconnue ; rien pour un store non configuré */
function storeLinks(platform: Platform, stores: Stores) {
  const ios     = platform !== "android" && stores.ios ? [{ href: stores.ios, label: "App Store" }] : [];
  const android = platform !== "ios" && stores.android ? [{ href: stores.android, label: "Google Play" }] : [];
  const links   = [...ios, ...android];
  // Un seul store : bouton générique
  return links.length === 1 ? [{ href: links[0].href, label: "Télécharger l'app" }] : links;
}

function claimErrorMessage(err: unknown): string {
  if (!isAxiosError(err) || !err.response) return "Connexion impossible. Vérifie ton réseau et réessaie.";
  const { status, data } = err.response;
  const message = (data as { message?: unknown } | undefined)?.message;
  if (status === 409) return "Les points de cette commande ont déjà été récupérés.";
  // Validation du DTO : liste de messages ; token refusé : message texte
  if (status === 400 && Array.isArray(message)) return "Cette adresse e-mail n'est pas valide.";
  if (status === 400) return "Ce QR code a expiré. Demande au restaurant de l'afficher à nouveau.";
  return "Une erreur est survenue. Réessaie dans un instant.";
}

/** Heure de Paris : même rendu côté serveur et côté client */
function formatTime(time: number) {
  return new Date(time).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
}
