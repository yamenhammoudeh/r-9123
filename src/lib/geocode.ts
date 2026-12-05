/**
 * Turn a listing's place text ("4340 Bryne") into map coordinates using
 * OpenStreetMap Nominatim (free). Results are cached on the device and
 * requests are spaced ≥1.1 s apart, as Nominatim's usage policy asks.
 */
const KEY = "lekebytte-geocode-v1";
type LatLng = { lat: number; lng: number } | null;

const load = (): Record<string, LatLng> => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
};
const save = (c: Record<string, LatLng>) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    /* ignore */
  }
};

let queue = Promise.resolve();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function geocodePlace(place: string): Promise<LatLng> {
  const key = place.trim().toLowerCase();
  if (!key) return Promise.resolve(null);
  const cache = load();
  if (key in cache) return Promise.resolve(cache[key]);
  const job = queue.then(async () => {
    const c = load();
    if (key in c) return c[key];
    let result: LatLng = null;
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=no&q=${encodeURIComponent(place)}`;
      const r = await fetch(url, { headers: { Accept: "application/json" } });
      if (r.ok) {
        const [hit] = await r.json();
        if (hit) result = { lat: Number(hit.lat), lng: Number(hit.lon) };
      }
    } catch {
      /* offline */
    }
    c[key] = result;
    save(c);
    await sleep(1100);
    return result;
  });
  queue = job.then(() => undefined);
  return job;
}

/** Cached coordinates for a place, without any network request (undefined = not looked up yet). */
export function cachedPlace(place: string): LatLng | undefined {
  const key = place.trim().toLowerCase();
  const c = load();
  return key in c ? c[key] : undefined;
}
