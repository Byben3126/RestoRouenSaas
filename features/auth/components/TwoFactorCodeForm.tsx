"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"

import { authClient } from "@/lib/auth-client"

/**
 * Code à 6 chiffres de l'application d'authentification, ou code de secours.
 * Sert à la connexion (cookie posé par la première étape) comme à une session déjà ouverte.
 */
export function TwoFactorCodeForm({
  onVerified,
  submitLabel = "Valider",
  allowBackupCode = true,
}: {
  onVerified: () => void
  submitLabel?: string
  allowBackupCode?: boolean
}) {
  const [code, setCode] = useState("")
  const [useBackupCode, setUseBackupCode] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error } = useBackupCode
      ? await authClient.twoFactor.verifyBackupCode({ code: code.trim() })
      : await authClient.twoFactor.verifyTotp({ code: code.replace(/\s/g, "") })
    setSubmitting(false)

    if (error) {
      setError(error.message || "Code incorrect")
      return
    }
    onVerified()
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      {error && (
        <p className="text-sm font-medium text-destructive text-center bg-destructive/10 p-2 rounded">
          {error}
        </p>
      )}

      <Field>
        <FieldLabel htmlFor="two-factor-code">
          {useBackupCode ? "Code de secours" : "Code de l'application d'authentification"}
        </FieldLabel>
        <Input
          id="two-factor-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          autoComplete="one-time-code"
          inputMode={useBackupCode ? "text" : "numeric"}
          placeholder={useBackupCode ? "xxxxx-xxxxx" : "123456"}
          autoFocus
          required
        />
      </Field>

      <Button type="submit" className="w-full" disabled={submitting || !code.trim()}>
        {submitting ? "Vérification..." : submitLabel}
      </Button>

      {allowBackupCode && (
        <FieldDescription className="text-center">
          <button
            type="button"
            className="underline underline-offset-4"
            onClick={() => {
              setUseBackupCode(!useBackupCode)
              setCode("")
              setError(null)
            }}
          >
            {useBackupCode ? "Utiliser l'application d'authentification" : "Utiliser un code de secours"}
          </button>
        </FieldDescription>
      )}
    </form>
  )
}
