/**
 * Free "studio photo" composer (no AI, runs on the device):
 * takes a transparent cut-out of the toy and places it on a soft white/grey
 * studio backdrop with a floor, a natural contact shadow, a soft cast shadow
 * and a faint floor reflection – like a professional product shot.
 *
 * Shadows use the canvas shadow trick (draw far off-canvas, keep only the
 * blurred shadow) so it works on every iPhone, also without ctx.filter.
 */

export type StudioStyle = "studio" | "fun";

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Kunne ikke lese bildet"));
    img.src = src;
  });

/** Bounding box of the non-transparent pixels. */
function alphaBounds(img: HTMLImageElement) {
  const scan = 256;
  const k = Math.min(1, scan / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * k));
  const h = Math.max(1, Math.round(img.naturalHeight * k));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
  return { x: x0 / k, y: y0 / k, w: (x1 - x0 + 1) / k, h: (y1 - y0 + 1) / k };
}

/** The toy as a solid silhouette (for shadows). */
function silhouette(img: HTMLImageElement, b: { x: number; y: number; w: number; h: number }, w: number, h: number, color = "#000") {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, b.x, b.y, b.w, b.h, 0, 0, c.width, c.height);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

/** Draw `draw` only as its blurred shadow (works without ctx.filter). */
function shadowOnly(ctx: CanvasRenderingContext2D, S: number, blur: number, color: string, draw: (dx: number) => void) {
  const off = S * 4;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = off;
  draw(-off);
  ctx.restore();
}

function studioBackdrop(ctx: CanvasRenderingContext2D, S: number, horizon: number) {
  // Wall: bright centre, soft grey towards the corners.
  const wall = ctx.createRadialGradient(S * 0.5, S * 0.42, S * 0.05, S * 0.5, S * 0.42, S * 0.85);
  wall.addColorStop(0, "#ffffff");
  wall.addColorStop(0.55, "#eeeeef");
  wall.addColorStop(1, "#c9cacc");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, S, S);
  // Floor: light, getting brighter towards the viewer.
  const floor = ctx.createLinearGradient(0, horizon, 0, S);
  floor.addColorStop(0, "#e7e7e8");
  floor.addColorStop(0.35, "#f6f6f7");
  floor.addColorStop(1, "#ffffff");
  ctx.fillStyle = floor;
  ctx.fillRect(0, horizon, S, S - horizon);
  // Soft seam between wall and floor (no hard line).
  const seam = ctx.createLinearGradient(0, horizon - S * 0.03, 0, horizon + S * 0.03);
  seam.addColorStop(0, "rgba(255,255,255,0)");
  seam.addColorStop(0.5, "rgba(214,215,217,0.38)");
  seam.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = seam;
  ctx.fillRect(0, horizon - S * 0.03, S, S * 0.06);
  // Corner vignette on the floor.
  const vig = ctx.createRadialGradient(S * 0.5, S * 0.8, S * 0.2, S * 0.5, S * 0.8, S * 0.8);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.06)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, horizon, S, S - horizon);
}

function funBackdrop(ctx: CanvasRenderingContext2D, S: number) {
  ctx.fillStyle = "#FFF8EC";
  ctx.fillRect(0, 0, S, S);
  const blob = (x: number, y: number, r: number, c: string) => {
    ctx.beginPath();
    ctx.arc(x * S, y * S, r * S, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  };
  blob(0.12, 0.14, 0.26, "#FFE38A");
  blob(0.92, 0.3, 0.22, "#BFE0FF");
  blob(0.85, 0.95, 0.3, "#FFD9CF");
  blob(0.05, 0.9, 0.16, "#CFF2E2");
  const floor = ctx.createLinearGradient(0, S * 0.7, 0, S);
  floor.addColorStop(0, "rgba(255,255,255,0)");
  floor.addColorStop(1, "rgba(255,255,255,0.6)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, S * 0.7, S, S * 0.3);
}

/**
 * Compose a studio photo from a transparent cut-out.
 * Returns a JPEG data URL (square, `size` px).
 */
export async function composeStudioPhoto(cutoutUrl: string, style: StudioStyle = "studio", size = 1200): Promise<string> {
  const img = await loadImage(cutoutUrl);
  const b = alphaBounds(img);
  const S = size;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";

  const horizon = S * 0.6;
  if (style === "studio") studioBackdrop(ctx, S, horizon);
  else funBackdrop(ctx, S);

  // Fit the toy: max 58% wide, 54% tall, standing on the floor.
  const scale = Math.min((S * 0.58) / b.w, (S * 0.54) / b.h);
  const w = b.w * scale;
  const h = b.h * scale;
  const baseY = style === "studio" ? S * 0.79 : S * 0.82;
  const x = (S - w) / 2;
  const y = baseY - h;
  const sil = silhouette(img, b, w, h);

  // 1) Soft cast shadow falling to the right/back along the floor.
  shadowOnly(ctx, S, S * 0.03, style === "studio" ? "rgba(0,0,0,0.28)" : "rgba(60,40,20,0.18)", (dx) => {
    ctx.save();
    ctx.translate(x + w / 2 + dx, baseY);
    ctx.transform(1, 0, -0.9, -0.2, 0, 0); // flatten onto the floor and lean right
    ctx.drawImage(sil, -w / 2, -h, w, h);
    ctx.restore();
  });

  // 2) Faint reflection on the floor (studio only).
  if (style === "studio") {
    const r = document.createElement("canvas");
    r.width = Math.round(w);
    r.height = Math.round(h * 0.45);
    const rc = r.getContext("2d")!;
    rc.save();
    rc.translate(0, h);
    rc.scale(1, -1);
    rc.drawImage(img, b.x, b.y, b.w, b.h, 0, 0, w, h);
    rc.restore();
    rc.globalCompositeOperation = "destination-in";
    const fade = rc.createLinearGradient(0, 0, 0, r.height);
    fade.addColorStop(0, "rgba(0,0,0,0.15)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    rc.fillStyle = fade;
    rc.fillRect(0, 0, r.width, r.height);
    ctx.drawImage(r, x, baseY + S * 0.004);
  }

  // 3) Dark contact shadow right under the toy.
  shadowOnly(ctx, S, S * 0.018, "rgba(0,0,0,0.45)", (dx) => {
    ctx.beginPath();
    ctx.ellipse(x + w / 2 + dx, baseY, w * 0.44, Math.max(S * 0.008, h * 0.028), 0, 0, Math.PI * 2);
    ctx.fillStyle = "#000";
    ctx.fill();
  });

  // 4) The toy itself, with a very soft ambient shadow.
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.12)";
  ctx.shadowBlur = S * 0.02;
  ctx.shadowOffsetY = S * 0.006;
  ctx.drawImage(img, b.x, b.y, b.w, b.h, x, y, w, h);
  ctx.restore();

  return c.toDataURL("image/jpeg", 0.9);
}

/** Trim a cut-out to its content (for the plain "remove background" result). */
export async function trimCutout(cutoutUrl: string, pad = 0.06): Promise<string> {
  const img = await loadImage(cutoutUrl);
  const b = alphaBounds(img);
  const side = Math.max(b.w, b.h) * (1 + pad * 2);
  const c = document.createElement("canvas");
  const S = Math.min(1200, Math.round(side));
  c.width = S;
  c.height = S;
  const k = S / side;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, b.x, b.y, b.w, b.h, (S - b.w * k) / 2, (S - b.h * k) / 2, b.w * k, b.h * k);
  return c.toDataURL("image/png");
}
