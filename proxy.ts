import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/lib/supabase/env";

const LOGIN_PATH = "/connexion";

/**
 * Avant chaque page : rafraîchit la session Supabase et protège l'app.
 * Non connecté → /connexion (en gardant la page demandée) ; connecté sur /connexion → accueil.
 * La RLS reste la vraie barrière : ce contrôle évite seulement d'afficher des pages vides.
 */
export async function proxy(request: NextRequest) {
  const { url, publishableKey } = supabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // getClaims vérifie la signature du jeton : on ne se fie pas au cookie seul.
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;
  const onLoginPage = pathname === LOGIN_PATH;

  if (!isLoggedIn && !onLoginPage) {
    const target = new URL(LOGIN_PATH, request.url);
    if (pathname !== "/") target.searchParams.set("suite", pathname + search);
    return redirectKeepingCookies(target, response);
  }
  if (isLoggedIn && onLoginPage) {
    return redirectKeepingCookies(new URL("/", request.url), response);
  }
  return response;
}

/** Une redirection doit garder les cookies de session éventuellement rafraîchis. */
function redirectKeepingCookies(target: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(target);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  from.headers.forEach((value, key) => {
    if (key.toLowerCase() === "cache-control") redirect.headers.set(key, value);
  });
  return redirect;
}

export const config = {
  // Tout sauf les fichiers statiques, les images et le manifest (l'installation doit marcher sans connexion).
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
