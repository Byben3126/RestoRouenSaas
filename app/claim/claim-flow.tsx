"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { ArrowLeft, ChevronRight, CircleCheck, Clock, Download, Loader2, Mail, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { claimPointsByEmail } from "@/features/orders/claim-api";
import { cn } from "@/lib/utils";

export type Platform = "ios" | "android" | "other";

type Stores = { ios?: string; android?: string };

/** Schéma de l'app mobile (déclaré dans les trustedOrigins de l'API) */
const APP_SCHEME = "restorouen";

/**
 * Choix du client : ouvrir l'app (qui récupère les points avec le token), ou les garder
 * pour plus tard sur le compte de son adresse e-mail.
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
  const [step, setStep]             = useState<"choice" | "email" | "done">("choice");
  const [email, setEmail]           = useState("");
  const [appMissing, setAppMissing] = useState(appMissingAtLoad);
  const claim = useMutation({ mutationFn: claimPointsByEmail, onSuccess: () => setStep("done") });

  const deadline = formatTime(expiresAt);
  const claimed  = claim.data?.points ?? points;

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

  return (
    <>
      <div className="mt-10 mb-8 text-center animate-in fade-in-0 slide-in-from-bottom-2 duration-500">
        <p className="text-6xl font-semibold tracking-tight text-amber-300">
          {claimed ? `+${claimed}` : step === "done" ? "C'est noté" : "Vos points"}
        </p>
        <p className="mt-1 text-xl text-white/80">
          {step === "done"
            ? claimed ? `point${claimed > 1 ? "s" : ""} mis de côté` : "vos points sont mis de côté"
            : claimed ? `point${claimed > 1 ? "s" : ""} vous attendent` : "vous attendent"}
        </p>
        {step !== "done" && (
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm text-white/70">
            <Clock className="size-3.5" />
            À récupérer avant {deadline}
          </p>
        )}
      </div>

      <div className="rounded-3xl bg-white p-5 text-neutral-900 shadow-2xl shadow-black/30">
        {step === "choice" && (
          <div key="choice" className="animate-in fade-in-0 duration-300">
            <h1 className="text-lg font-semibold">Comment récupérer vos points&nbsp;?</h1>
            <div className="mt-4 space-y-3">
              <OptionButton
                primary
                icon={<Smartphone className="size-5" />}
                title="Dans l'application"
                text="Ouvrez RestoRouen pour les ajouter à votre compte."
                onClick={openApp}
              />
              {appMissing && (
                <div role="status" className="rounded-2xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200 animate-in fade-in-0 duration-300">
                  <p className="font-medium text-amber-950">L&apos;application ne s&apos;est pas ouverte&nbsp;?</p>
                  <p className="mt-1 text-amber-900">
                    Installez-la, puis revenez sur cette page avant {deadline} pour l&apos;ouvrir. Vous pouvez
                    aussi garder vos points pour plus tard.
                  </p>
                  <StoreButtons platform={platform} stores={stores} className="mt-3 justify-start" />
                </div>
              )}
              <OptionButton
                icon={<Mail className="size-5" />}
                // « e‑mail » avec un trait d'union insécable (U+2011) : ne se coupe pas en fin de ligne
                title="Plus tard, par e‑mail"
                text="Ils vous attendront sur le compte de votre adresse e‑mail."
                onClick={() => setStep("email")}
              />
            </div>
            {!appMissing && hasStore(platform, stores) && (
              <div className="mt-5 border-t pt-4 text-center">
                <p className="text-sm text-neutral-500">Pas encore l&apos;application&nbsp;?</p>
                <StoreButtons platform={platform} stores={stores} className="mt-2" />
              </div>
            )}
          </div>
        )}

        {step === "email" && (
          <form
            key="email"
            className="space-y-4 animate-in fade-in-0 duration-300"
            onSubmit={(e) => {
              e.preventDefault();
              claim.mutate({ token, email: email.trim() });
            }}
          >
            <button
              type="button"
              onClick={() => { claim.reset(); setStep("choice"); }}
              className="-ml-1 flex items-center gap-1 text-sm text-neutral-500 active:text-neutral-900"
            >
              <ArrowLeft className="size-4" />
              Retour
            </button>
            <div>
              <h1 className="text-lg font-semibold">Récupérer mes points plus tard</h1>
              <p className="mt-1 text-sm text-neutral-600">
                Ils seront ajoutés au compte RestoRouen de cette adresse, dès sa création si vous n&apos;en
                avez pas encore.
              </p>
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Adresse e-mail</span>
              {/* text-base : en dessous de 16 px, iOS zoome sur le champ */}
              <Input
                type="email"
                required
                autoFocus
                autoComplete="email"
                inputMode="email"
                placeholder="vous@exemple.fr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={claim.isError}
                className="h-12 rounded-xl text-base"
              />
            </label>
            {claim.isError && (
              <p role="alert" className="text-sm text-red-600">{claimErrorMessage(claim.error)}</p>
            )}
            <Button type="submit" disabled={claim.isPending} className="h-12 w-full rounded-xl text-base">
              {claim.isPending && <Loader2 className="animate-spin" />}
              Envoyer
            </Button>
          </form>
        )}

        {step === "done" && (
          <div key="done" className="text-center animate-in fade-in-0 zoom-in-95 duration-300">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CircleCheck className="size-7" />
            </span>
            <h1 className="mt-4 text-xl font-semibold">C&apos;est noté&nbsp;!</h1>
            <p className="mt-2 text-sm text-neutral-600">
              Vos points sont associés à <strong className="break-all text-neutral-900">{email.trim()}</strong>.
              Retrouvez-les dans l&apos;application en vous connectant avec cette adresse.
            </p>
            <StoreButtons platform={platform} stores={stores} className="mt-5" />
          </div>
        )}
      </div>
    </>
  );
}

