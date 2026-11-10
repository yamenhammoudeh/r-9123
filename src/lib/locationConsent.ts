// Central gate for GPS: explains why before the browser asks, and lets
// background code check silently whether location is already allowed.
const KEY = "lekebytte_location_consent";
type Pending = { resolve: (ok: boolean) => void };
let listener: ((p: Pending) => void) | null = null;

export const hasLocationConsent = () => localStorage.getItem(KEY) === "yes";

export async function isLocationGranted(): Promise<boolean> {
  try {
    const s = await (navigator as any).permissions?.query({ name: "geolocation" });
    if (s?.state === "granted") return true;
  } catch {}
  return false;
}

export function onConsentRequest(fn: ((p: Pending) => void) | null) {
  listener = fn;
}

function askConsent(): Promise<boolean> {
  if (hasLocationConsent()) return Promise.resolve(true);
  if (!listener) return Promise.resolve(true);
  return new Promise((resolve) => listener!({ resolve: (ok) => {
    if (ok) localStorage.setItem(KEY, "yes");
    resolve(ok);
  } }));
}

let installed = false;
export function installLocationGate() {
  if (installed || !navigator.geolocation) return;
  installed = true;
  const geo = navigator.geolocation;
  const original = geo.getCurrentPosition.bind(geo);
  geo.getCurrentPosition = (success, error, opts) => {
    isLocationGranted().then((granted) => {
      if (granted) return original(success, error, opts);
      askConsent().then((ok) => {
        if (ok) original(success, error, opts);
        else error?.({ code: 1, message: "User declined", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
      });
    });
  };
}
