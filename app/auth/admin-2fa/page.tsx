import { AdminTwoFactor } from "@/features/auth/components/AdminTwoFactor"

/** Ouverte par l'API quand /admin est demandé sans double authentification (?step=setup|verify) */
export default async function AdminTwoFactorPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>
}) {
  const { step } = await searchParams

  return (
    <div className="flex min-h-svh items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <AdminTwoFactor step={step === "setup" ? "setup" : "verify"} />
      </div>
    </div>
  )
}
