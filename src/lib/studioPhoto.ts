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

/**
 * Clean a cut-out: keep only the toy (largest solid shape plus anything touching it),
 * drop stray bits of wall/floor the remover left behind, and tidy faint edge haze.
 */
export async function cleanCutout(src: string, opts: { refine?: boolean } = {}): Promise<string> {
  const img = await loadImage(src);
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const id = ctx.getImageData(0, 0, W, H);
  const d = id.data;

  // Work on a small grid for speed.
  const G = 160;
  const k = Math.min(1, G / Math.max(W, H));
  const gw = Math.max(1, Math.round(W * k)), gh = Math.max(1, Math.round(H * k));
  const solid = new Uint8Array(gw * gh);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const x = Math.min(W - 1, Math.floor(gx / k)), y = Math.min(H - 1, Math.floor(gy / k));
    solid[gy * gw + gx] = d[(y * W + x) * 4 + 3] > 96 ? 1 : 0;
  }
  // Label connected shapes (4-neighbour flood fill), find the biggest.
  const label = new Int32Array(gw * gh);
  // Pick the toy: big AND near the middle of the photo (children aim at the toy).
  let best = 0, bestScore = 0, next = 0;
  const sizes: number[] = [0];
  const scores: number[] = [0];
  const cx: number[] = [0], cy: number[] = [0];
  const stack: number[] = [];
  for (let i = 0; i < solid.length; i++) {
    if (!solid[i] || label[i]) continue;
    next++;
    let size = 0, centre = 0, sx = 0, sy = 0;
    stack.push(i);
    label[i] = next;
    while (stack.length) {
      const p = stack.pop()!;
      size++;
      const x = p % gw, y = (p - x) / gw;
      const dx = x / gw - 0.5, dy = y / gh - 0.5;
      centre += 0.25 + Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 1.6);
      sx += x; sy += y;
      const nb = [x > 0 ? p - 1 : -1, x < gw - 1 ? p + 1 : -1, y > 0 ? p - gw : -1, y < gh - 1 ? p + gw : -1];
      for (const q of nb) if (q >= 0 && solid[q] && !label[q]) { label[q] = next; stack.push(q); }
    }
    sizes[next] = size;
    scores[next] = centre;
    cx[next] = sx / size; cy[next] = sy / size;
    if (centre > bestScore) { bestScore = centre; best = next; }
  }
  if (!best) return src;
  // Keep the main shape and other big pieces (toy sets have several parts),
  // grown by 2 cells so soft edges survive. Small specks are dropped.
  const keep = new Uint8Array(gw * gh);
  // Other pieces only if they matter almost as much and sit close to the toy (a toy in two parts),
  // so cups, plants, hands or furniture elsewhere in the photo are dropped.
  const near = (l: number) => Math.hypot(cx[l] - cx[best], cy[l] - cy[best]) < Math.max(gw, gh) * 0.35;
  for (let i = 0; i < keep.length; i++) {
    const l = label[i];
    if (!l) continue;
    if (l === best || (scores[l] >= bestScore * 0.35 && near(l))) keep[i] = 1;
  }
  for (let pass = 0; pass < 2; pass++) {
    const prev = keep.slice();
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const i = y * gw + x;
      if (prev[i]) continue;
      if ((x > 0 && prev[i - 1]) || (x < gw - 1 && prev[i + 1]) || (y > 0 && prev[i - gw]) || (y < gh - 1 && prev[i + gw])) keep[i] = 1;
    }
  }
  for (let y = 0; y < H; y++) {
    const gy = Math.min(gh - 1, Math.floor(y * k));
    for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4 + 3;
      const a = d[o];
      if (!a) continue;
      const gx = Math.min(gw - 1, Math.floor(x * k));
      if (!keep[gy * gw + gx] || a < 16) d[o] = 0; // stray bit or faint haze
    }
  }
  if (opts.refine !== false) refineEdges(d, W, H);
  ctx.putImageData(id, 0, 0);
  return c.toDataURL("image/png");
}

/**
 * Make the outline look like a pro cut-out:
 * 1) smooth the alpha (3×3 blur) and choke it a hair, so jaggies and the thin halo of old
 *    background disappear;
 * 2) "decontaminate" the soft edge pixels – give them the colour of the toy just inside,
 *    so no grey/brown fringe from the floor or wall shows on the new white backdrop.
 */
function refineEdges(d: Uint8ClampedArray, W: number, H: number) {
  const N = W * H;
  const a0 = new Uint8ClampedArray(N);
  for (let i = 0; i < N; i++) a0[i] = d[i * 4 + 3];
  // Separable 3×3 box blur of alpha.
  const tmp = new Float32Array(N);
  for (let y = 0; y < H; y++) {
    const r = y * W;
    for (let x = 0; x < W; x++) {
      const l = x > 0 ? a0[r + x - 1] : a0[r + x], m = a0[r + x], rr = x < W - 1 ? a0[r + x + 1] : m;
      tmp[r + x] = (l + m + rr) / 3;
    }
  }
  const CHOKE = 28;
  const k = 255 / (255 - CHOKE);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const up = y > 0 ? tmp[i - W] : tmp[i], dn = y < H - 1 ? tmp[i + W] : tmp[i];
      const b = (up + tmp[i] + dn) / 3;
      const a = Math.max(0, Math.min(255, (b - CHOKE) * k));
      d[i * 4 + 3] = a > 248 ? 255 : a < 6 ? 0 : a;
    }
  }
  // Colour decontamination for semi-transparent edge pixels.
  const R = 3;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const a = d[i * 4 + 3];
      if (a === 0 || a === 255) continue;
      let sr = 0, sg = 0, sb = 0, n = 0;
      for (let dy = -R; dy <= R; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= H) continue;
        for (let dx = -R; dx <= R; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= W) continue;
          const j = yy * W + xx;
          if (a0[j] < 250) continue; // only solid toy pixels (original alpha)
          sr += d[j * 4]; sg += d[j * 4 + 1]; sb += d[j * 4 + 2]; n++;
        }
      }
      if (n) {
        d[i * 4] = sr / n;
        d[i * 4 + 1] = sg / n;
        d[i * 4 + 2] = sb / n;
      }
    }
  }
}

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
