/**
 * Formes de la charte Resto Rouen, reprises de la présentation de l'app : fleur, astérisque,
 * gribouillis, galets et trait souligné à main levée. Décoratives, colorées par currentColor.
 */

type DoodleProps = React.SVGProps<SVGSVGElement>;

/** Contour polaire échantillonné, centré sur (0, 0) */
function polarPath(radius: (angle: number) => number, steps = 240) {
  let d = "";
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const r = radius(angle);
    d += `${i ? "L" : "M"}${(r * Math.cos(angle)).toFixed(1)} ${(r * Math.sin(angle)).toFixed(1)}`;
  }
  return `${d}Z`;
}

/** Forme fermée lissée passant près des points (courbes de Bézier entre les milieux) */
function blobPath(radii: number[]) {
  const points = radii.map((r, i) => {
    const angle = (i / radii.length) * Math.PI * 2;
    return [r * Math.cos(angle), r * Math.sin(angle)];
  });
  const mid = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  let d = `M${mid(points[points.length - 1], points[0])}`;
  points.forEach((p, i) => {
    d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, points[(i + 1) % points.length])}`;
  });
  return `${d}Z`;
}

// 8 pétales arrondis aux creux marqués, légèrement irréguliers comme un découpage à la main
const FLOWER_PATH = polarPath(
  (a) => (58 + 38 * Math.abs(Math.cos(4 * a)) ** 0.6) * (1 + 0.03 * Math.sin(3 * a + 1)),
);

const PEBBLE_PATHS = [
  blobPath([100, 84, 96, 78, 98, 88]),
  blobPath([92, 100, 80, 94, 86]),
  blobPath([98, 82, 100, 90, 76, 94, 86]),
];

const ASTERISK_ARMS = [100, 86, 96, 82, 98, 90];

/** Fleur à pétales arrondis, posée derrière un visuel mis en avant */
export function Flower(props: DoodleProps) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden {...props}>
      <path d={FLOWER_PATH} fill="currentColor" />
    </svg>
  );
}

/** Astérisque épais à six branches arrondies */
export function Asterisk(props: DoodleProps) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden {...props}>
      <g fill="currentColor">
        {ASTERISK_ARMS.map((length, i) => (
          <rect key={i} x={-17} y={-length} width={34} height={length} rx={17} transform={`rotate(${i * 60 + 8})`} />
        ))}
      </g>
    </svg>
  );
}

/** Petit galet aux bords irréguliers */
export function Pebble({ variant = 0, ...props }: DoodleProps & { variant?: 0 | 1 | 2 }) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden {...props}>
      <path d={PEBBLE_PATHS[variant]} fill="currentColor" />
    </svg>
  );
}

/** Trait fin qui serpente avec une boucle */
export function Squiggle(props: DoodleProps) {
  return (
    <svg viewBox="0 0 160 320" fill="none" aria-hidden {...props}>
      <path
        d="M58 4C34 46 18 92 52 120c30 25 74 10 70-22-4-30-52-26-56 12-5 46 54 58 64 104 9 42-30 70-74 98"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Trait souligné à main levée, avec sa boucle et ses tirets */
export function HandUnderline(props: DoodleProps) {
  return (
    <svg viewBox="0 0 240 34" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden {...props}>
      <path d="M4 10C52 6 108 6 150 9c24 2 30 15 16 17-14 2-17-11 0-15 22-5 44-3 66 0" strokeWidth={4} />
      <path d="M12 22h24M42 23h8" strokeWidth={3.5} />
      <path d="M232 4l4-1" strokeWidth={3.5} />
    </svg>
  );
}
