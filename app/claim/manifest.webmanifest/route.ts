/**
 * Manifeste de la page de récupération des points : related_applications permet à Chrome Android
 * (navigator.getInstalledRelatedApps) de savoir si l'app est installée.
 * Côté app, il faut aussi déclarer le site dans un asset_statements de son AndroidManifest.
 */
export const dynamic = "force-dynamic";

export function GET() {
  const packageName = process.env.ANDROID_PACKAGE;
  if (!packageName) return new Response(null, { status: 404 });

  return Response.json(
    {
      name: "Resto Rouen",
      short_name: "Resto Rouen",
      start_url: "/claim",
      scope: "/claim",
      display: "browser",
      background_color: "#efe9d3",
      theme_color: "#efe9d3",
      related_applications: [{ platform: "play", id: packageName, url: process.env.PLAY_STORE_URL }],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
