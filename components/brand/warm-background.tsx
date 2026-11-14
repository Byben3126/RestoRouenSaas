/** Fond chaud animé de la page de récupération des points */
export function WarmBackground() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-[oklch(0.19_0.03_45)]">
      <div className="absolute -left-[25%] -top-[30%] size-[85vmax] rounded-full bg-[radial-gradient(closest-side,oklch(0.7_0.16_60/0.5),transparent)] animate-[warm-drift_36s_ease-in-out_infinite_alternate] motion-reduce:animate-none" />
      <div className="absolute -bottom-[35%] -right-[20%] size-[80vmax] rounded-full bg-[radial-gradient(closest-side,oklch(0.62_0.19_28/0.42),transparent)] animate-[warm-drift_44s_ease-in-out_-12s_infinite_alternate-reverse] motion-reduce:animate-none" />
      {/* Trame de points et vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(oklch(1_0_0/0.07)_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,oklch(0.12_0.02_45/0.75))]" />
    </div>
  );
}
