/**
 * App Links Android : avec l'app installée, Android ouvre les liens /claim (QR code de la tablette)
 * directement dans l'app. L'app doit déclarer un intent-filter `autoVerify` sur https://<domaine>/claim.
 * ANDROID_PACKAGE et ANDROID_SHA256_CERT_FINGERPRINTS (empreintes de signature, séparées par des virgules) ;
 * sans eux, pas d'App Links (404).
 */
export const dynamic = "force-dynamic";

export function GET() {
  const packageName  = process.env.ANDROID_PACKAGE;
  const fingerprints = (process.env.ANDROID_SHA256_CERT_FINGERPRINTS ?? "")
    .split(",")
    .map((fingerprint) => fingerprint.trim())
    .filter(Boolean);
  if (!packageName || fingerprints.length === 0) return new Response(null, { status: 404 });

  return Response.json([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: packageName, sha256_cert_fingerprints: fingerprints },
    },
  ]);
}
