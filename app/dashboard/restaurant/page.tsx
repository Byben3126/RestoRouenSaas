"use client";

import dynamic from "next/dynamic";
import { useState, useRef, useCallback, useEffect } from "react";
import {
  Upload, X, Loader2, FileText, ImagePlus, MapPin, Plus, ChevronDown, ChevronUp, Trash2, BadgeCheck, Search, ArrowUpRight, PlugZap,
  TabletSmartphone, QrCode, Copy, Check, TriangleAlert, RotateCw,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { isAxiosError } from "axios";

import { cn } from "@/lib/utils";
import { copyText } from "@/lib/clipboard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { LatLng } from "@/components/map/center-pin-map";
import { GooglePlaceSearch, type GooglePlace } from "@/components/map/google-place-search";
import { useMyRestaurant, useUpdateMyRestaurant } from "@/features/restaurant/hooks";
import {
  useOutlets, useCreateOutlet, useUpdateOutlet, useDeleteOutlet, useGenerateTabletToken,
} from "@/features/restaurant/outlet-hooks";
import type { Outlet as OutletType } from "@/features/restaurant/outlet-api";
import { uploadMedia } from "@/features/media/api";
import type { components } from "@/types/api.generated";

type MediaDto = components["schemas"]["MediaDto"];

const CenterPinMap = dynamic(() => import("@/components/map/center-pin-map"), { ssr: false });
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

// ─── Constants ───────────────────────────────────────────────────────────────

const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_SIZE_MB     = 5;
const MAX_IMAGES      = 8;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function Section({ title, description, children }: {
  title: string; description?: string; children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div>
        <p className="text-sm font-medium">{title}</p>
        {description && (
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{description}</p>
        )}
      </div>
      <div className="md:col-span-2 space-y-4">{children}</div>
    </div>
  );
}

function FieldLabel({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <Icon className="h-3 w-3" />
      {children}
    </Label>
  );
}

// ─── Gallery ─────────────────────────────────────────────────────────────────

type GalleryItem =
  | { type: 'existing'; key: string; url: string; media: MediaDto }
  | { type: 'new';      key: string; url: string; file: File };

function makeExistingItem(m: MediaDto): GalleryItem {
  return { type: 'existing', key: m.id, url: m.url, media: m };
}

function GalleryUpload({ items, onChange }: {
  items: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
}) {
  const [dropZoneDragging, setDropZoneDragging] = useState(false);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const dragIndex = useRef<number | null>(null);
  const inputRef  = useRef<HTMLInputElement>(null);

  function processFiles(files: File[]) {
    const remaining = MAX_IMAGES - items.length;
    if (remaining <= 0) { toast.error(`Maximum ${MAX_IMAGES} images.`); return; }
    const valid = files.slice(0, remaining).filter((f) => {
      if (!ACCEPTED_TYPES.includes(f.type)) { toast.error(`${f.name} : format non supporté.`); return false; }
      if (f.size > MAX_SIZE_MB * 1024 * 1024) { toast.error(`${f.name} : fichier trop lourd (max ${MAX_SIZE_MB} Mo).`); return false; }
      return true;
    });
    const newItems: GalleryItem[] = valid.map((f) => ({
      type: 'new', key: `${Date.now()}-${Math.random()}`, url: URL.createObjectURL(f), file: f,
    }));
    onChange([...items, ...newItems]);
  }

  function remove(key: string) {
    onChange(items.filter((i) => i.key !== key));
  }

  // ── drag to reorder ──
  function handleDragStart(index: number) {
    dragIndex.current = index;
  }

  function handleDragOver(e: React.DragEvent, index: number) {
    e.preventDefault();
    setDropTarget(index);
  }

  function handleDrop(e: React.DragEvent, index: number) {
    e.preventDefault();
    setDropTarget(null);
    if (dragIndex.current === null || dragIndex.current === index) return;
    const next = [...items];
    const [moved] = next.splice(dragIndex.current, 1);
    next.splice(index, 0, moved);
    dragIndex.current = null;
    onChange(next);
  }

  function handleDragEnd() {
    dragIndex.current = null;
    setDropTarget(null);
  }

  // ── drop zone (files from OS) ──
  const onFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setDropZoneDragging(false);
    if (e.dataTransfer.files.length) processFiles(Array.from(e.dataTransfer.files));
  }, [items]);

  return (
    <div className="space-y-3">
      {items.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {items.map((item, index) => (
            <div
              key={item.key}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              className={cn(
                "relative group aspect-square rounded-lg overflow-hidden border bg-muted/20 cursor-grab active:cursor-grabbing transition-all",
                dropTarget === index && dragIndex.current !== index && "ring-2 ring-primary scale-95",
                item.type === 'new' && "ring-2 ring-primary/40",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.url} alt="" className="h-full w-full object-cover pointer-events-none" />
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); remove(item.key); }}
                className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}

          {items.length < MAX_IMAGES && (
            <button type="button" onClick={() => inputRef.current?.click()}
              className="aspect-square rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/10 flex items-center justify-center hover:border-muted-foreground/40 hover:bg-muted/20 transition-all">
              <ImagePlus className="h-5 w-5 text-muted-foreground/40" />
            </button>
          )}
        </div>
      )}

      {items.length === 0 && (
        <div
          onClick={() => inputRef.current?.click()}
          onDrop={onFileDrop}
          onDragOver={(e) => { e.preventDefault(); setDropZoneDragging(true); }}
          onDragLeave={() => setDropZoneDragging(false)}
          className={cn(
            "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed h-36 cursor-pointer transition-all",
            dropZoneDragging ? "border-foreground/50 bg-muted/40" : "border-muted-foreground/25 bg-muted/10 hover:border-muted-foreground/40 hover:bg-muted/20",
          )}
        >
          <Upload className="h-5 w-5 text-muted-foreground/40" />
          <p className="text-xs text-muted-foreground text-center leading-relaxed">
            {dropZoneDragging ? "Déposez les images ici" : "Glissez vos photos ou cliquez pour parcourir"}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">PNG, JPG, WebP · Max {MAX_SIZE_MB} Mo · {items.length}/{MAX_IMAGES} photos</p>
        {items.length > 0 && items.length < MAX_IMAGES && (
          <Button type="button" variant="outline" size="sm" className="h-7 gap-1.5 text-xs" onClick={() => inputRef.current?.click()}>
            <Upload className="h-3 w-3" />Ajouter des photos
          </Button>
        )}
      </div>

      <input ref={inputRef} type="file" accept={ACCEPTED_TYPES.join(",")} multiple className="hidden"
        onChange={(e) => { if (e.target.files) processFiles(Array.from(e.target.files)); e.target.value = ""; }} />
    </div>
  );
}

