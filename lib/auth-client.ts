import { adminClient, twoFactorClient } from "better-auth/client/plugins"
import { createAuthClient } from "better-auth/react"

export const authClient = createAuthClient({
    baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3080",
    basePath: "/auth",
    // twoFactorClient : connexion des admins en deux étapes (code de l'application d'authentification)
    plugins: [adminClient(), twoFactorClient()],
})

/** Panel AdminJS de l'API ; il exige une session qui a passé la double authentification */
export const ADMIN_PANEL_URL = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3080"}/admin`
