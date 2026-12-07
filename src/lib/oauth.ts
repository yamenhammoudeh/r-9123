import { Capacitor, registerPlugin } from "@capacitor/core";

// Native plugins (@capacitor/app, @capacitor/browser are in package.json for the iOS build).
// Reached through registerPlugin so the web bundle does not import their JS packages.
type UrlOpenListener = (e: { url: string }) => void;
const App = registerPlugin<{ addListener(event: "appUrlOpen", cb: UrlOpenListener): Promise<unknown> }>("App");
const Browser = registerPlugin<{ open(o: { url: string; presentationStyle?: "fullscreen" | "popover" }): Promise<void>; close(): Promise<void> }>("Browser");
import { supabase } from "@/integrations/supabase/client";

// Deep link the iOS/Android app is opened with after the provider login.
// Must match CFBundleURLSchemes in ios/App/App/Info.plist and be in the
// auth server's redirect allow-list (GOTRUE_URI_ALLOW_LIST).
export const NATIVE_AUTH_CALLBACK = "no.lekebytte.app://auth-callback";

export type OAuthProvider = "google" | "apple" | "facebook";

let listenerReady = false;

/** Finish a login from a callback URL (hash tokens or ?code=). */
export async function completeOAuthFromUrl(url: string): Promise<boolean> {
  const u = new URL(url.replace(/^[a-z.]+:\/\//i, "https://app.local/"));
  const hash = new URLSearchParams(u.hash.replace(/^#/, ""));
  const access_token = hash.get("access_token");
  const refresh_token = hash.get("refresh_token");
  if (access_token) {
    const { error } = await supabase.auth.setSession({ access_token, refresh_token: refresh_token || "" });
    return !error;
  }
  const code = u.searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return !error;
  }
  return false;
}

/** On native, listen for the deep link that brings the user back from the browser. */
export async function initNativeOAuthListener() {
  if (!Capacitor.isNativePlatform() || listenerReady) return;
  listenerReady = true;
  App.addListener("appUrlOpen", async ({ url }) => {
    if (!url.startsWith(NATIVE_AUTH_CALLBACK)) return;
    try {
      await completeOAuthFromUrl(url);
    } finally {
      Browser.close().catch(() => {});
    }
  });
}

/**
 * Sign in (or sign up) with an OAuth provider through our own Supabase auth.
 * Web: full-page redirect back to /auth-callback.
 * Native app: opens the system browser (Google blocks logins inside web views)
 * and returns through the app's URL scheme.
 */
export async function signInWithProvider(provider: OAuthProvider) {
  if (Capacitor.isNativePlatform()) {
    await initNativeOAuthListener();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: NATIVE_AUTH_CALLBACK, skipBrowserRedirect: true },
    });
    if (error) throw error;
    if (data?.url) {
      await Browser.open({ url: data.url, presentationStyle: "popover" });
    }
    return;
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${window.location.origin}/auth-callback` },
  });
  if (error) throw error;
}


/** Which social logins are switched on in our auth server (so we never show a button that errors). */
let providersPromise: Promise<Record<string, boolean>> | null = null;
export function enabledProviders(): Promise<Record<string, boolean>> {
  providersPromise ||= fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, {
    headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string },
  })
    .then((r) => (r.ok ? r.json() : { external: {} }))
    .then((j) => (j?.external || {}) as Record<string, boolean>)
    .catch(() => ({}));
  return providersPromise;
}
