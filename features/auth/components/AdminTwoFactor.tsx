"use client"

import { useState } from "react"
import Link from "next/link"
import { QRCodeSVG } from "qrcode.react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"

import { ADMIN_PANEL_URL, authClient } from "@/lib/auth-client"

import { TwoFactorCodeForm } from "./TwoFactorCodeForm"

/** Envoyé par l'API (/admin) : setup = 2FA à activer, verify = code à saisir pour cette session */
export type AdminTwoFactorStep = "setup" | "verify"

const openAdminPanel = () => window.location.assign(ADMIN_PANEL_URL)

export function AdminTwoFactor({ step }: { step: AdminTwoFactorStep }) {
  return (
    <div className="flex flex-col gap-6">
      {step === "setup" ? <Setup /> : <Verify />}
      <FieldDescription className="text-center">
        Pas le bon compte ?{" "}
        <Link href="/auth/login" className="underline underline-offset-4">
          Se reconnecter
        </Link>
      </FieldDescription>
    </div>
  )
}

/** Session ouverte sans code (connexion Google…) d'un admin qui a déjà activé la 2FA */
function Verify() {
  return (
    <>
      <Header
        title="Double authentification"
        subtitle="Le panel admin demande le code de votre application d'authentification."
      />
      <TwoFactorCodeForm onVerified={openAdminPanel} submitLabel="Ouvrir le panel admin" />
    </>
  )
}

/** Activation : mot de passe, QR code à scanner et codes de secours, puis premier code */
function Setup() {
  const [enrollment, setEnrollment] = useState<{ totpURI: string; backupCodes: string[] } | null>(
    null,
  )

  if (!enrollment) return <PasswordStep onEnabled={setEnrollment} />

  const secret = new URL(enrollment.totpURI).searchParams.get("secret")

  return (
    <>
      <Header
        title="Activer la double authentification"
        subtitle="Scannez ce QR code avec Google Authenticator, 1Password ou une application équivalente."
      />

      <div className="flex justify-center rounded-md bg-white p-4">
        <QRCodeSVG value={enrollment.totpURI} size={180} />
      </div>
      {secret && (
        <FieldDescription className="text-center break-all">
          Saisie manuelle : <code className="font-mono">{secret}</code>
        </FieldDescription>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Codes de secours</p>
        <p className="text-muted-foreground text-xs">
          Gardez-les en lieu sûr (gestionnaire de mots de passe). Chacun remplace une fois le code
          de l&apos;application si vous perdez votre téléphone. Ils ne seront plus affichés.
        </p>
        <ul className="grid grid-cols-2 gap-1 rounded-md bg-muted p-3 font-mono text-sm">
          {enrollment.backupCodes.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigator.clipboard.writeText(enrollment.backupCodes.join("\n"))}
        >
          Copier les codes
        </Button>
      </div>

      {/* Le premier code confirme le scan : la 2FA n'est exigée qu'à partir de là */}
      <TwoFactorCodeForm
        onVerified={openAdminPanel}
        submitLabel="Activer et ouvrir le panel admin"
        allowBackupCode={false}
      />
    </>
  )
}

function PasswordStep({
  onEnabled,
}: {
  onEnabled: (enrollment: { totpURI: string; backupCodes: string[] }) => void
}) {
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    const { data, error } = await authClient.twoFactor.enable({ password })
    setSubmitting(false)

    if (error || !data) {
      setError(error?.message || "Mot de passe incorrect")
      return
    }
    onEnabled(data)
  }

  return (
    <>
      <Header
        title="Activer la double authentification"
        subtitle="Obligatoire pour ouvrir le panel admin. Confirmez d'abord votre mot de passe."
      />
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        {error && (
          <p className="text-sm font-medium text-destructive text-center bg-destructive/10 p-2 rounded">
            {error}
          </p>
        )}
        <Field>
          <FieldLabel htmlFor="password">Mot de passe</FieldLabel>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            autoFocus
            required
          />
        </Field>
        <Button type="submit" className="w-full" disabled={submitting || !password}>
          {submitting ? "Vérification..." : "Continuer"}
        </Button>
      </form>
    </>
  )
}

function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-muted-foreground text-sm text-balance">{subtitle}</p>
    </div>
  )
}
