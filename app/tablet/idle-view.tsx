import Image, { type StaticImageData } from "next/image";

import appIcon from "./assets/app-icon.png";
import appScreenshot from "./assets/app-screenshot.webp";
import bagIcon from "./assets/poster/bag-icon.svg";
import iphoneMockup from "./assets/poster/iphone-mockup.png";
import phoneIcon from "./assets/poster/phone-icon.svg";
import promotionCard from "./assets/poster/promotion-card.png";
import rewardCard from "./assets/poster/reward-card.png";
import rewardIcon from "./assets/poster/reward-icon.svg";
import { delay, PosterColumn, PosterStage, type PosterStep, PosterSteps, PosterTitle, PosterUnderlined, u } from "./poster-layout";
import { PosterHeart, PosterQuote, PosterSplash } from "./poster-shapes";

/** Écran d'accueil de la tablette, repris de l'affiche « Profite de multiple récompenses » */

const STEPS: PosterStep[] = [
  { label: "Passer commande.",    icon: bagIcon,    iconBox: [50, 66, 66], digitBox: [13, 0] },
  { label: "Récupère tes points", icon: phoneIcon,  iconBox: [45, 77, 98], digitBox: [5, 7] },
  { label: <>Profiter de cadeaux<br />et promotions.</>, icon: rewardIcon, iconBox: [27, 95, 81], digitBox: [3, 0] },
];

export function IdleView() {
  return (
    <PosterStage className="landscape:pl-[calc(var(--u)*80)]">
      <Pitch />
      <AppShowcase />
    </PosterStage>
  );
}

// ─── Texte ───────────────────────────────────────────────────────────────────

function Pitch() {
  return (
    <PosterColumn width={775}>
      <PosterTitle>
        Profite de <PosterUnderlined>multiple</PosterUnderlined>
        <br />
        récompenses
      </PosterTitle>

      <PosterSteps steps={STEPS} marginTop={80} indent={25} fontSize={44} />

      <blockquote
        className="relative font-sans text-brand-ink animate-in fade-in-0 fill-mode-both duration-700"
        style={{ marginTop: u(95), paddingLeft: u(44), fontSize: u(33), lineHeight: u(38), ...delay(750) }}
      >
        <PosterQuote className="absolute left-0 text-brand-sand" style={{ top: u(2), width: u(32) }} />
        L&apos;application qui vous récompense
        <br />
        de faire partie de nos clients
        <PosterHeart
          className="inline-block align-baseline text-brand-wine"
          style={{ width: u(25), marginLeft: u(8), marginBottom: u(-2) }}
        />
        <PosterQuote
          className="inline-block rotate-180 align-baseline text-brand-sand"
          style={{ width: u(30), marginLeft: u(22), marginBottom: u(-6) }}
        />
      </blockquote>
    </PosterColumn>
  );
}

// ─── Téléphone ───────────────────────────────────────────────────────────────

// Mockup de 388 × 800 px affiché sur 330 de large ; son écran transparent va de (17, 15) à (372, 786),
// coins de 55 px de rayon
const MOCKUP_SCALE = 330 / 388;
const MOCKUP_W = 388 * MOCKUP_SCALE;
const MOCKUP_H = 800 * MOCKUP_SCALE;
const MOCKUP_SCREEN = {
  left:   17 * MOCKUP_SCALE,
  top:    15 * MOCKUP_SCALE,
  width:  355 * MOCKUP_SCALE,
  height: 771 * MOCKUP_SCALE,
  radius: 55 * MOCKUP_SCALE,
};

/** Téléphone posé sur la fleur, entouré de cartes de l'app (cadre de 810 × 700) */
function AppShowcase() {
  return (
    <div aria-hidden className="relative shrink-0" style={{ width: u(810), height: u(700) }}>
      <PosterSplash
        className="absolute text-brand-wine animate-in fade-in-0 zoom-in-90 duration-700"
        style={{ left: 0, top: u(36), width: u(700) }}
      />

      <PosterCard src={rewardCard} left={50} top={288} width={182} delayMs={900} from="slide-in-from-right-6" />

      {/* Mockup centré en (385, 350) ; la capture remplit son écran transparent, sous le cadre */}
      <div
        className="absolute -rotate-6 drop-shadow-[0_30px_40px_rgb(30_25_22/0.35)] animate-in fade-in-0 slide-in-from-bottom-6 duration-700"
        style={{ left: u(220), top: u(10), width: u(MOCKUP_W), height: u(MOCKUP_H) }}
      >
        <div
          className="absolute overflow-hidden bg-white"
          style={{
            left: u(MOCKUP_SCREEN.left),
            top: u(MOCKUP_SCREEN.top),
            width: u(MOCKUP_SCREEN.width),
            height: u(MOCKUP_SCREEN.height),
            borderRadius: u(MOCKUP_SCREEN.radius),
          }}
        >
          <Image src={appScreenshot} alt="" sizes="25vw" className="size-full object-cover object-top" />
        </div>
        <Image src={iphoneMockup} alt="" sizes="25vw" className="absolute inset-0 size-full" />
      </div>

      <PosterCard src={promotionCard} left={518} top={145} width={292} delayMs={1050} from="slide-in-from-left-6" />

      <CurlyArrow
        className="absolute text-brand-ink animate-in fade-in-0 fill-mode-both duration-500"
        style={{ left: u(608), top: u(458), width: u(64), ...delay(1300) }}
      />
      <div
        className="absolute flex flex-col items-center animate-in fade-in-0 zoom-in-75 fill-mode-both duration-500"
        style={{ left: u(649), top: u(503), width: u(120), ...delay(1200) }}
      >
        <Image
          src={appIcon}
          alt=""
          sizes="10vw"
          className="rounded-[22%] shadow-[0_10px_24px_-12px_rgb(30_25_22/0.6)]"
          style={{ width: u(78), height: u(78) }}
        />
        <span className="font-sans font-medium tracking-[-0.02em] text-brand-ink" style={{ marginTop: u(8), fontSize: u(16) }}>
          Resto Rouen
        </span>
      </div>
    </div>
  );
}

function PosterCard({ src, left, top, width, delayMs, from }: {
  src: StaticImageData;
  left: number;
  top: number;
  width: number;
  delayMs: number;
  /** Classe tw-animate du sens d'arrivée */
  from: string;
}) {
  return (
    <Image
      src={src}
      alt=""
      sizes="25vw"
      className={`absolute h-auto max-w-none drop-shadow-[0_18px_24px_rgb(30_25_22/0.18)] animate-in fade-in-0 fill-mode-both duration-500 ${from}`}
      style={{ left: u(left), top: u(top), width: u(width), ...delay(delayMs) }}
    />
  );
}

/** Flèche à main levée, avec sa boucle, qui montre le téléphone depuis l'icône de l'app */
function CurlyArrow(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 46" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props}>
      <path d="M60 43C55 33 47 27 40 29c-6 2-5 10 1 9 8-2 4-16-8-22C24 11 15 10 6 11" />
      <path d="M14 3 6 11l9 6" />
    </svg>
  );
}
