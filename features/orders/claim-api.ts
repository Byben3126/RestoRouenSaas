import { apiClient } from '@/lib/api-client';
import type { components } from '@/types/api.generated';

export type ClaimPointsByEmailPayload = components['schemas']['ClaimPointsByEmailDto'];

/** Réponse non décrite dans le Swagger de l'API (pas de @ApiCreatedResponse sur la route). */
export type ClaimedPoints = { points: number };

/**
 * Sans compte connecté : les points vont au compte vérifié de cet email, sinon l'attendent
 * jusqu'à son inscription. La réponse est la même dans les deux cas.
 * Erreurs : 400 token expiré ou invalide (message texte) ou email invalide (liste de messages),
 * 409 points déjà récupérés.
 */
export async function claimPointsByEmail(payload: ClaimPointsByEmailPayload): Promise<ClaimedPoints> {
  const { data } = await apiClient.post<ClaimedPoints>('/orders/claim', payload);
  return data;
}