// ─── Outlets ─────────────────────────────────────────────────────────────────

const DEFAULT_POSITION: LatLng = { lat: 49.4432, lng: 1.0993 };
const DEFAULT_OUTLET_NAME = "Nouveau point de vente";

/** Lien Google Maps officiel vers une fiche (le texte sert de repli si le place_id n'est plus valide). */
function googleMapsUrl(placeId: string, query: string) {
  return `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query, query_place_id: placeId })}`;
}

/** Vignette de carte dessinée à la main : rappelle Google Maps sans tuile ni logo Google. */
function MiniMap({ linked }: { linked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-[46px] shrink-0 overflow-hidden rounded-lg ring-1 ring-border transition-all duration-300",
        !linked && "opacity-[0.55] grayscale",
      )}
    >
      <svg viewBox="0 0 46 46" className="block size-full">
        <rect width="46" height="46" className="fill-[oklch(0.95_0.012_120)] dark:fill-[oklch(0.3_0.01_120)]" />
        <rect x="27" y="-2" width="22" height="17" rx="3" className="fill-[oklch(0.88_0.07_145)] dark:fill-[oklch(0.36_0.06_145)]" />
        <path
          d="M-2 34 C 10 30, 18 40, 30 36 S 44 30, 48 33 L 48 48 L -2 48 Z"
          className="fill-[oklch(0.84_0.07_235)] dark:fill-[oklch(0.35_0.06_235)]"
        />
        <g fill="none" className="stroke-white dark:stroke-[oklch(0.42_0.005_120)]">
          <path d="M-2 18 L 48 24" strokeWidth="4" />
          <path d="M17 -2 L 21 48" strokeWidth="3" />
          <path d="M30 18 L 40 48" strokeWidth="2" />
        </g>
        {linked && (
          <g className="animate-in fade-in-0 slide-in-from-top-1 duration-500">
            <path
              d="M23 31c-.3 0-6.5-5.6-6.5-10.5a6.5 6.5 0 0 1 13 0C29.5 25.4 23.3 31 23 31Z"
              stroke="white"
              strokeWidth="1.2"
              className="fill-[oklch(0.62_0.21_25)] dark:fill-[oklch(0.7_0.19_25)]"
            />
            <circle cx="23" cy="20.5" r="2.3" fill="white" />
          </g>
        )}
      </svg>
    </span>
  );
}

