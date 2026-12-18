/** Message en français pour une erreur de connexion Supabase. */
export function authErrorMessage(error: { code?: string; status?: number; message?: string }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "E-mail ou mot de passe incorrect.";
    case "email_not_confirmed":
      return "Cette adresse e-mail n’est pas encore confirmée. Ouvrez le lien reçu par e-mail.";
    case "user_banned":
      return "Ce compte est bloqué.";
    case "email_address_invalid":
    case "validation_failed":
      return "Adresse e-mail invalide.";
    case "over_request_rate_limit":
      return "Trop de tentatives. Réessayez dans quelques minutes.";
    case "email_provider_disabled":
    case "provider_disabled":
      return "La connexion par e-mail est désactivée dans Supabase.";
  }
  if (error.status === 429) return "Trop de tentatives. Réessayez dans quelques minutes.";
  if (!error.status || error.status >= 500) {
    return "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.";
  }
  return "La connexion a échoué. Réessayez.";
}

/**
 * Page où revenir après la connexion. N'accepte qu'un chemin interne
 * (« /bilan »), jamais une adresse externe (« //site.com », « https://… »).
 */
export function safeNextPath(raw: unknown): string {
  if (typeof raw !== "string" || !raw.startsWith("/")) return "/";
  if (raw.startsWith("//") || raw.startsWith("/\\") || raw.startsWith("/connexion")) return "/";
  return raw;
}
