/**
 * Universal Links iOS : avec l'app installée, iOS ouvre les liens /claim (QR code de la tablette)
 * directement dans l'app, sans passer par la page. L'app doit déclarer `applinks:<domaine du Saas>`
 * dans ses Associated Domains.
 * IOS_APP_ID : « <Team ID>.<bundle id> » de l'app ; sans lui, pas de Universal Links (404).
 */
export const dynamic = "force-dynamic";

export function GET() {
  const appId = process.env.IOS_APP_ID;
  if (!appId) return new Response(null, { status: 404 });

  return Response.json({
    applinks: {
      details: [{ appIDs: [appId], components: [{ "/": "/claim", comment: "Points d'une commande" }] }],
    },
  });
}