function GoogleMapCard({ linked, children }: { linked: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[10px] border bg-card py-2 pl-2 pr-2.5 animate-in fade-in-0 duration-300">
      <MiniMap linked={linked} />
      {children}
    </div>
  );
}

/** Le lien a changé mais n'est pas encore enregistré. */
function UnsavedPill() {
  return (
    <span className="rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400">
      À enregistrer
    </span>
  );
}

/** Indique seulement que le point de vente est relié à une fiche Google (aucun appel à Google). */
function GoogleLinked({ placeId, query, unsaved, onChange, onUnlink }: {
  placeId: string;
  /** Repli du lien si le place_id n'est plus valide */
  query: string;
  unsaved: boolean;
  onChange: () => void;
  onUnlink: () => void;
}) {
  return (
    <GoogleMapCard linked>
      <div className="grid min-w-0 flex-1 gap-px">
        <p className="flex items-center gap-1.5 text-[13px] font-medium">
          Relié à Google Maps
          <BadgeCheck className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {unsaved && <UnsavedPill />}
        </p>
        <a
          href={googleMapsUrl(placeId, query)}
          target="_blank"
          rel="noreferrer"
          className="group inline-flex w-fit items-center gap-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          Voir la fiche
          <ArrowUpRight className="size-3 transition-transform group-hover:-translate-y-px group-hover:translate-x-px" />
        </a>
      </div>
      <div className="flex items-center gap-1.5">
        <Button type="button" variant="outline" size="xs" onClick={onChange}>
          Changer
        </Button>
        <Button
          type="button"
          variant="outline"
          size="xs"
          title="Retirer le lien avec Google"
          onClick={onUnlink}
          className="hover:border-transparent hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/15"
        >
          Délier
        </Button>
      </div>
    </GoogleMapCard>
  );
}

function GoogleNotLinked({ unsaved, onSearch }: { unsaved: boolean; onSearch: () => void }) {
  return (
    <GoogleMapCard linked={false}>
      <div className="grid min-w-0 flex-1 gap-px">
        <p className="flex items-center gap-1.5 text-[13px] font-medium">
          Pas sur Google Maps
          {unsaved && <UnsavedPill />}
        </p>
        <p className="text-xs text-muted-foreground">L&apos;épingle est placée à la main.</p>
      </div>
      <Button type="button" variant="outline" size="xs" onClick={onSearch}>
        <Search />
        Lier une fiche
      </Button>
    </GoogleMapCard>
  );
}

/**
 * Token de la tablette face au client, près de la caisse. Le QR code ouvre l'écran de la tablette
 * (/tablet?token=…), qui garde le token. L'API n'en garde que le hash : il n'est affiché qu'une fois.
 */
