import Image, { type StaticImageData } from "next/image";

import underline from "./assets/poster/underline.svg";
import { PosterComet, PosterDigit, POSTER_DIGIT_SIZES, PosterSpiral } from "./poster-shapes";

/*
 * Mise en page commune des écrans repris des affiches tablette (1744 × 1090).
 * Les cotes sont celles de l'affiche, en pixels multipliés par --u : en paysage l'affiche entière
 * tient à l'écran, en portrait le texte passe au-dessus du visuel.
 */

/** Cote de l'affiche → longueur CSS */
export const u = (n: number) => `calc(var(--u) * ${n})`;

/** Délai d'animation d'entrée */
export const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

/** Écran plein : fond de l'affiche, texte à gauche (ou en haut en portrait) et visuel à droite */
export function PosterStage({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={`relative flex flex-1 items-center justify-center overflow-hidden [--u:min(100vw/1744,100dvh/1090)] portrait:flex-col portrait:gap-[calc(var(--u)*70)] portrait:[--u:min(100vw/1000,100dvh/1850)] ${className}`}
    >
      <PosterBackground />
      {children}
    </div>
  );
}

/** Colonne de texte : largeur de l'affiche en paysage, élargie en portrait pour le titre */
export function PosterColumn({ width, children }: { width: number; children: React.ReactNode }) {
  return (
    <div className="relative shrink-0 portrait:w-[calc(var(--u)*840)]" style={{ width: u(width) }}>
      {children}
    </div>
  );
}

export function PosterTitle({ children }: { children: React.ReactNode }) {
  return (
    <h1
      className="whitespace-nowrap font-medium tracking-[-0.01em] text-brand-ink animate-in fade-in-0 slide-in-from-bottom-3 duration-700"
      style={{ fontSize: u(92), lineHeight: u(100) }}
    >
      {children}
    </h1>
  );
}

/** Mot du titre souligné du trait bordeaux de l'affiche */
export function PosterUnderlined({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative inline-block">
      {children}
      <Image
        src={underline}
        alt=""
        unoptimized
        className="absolute left-[4%] h-auto w-[86%] max-w-none"
        style={{ top: u(84) }}
      />
    </span>
  );
}

// ─── Étapes ──────────────────────────────────────────────────────────────────

/** Étape : chiffre bordeaux et icône qui le chevauche, dans une case de 125 × 100 (bas aligné) */
export type PosterStep = {
  label: React.ReactNode;
  icon: StaticImageData | React.ComponentType<React.SVGProps<SVGSVGElement>>;
  iconBox: [left: number, width: number, height: number];
  digitBox: [left: number, bottom: number];
};

// Chiffres SVG à l'échelle de l'affiche : le « 1 » (63 de haut) y mesure 90
const DIGIT_SCALE = 90 / 63;

export function PosterSteps({ steps, marginTop, indent, fontSize }: {
  steps: PosterStep[];
  marginTop: number;
  /** Retrait de la case du chiffre */
  indent: number;
  fontSize: number;
}) {
  return (
    <ol className="flex flex-col" style={{ marginTop: u(marginTop), gap: u(38) }}>
      {steps.map(({ label, icon: Icon, iconBox: [iconLeft, iconW, iconH], digitBox: [digitLeft, digitBottom] }, i) => {
        const iconStyle = { left: u(iconLeft), width: u(iconW), height: u(iconH) };
        return (
          <li
            key={i}
            className="flex items-center animate-in fade-in-0 slide-in-from-bottom-4 fill-mode-both duration-700"
            style={delay(200 + i * 150)}
          >
            <span aria-hidden className="relative shrink-0" style={{ width: u(125), height: u(100), marginLeft: u(indent) }}>
              <PosterDigit
                index={i}
                className="absolute text-brand-wine"
                style={{
                  left: u(digitLeft),
                  bottom: u(digitBottom),
                  width: u(POSTER_DIGIT_SIZES[i][0] * DIGIT_SCALE),
                  height: u(POSTER_DIGIT_SIZES[i][1] * DIGIT_SCALE),
                }}
              />
              {"src" in Icon ? (
                <Image src={Icon} alt="" unoptimized className="absolute bottom-0 max-w-none" style={iconStyle} />
              ) : (
                <Icon className="absolute bottom-0" style={iconStyle} />
              )}
            </span>
            <span className="text-brand-ink" style={{ marginLeft: u(46), fontSize: u(fontSize), lineHeight: u(fontSize * 1.18) }}>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// ─── Fond ────────────────────────────────────────────────────────────────────

/** Formes sable de l'affiche, accrochées aux bords de l'écran */
function PosterBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-brand-cream text-brand-sand">
      {/* Spirale coupée par le haut, au-dessus du visuel */}
      <PosterSpiral viewBox="0 0 252 83" className="absolute top-0" style={{ left: `calc(50% - ${u(167)})`, width: u(325) }} />
      {/* Trait et galets du coin haut droit, recadrés comme sur l'affiche */}
      <PosterComet viewBox="0 0 240 314" className="absolute right-0 top-0" style={{ width: u(310) }} />
      {/* Coins du bas : formes entières, en partie hors de l'écran */}
      <PosterSpiral className="absolute rotate-[100deg]" style={{ left: u(-210), bottom: u(-170), width: u(326) }} />
      <PosterComet className="absolute rotate-[200deg]" style={{ left: `calc(50% - ${u(330)})`, bottom: u(-250), width: u(690) }} />
    </div>
  );
}