function OptionButton({ icon, title, text, onClick, primary = false }: {
  icon: React.ReactNode;
  title: string;
  text: string;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3.5 rounded-2xl p-4 text-left transition-colors",
        primary ? "bg-neutral-900 text-white active:bg-neutral-800" : "bg-neutral-100 active:bg-neutral-200",
      )}
    >
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-xl",
          primary ? "bg-amber-400 text-neutral-900" : "bg-white text-neutral-700 ring-1 ring-neutral-200",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold">{title}</span>
        <span className={cn("block text-sm", primary ? "text-white/70" : "text-neutral-500")}>{text}</span>
      </span>
      <ChevronRight className={cn("size-5 shrink-0", primary ? "text-white/60" : "text-neutral-400")} />
    </button>
  );
}

/** Le store de la plateforme, les deux si elle est inconnue ; rien pour un store non configuré */
function storeLinks(platform: Platform, stores: Stores) {
  return [
    ...(platform !== "android" && stores.ios ? [{ href: stores.ios, label: "App Store" }] : []),
    ...(platform !== "ios" && stores.android ? [{ href: stores.android, label: "Google Play" }] : []),
  ];
}

function hasStore(platform: Platform, stores: Stores) {
  return storeLinks(platform, stores).length > 0;
}

function StoreButtons({ platform, stores, className }: { platform: Platform; stores: Stores; className?: string }) {
  const links = storeLinks(platform, stores);
  if (links.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap justify-center gap-2", className)}>
      {links.map(({ href, label }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-neutral-900 px-4 text-sm font-medium text-white active:bg-neutral-800"
        >
          <Download className="size-4" />
          {label}
        </a>
      ))}
    </div>
  );
}

function claimErrorMessage(err: unknown): string {
  if (!isAxiosError(err) || !err.response) return "Connexion impossible. Vérifiez votre réseau et réessayez.";
  const { status, data } = err.response;
  const message = (data as { message?: unknown } | undefined)?.message;
  if (status === 409) return "Les points de cette commande ont déjà été récupérés.";
  // Validation du DTO : liste de messages ; token refusé : message texte
  if (status === 400 && Array.isArray(message)) return "Cette adresse e-mail n'est pas valide.";
  if (status === 400) return "Ce QR code a expiré. Demandez au restaurant de l'afficher à nouveau.";
  return "Une erreur est survenue. Réessayez dans un instant.";
}

/** Heure de Paris : même rendu côté serveur et côté client */
function formatTime(time: number) {
  return new Date(time).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
}