function TabletTokenCard({ outlet }: { outlet: OutletType }) {
  const { mutate: generate, isPending } = useGenerateTabletToken();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [link, setLink]             = useState<string>();
  const [error, setError]           = useState<string>();
  const [copied, setCopied]         = useState(false);
  const outletName = outlet.name || "ce point de vente";

  // Le dialog s'ouvre tout de suite : chargement puis erreur éventuelle s'affichent à la place du QR code
  function handleGenerate() {
    setLink(undefined);
    setError(undefined);
    setCopied(false);
    setDialogOpen(true);
    generate(outlet.id, {
      onSuccess: ({ token }) => setLink(`${window.location.origin}/tablet?token=${encodeURIComponent(token)}`),
      onError: (err) => setError(describeApiError(err)),
    });
  }

  async function handleCopy(event: React.MouseEvent<HTMLButtonElement>) {
    if (!link) return;
    try {
      await copyText(link, event.currentTarget.closest<HTMLElement>("[role=dialog]") ?? undefined);
      setCopied(true);
      toast.success("Lien copié.");
    } catch {
      toast.error("Copie impossible.");
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 rounded-[10px] border bg-card py-2 pl-2 pr-2.5">
        <span
          aria-hidden
          className={cn(
            "flex size-[46px] shrink-0 items-center justify-center rounded-lg ring-1 transition-colors",
            outlet.hasTabletToken
              ? "bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-400"
              : "bg-muted/50 text-muted-foreground ring-border",
          )}
        >
          <TabletSmartphone className="size-5" />
        </span>
        <div className="grid min-w-0 flex-1 gap-px">
          <p className="text-[13px] font-medium">
            {outlet.hasTabletToken ? "Tablette configurée" : "Aucune tablette configurée"}
          </p>
          <p className="text-xs text-muted-foreground">
            {outlet.hasTabletToken
              ? "Générez un nouveau QR code pour connecter une autre tablette."
              : "Générez un QR code à scanner avec la tablette posée près de la caisse."}
          </p>
        </div>
        <Button type="button" variant="outline" size="xs" onClick={handleGenerate}>
          <QrCode />
          {outlet.hasTabletToken ? "Nouveau QR code" : "Générer un QR code"}
        </Button>
      </div>

      {/* Fermeture bloquée pendant la génération : le token remplacerait l'ancien sans être affiché */}
      <Dialog open={dialogOpen} onOpenChange={(o) => { if (!isPending) setDialogOpen(o); }}>
        <DialogContent
          className="sm:max-w-md"
          // Le token ne sera plus affiché : un clic à côté ne doit pas le faire disparaître
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>QR code de la tablette</DialogTitle>
            <DialogDescription>
              Scannez ce QR code avec l&apos;appareil photo de la tablette de « {outletName} » : il ouvre
              son écran, déjà connecté. Il ne sera plus affiché après la fermeture de cette fenêtre.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center">
            {/* Fond blanc même en mode sombre : un QR code inversé est mal lu par les scanners */}
            <div className="rounded-xl border bg-white p-4">
              {link ? (
                <QRCodeSVG
                  value={link}
                  size={224}
                  level="M"
                  title="QR code de connexion de la tablette"
                  className="animate-in fade-in-0 duration-300"
                />
              ) : error ? (
                <div
                  role="alert"
                  className="flex size-[224px] flex-col items-center justify-center gap-2 px-2 text-center text-sm text-neutral-600"
                >
                  <TriangleAlert className="size-6 text-red-500" />
                  <p className="font-medium text-neutral-900">Le QR code n&apos;a pas pu être généré.</p>
                  <p className="text-xs break-words text-neutral-500">{error}</p>
                </div>
              ) : (
                <div
                  role="status"
                  className="flex size-[224px] flex-col items-center justify-center gap-2 text-sm text-neutral-500"
                >
                  <Loader2 className="size-6 animate-spin" />
                  Génération du QR code…
                </div>
              )}
            </div>
          </div>
          <DialogFooter className="sm:justify-between">
            {error ? (
              <Button type="button" variant="outline" onClick={handleGenerate}>
                <RotateCw />
                Réessayer
              </Button>
            ) : (
              // Repli si la tablette ne peut pas scanner
              <Button type="button" variant="outline" onClick={handleCopy} disabled={!link}>
                {copied ? <Check className="text-emerald-600 dark:text-emerald-400" /> : <Copy />}
                Copier le lien
              </Button>
            )}
            <DialogClose asChild>
              <Button type="button" disabled={isPending}>{error ? "Fermer" : "Terminé"}</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Code HTTP et message renvoyés par l'API, pour comprendre un échec sans ouvrir la console */
function describeApiError(err: unknown): string {
  if (!isAxiosError(err)) return "Une erreur est survenue.";
  if (!err.response) return "L'API ne répond pas.";
  const message = (err.response.data as { message?: unknown } | undefined)?.message;
  return `Erreur ${err.response.status}${typeof message === "string" ? ` : ${message}` : ""}`;
}

const LAST_OUTLET_MESSAGE = "Votre restaurant doit garder au moins un point de vente.";

function OutletCard({
  outlet,
  defaultOpen = false,
  canDelete,
}: {
  outlet: OutletType;
  defaultOpen?: boolean;
  /** Faux pour le dernier point de vente : l'API refuse aussi sa suppression (409). */
  canDelete: boolean;
}) {
  const { mutate: update, isPending: isSaving } = useUpdateOutlet();
  const { mutate: remove, isPending: isDeleting } = useDeleteOutlet();

  const [open, setOpen]   = useState(defaultOpen);
  const [name, setName]   = useState(outlet.name);
  const [pos, setPos]     = useState<LatLng>({
    lat: outlet.latitude  ?? DEFAULT_POSITION.lat,
    lng: outlet.longitude ?? DEFAULT_POSITION.lng,
  });
  const [focus, setFocus] = useState<LatLng>();
  // Fiche Google : undefined = inchangée, null = établissement absent de Google
  const [google, setGoogle]       = useState<GooglePlace | null>();
  const [searching, setSearching] = useState(false);

  const placeId = google === undefined ? (outlet.placeId ?? null) : (google?.placeId ?? null);

  const isDirty = name !== outlet.name || pos.lat !== (outlet.latitude ?? DEFAULT_POSITION.lat) || pos.lng !== (outlet.longitude ?? DEFAULT_POSITION.lng)
    || placeId !== (outlet.placeId ?? null);

  function handleGoogleSelect(place: GooglePlace) {
    setGoogle(place);
    setSearching(false);
    if (place.location) {
      setPos(place.location);
      setFocus(place.location);
    }
    if (place.name && (!name.trim() || name === DEFAULT_OUTLET_NAME)) setName(place.name);
  }

  function handleSave() {
    update(
      {
        id: outlet.id,
        name,
        latitude: pos.lat,
        longitude: pos.lng,
        // Toujours renvoyer le lien connu : sans placeId, l'API le recherche à nouveau d'après le nom
        ...(google !== undefined || outlet.placeId ? { placeId } : {}),
        ...(google?.formattedAddress ? { formattedAddress: google.formattedAddress } : {}),
      },
      { onSuccess: () => toast.success("Point de vente mis à jour."), onError: () => toast.error("Une erreur est survenue.") },
    );
  }

  return (
    <div className="rounded-lg border bg-card">
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="min-w-0 text-sm font-medium truncate">{outlet.name || "Sans nom"}</p>
            {outlet.placeId && (
              <span
                title="Relié à Google Maps"
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
              >
                <BadgeCheck className="size-3.5" />
                Google
              </span>
            )}
            {outlet.isHubriseConnected && (
              <span
                title="Connecté à la caisse via HubRise"
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-400"
              >
                <PlugZap className="size-3.5" />
                Caisse
              </span>
            )}
          </div>
          {outlet.formattedAddress && (
            <p className="text-xs text-muted-foreground truncate">{outlet.formattedAddress}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() =>
            remove(outlet.id, {
              onSuccess: () => toast.success("Point de vente supprimé."),
              onError: (err) =>
                toast.error(isAxiosError(err) && err.response?.status === 409 ? LAST_OUTLET_MESSAGE : "Une erreur est survenue."),
            })
          }
          disabled={isDeleting || !canDelete}
          title={canDelete ? "Supprimer ce point de vente" : LAST_OUTLET_MESSAGE}
          aria-label={canDelete ? "Supprimer ce point de vente" : LAST_OUTLET_MESSAGE}
          className="text-muted-foreground hover:text-red-500 transition-colors p-1 disabled:opacity-40 disabled:hover:text-muted-foreground disabled:cursor-not-allowed"
        >
          {isDeleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-muted-foreground hover:text-foreground transition-colors p-1"
        >
          {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {open && (
        <div className="border-t px-4 pb-4 pt-3 space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Fiche Google</Label>
            {/* La recherche ne s'ouvre qu'à la demande (« Lier une fiche » ou « Changer ») */}
            {searching ? (
              <div className="space-y-2 rounded-xl border bg-muted/30 p-3 animate-in fade-in-0 duration-300">
                <GooglePlaceSearch
                  near={pos}
                  autoFocus
                  onSelect={handleGoogleSelect}
                  onNotListed={() => { setGoogle(null); setSearching(false); }}
                />
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-muted-foreground">
                    Retrouvez votre établissement pour le lier à sa fiche Google.
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearching(false)}
                    className="shrink-0 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ) : placeId ? (
              <GoogleLinked
                placeId={placeId}
                query={outlet.formattedAddress || name}
                unsaved={placeId !== (outlet.placeId ?? null)}
                onChange={() => setSearching(true)}
                onUnlink={() => setGoogle(null)}
              />
            ) : (
              <GoogleNotLinked unsaved={outlet.placeId != null} onSearch={() => setSearching(true)} />
            )}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Nom du point de vente</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex : Centre-ville, Saint-Sever…"
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Position</Label>
            <div className="rounded-lg overflow-hidden border h-52">
              <CenterPinMap initialPosition={pos} focusPosition={focus} onPositionChange={setPos} />
            </div>
          </div>
          <div className="flex justify-end">
            <Button size="sm" disabled={!isDirty || isSaving || !name.trim()} onClick={handleSave} className="gap-1.5">
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Enregistrer
            </Button>
          </div>
          {/* Action immédiate, hors du bouton Enregistrer */}
          <div className="space-y-1.5 border-t pt-3">
            <Label className="text-xs text-muted-foreground">Tablette</Label>
            <TabletTokenCard outlet={outlet} />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function RestaurantPage() {
  const { data: restaurant, isLoading } = useMyRestaurant();
  const { mutateAsync: updateRestaurant, isPending: isSaving } = useUpdateMyRestaurant();
  const { data: outlets = [], isLoading: outletsLoading } = useOutlets();
  const { mutate: createOutlet, isPending: isCreating } = useCreateOutlet();
  const [createdOutletId, setCreatedOutletId] = useState<string>();

  const [name, setName]                 = useState('');
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [initialized, setInitialized]   = useState(false);

  useEffect(() => {
    if (restaurant && !initialized) {
      setName(restaurant.name);
      setGalleryItems((restaurant.medias ?? []).map(makeExistingItem));
      setInitialized(true);
    }
  }, [restaurant, initialized]);

  const hasNewFiles   = galleryItems.some((i) => i.type === 'new');
  const mediasChanged = hasNewFiles || galleryItems.length !== (restaurant?.medias?.length ?? 0) ||
    galleryItems.some((item, idx) => item.type === 'existing' && item.media.id !== restaurant?.medias?.[idx]?.id);

  const isDirty = initialized && (
    name !== (restaurant?.name ?? '') ||
    mediasChanged
  );

  async function handleSave() {
    try {
      let mediaIds: string[] | undefined;

      if (mediasChanged) {
        const resolved = await Promise.all(
          galleryItems.map((item) =>
            item.type === 'existing'
              ? Promise.resolve(item.media.id)
              : uploadMedia(item.file).then((r) => r.mediaId),
          ),
        );
        mediaIds = resolved;
        setGalleryItems((prev) => prev.filter((item) => item.type === 'existing'));
      }

      const updated = await updateRestaurant({ name, mediaIds });
      if (updated?.medias) setGalleryItems(updated.medias.map(makeExistingItem));
      toast.success("Modifications enregistrées.");
    } catch {
      toast.error("Une erreur est survenue.");
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between pb-2">
        <div>
          <h1 className="text-xl font-semibold">Mon restaurant</h1>
          <p className="text-sm text-muted-foreground">
            Gérez les informations et la présentation de votre établissement.
          </p>
        </div>
        <Button
          onClick={handleSave}
          disabled={!isDirty || isSaving || !name.trim()}
          size="sm"
          className="gap-2"
        >
          {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Enregistrer
        </Button>
      </div>

      <div className="space-y-6">

        {/* ── Identité ── */}
        <Section title="Identité" description="Nom affiché aux clients sur l'application.">
          <div className="space-y-1.5 max-w-sm">
            <FieldLabel icon={FileText}>Nom du restaurant</FieldLabel>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Le nom de votre restaurant"
              className="h-9"
            />
          </div>
        </Section>

        <Separator />

        {/* ── Galerie ── */}
        <Section
          title="Galerie"
          description={`Photos de votre établissement visibles par les clients. Maximum ${MAX_IMAGES} images.`}
        >
          <GalleryUpload items={galleryItems} onChange={setGalleryItems} />
        </Section>

        <Separator />

        {/* ── Points de vente ── */}
        <Section
          title="Points de vente"
          description="Chaque point de vente apparaît comme un épingle distinct sur la carte de l'application mobile."
        >
          <div className="space-y-3">
            {outletsLoading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <div key={i} className="h-14 rounded-lg bg-muted animate-pulse" />)}
              </div>
            ) : (
              outlets.map((outlet) => (
                <OutletCard
                  key={outlet.id}
                  outlet={outlet}
                  defaultOpen={outlet.id === createdOutletId}
                  canDelete={outlets.length > 1}
                />
              ))
            )}

            <button
              type="button"
              disabled={isCreating}
              onClick={() =>
                createOutlet(
                  { name: DEFAULT_OUTLET_NAME, latitude: DEFAULT_POSITION.lat, longitude: DEFAULT_POSITION.lng },
                  { onSuccess: (created) => setCreatedOutletId(created.id), onError: () => toast.error("Une erreur est survenue.") },
                )
              }
              className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/25 py-3 text-xs text-muted-foreground hover:border-muted-foreground/40 hover:text-foreground transition-all disabled:opacity-40"
            >
              {isCreating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Ajouter un point de vente
            </button>
          </div>
        </Section>

        <div className="pb-8" />

      </div>
    </div>
  );
}
