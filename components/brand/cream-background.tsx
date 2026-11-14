import { Asterisk, Pebble, Squiggle } from "./doodles";

/** Fond crème de la charte, formes sable dans les coins comme sur la présentation de l'app */
export function CreamBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-brand-cream text-brand-sand">
      <Asterisk className="absolute -right-[10vmin] -top-[12vmin] size-[40vmin] motion-safe:animate-[spin_180s_linear_infinite]" />
      <Asterisk className="absolute -bottom-[15vmin] -left-[11vmin] size-[36vmin] motion-safe:animate-[spin_220s_linear_infinite_reverse]" />
      <Squiggle className="absolute -top-[6vmin] left-[4vmin] h-[44vmin] w-auto" />
      <Pebble className="absolute right-[6vmin] top-[44%] size-[5vmin]" />
      <Pebble variant={1} className="absolute right-[2.5vmin] top-[53%] size-[3vmin]" />
      <Pebble variant={2} className="absolute bottom-[9vmin] right-[16vmin] size-[4vmin]" />
    </div>
  );
}
