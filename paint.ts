export type Point = [number, number];
export type Stroke = {
  product: string;
  color: string;
  r: number;
  power: number;
  points: Point[];
  erase?: boolean;
  replace?: boolean;
  style?: number;
};
export function surface(w = 540, h = 560) {
  const a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  return a.getContext("2d")!;
}
export const offsets = [166, 197, 192, 165];
export const portraits = ["mia", "zoe", "bun", "bob", "kit"].map((name) => {
  const im = new Image();
  im.dataset.url = "./" + name + ".webp";
  return im;
});
export function portrait(i: number) {
  const im = portraits[i];
  if (!im.src) im.src = im.dataset.url!;
  return im;
}
const X = 480,
  Y = 100;
const tools: Record<string, [number, GlobalCompositeOperation, number]> = {
  Cleanse: [0.18, "screen", 7],
  Hydrate: [0.22, "soft-light", 8],
  Base: [0.36, "source-over", 7],
  Conceal: [0.55, "source-over", 8],
  Blush: [0.68, "source-over", 4],
  Glow: [0.55, "screen", 2],
  Shadow: [0.8, "source-over", 3],
  Glitter: [0.95, "screen", 0],
  Eyeliner: [1, "source-over", 0.45],
  Mascara: [1, "source-over", 0.4],
  Lipstick: [0.78, "source-over", 1],
  Gloss: [0.74, "screen", 1],
  Liner: [0.9, "multiply", 0.8],
};
const ink = surface(),
  tip = surface(),
  mask = surface();
function stencil(p: string, z: number) {
  const c = mask;
  c.clearRect(0, 0, 540, 560);
  c.save();
  c.translate(-X, -Y);
  c.filter = "blur(" + tools[p][2] + "px)";
  const path = (s: string) => c.fill(new Path2D(s));
  function haze(x: number, y: number, w: number, h: number) {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "black");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  const lips = new Path2D(
    z
      ? "M670 512 C696 521 715 482 748 498 C778 480 794 518 821 510 Q795 562 749 560 Q700 560 670 512"
      : "M675 513 C700 520 722 488 748 501 C776 486 795 520 819 511 Q790 556 750 555 Q706 556 675 513",
  );
  if (p === "Lipstick") c.fill(lips);
  else if (p === "Liner") {
    c.lineWidth = 5;
    c.stroke(lips);
  } else if (p === "Gloss") {
    c.clip(lips);
    haze(750, 535, 54, 10);
    haze(747, 502, 33, 5);
    for (let i = 0; i < 18; i++)
      c.fillRect(724 + i * 3, 532 + Math.sin(i * 4) * 3, 2, 4);
  } else {
    const skin = ["Cleanse", "Hydrate", "Base"].includes(p);
    if (skin) {
      path(
        "M565 353 Q610 260 627 240 Q743 52 872 239 L922 355 Q898 539 822 576 Q748 669 663 575 Q576 518 565 353",
      );
      c.globalCompositeOperation = "destination-out";
      c.fill(lips);
    }
    if (p === "Glow") {
      haze(745, 432, 19, 35);
      haze(744, 582, 39, 22);
    }
    for (let side = 0; side < 2; side++) {
      c.save();
      if (side) {
        c.translate(1488, 0);
        c.scale(-1, 1);
      }
      if (skin) path("M578 267 L710 260 L715 368 L583 371Z");
      if (p === "Blush") haze(640, 422, 89, 59);
      if (p === "Glow") haze(622, 398, 54, 19);
      if (p === "Conceal") {
        haze(659, 382, 64, 26);
        haze(705, 465, 26, 18);
      }
      if (p === "Shadow" || p === "Glitter") {
        const s = new Path2D("M581 309 Q656 270 700 349 Q653 302 599 343Z");
        if (p === "Shadow") c.fill(s);
        else {
          c.clip(s);
          for (let i = 1; i < 420; i++)
            c.fillRect(
              580 + ((i * 71) % 121),
              290 + Math.sin(i * 3.72) * 31 + 24,
              1 + (i % 3),
              1 + (i % 3),
            );
        }
      }
      if (p === "Eyeliner")
        path(
          "M572 318 Q594 338 617 325 Q668 306 698 354 Q666 310 607 343 Q591 347 572 318",
        );
      if (p === "Mascara") {
        for (let i = 0; i < 17; i++) {
          const x = 598 + i * 4.8,
            y = 324 + (x - 645) ** 2 * 0.007;
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(
            x - 12 + i * 0.7,
            y - 6,
            x - 22 + i * 1.5,
            y - 18 - (i % 4) * 2,
          );
          c.quadraticCurveTo(x - 6 + i * 0.6, y - 4, x + 4, y);
          c.fill();
        }
      }
      c.restore();
    }
  }
  c.restore();
}
function dot(x: number, y: number, r: number) {
  const g = tip.createRadialGradient(x, y, r * 0.45, x, y, r);
  g.addColorStop(0, "black");
  g.addColorStop(1, "transparent");
  tip.fillStyle = g;
  tip.fillRect(x - r, y - r, r * 2, r * 2);
}
export function paint(s: Stroke, z: number) {
  const { product: p, points, r, color } = s;
  tip.clearRect(0, 0, 540, 560);
  let [u, v] = points[0];
  for (const [x, y] of points) {
    const n = Math.max(1, Math.ceil(Math.hypot(x - u, y - v) / (r * 0.24)));
    for (let i = 1; i <= n; i++)
      dot(u + ((x - u) * i) / n - X, v + ((y - v) * i) / n - Y, r);
    u = x;
    v = y;
  }
  stencil(p, z);
  tip.globalCompositeOperation = "source-in";
  tip.drawImage(mask.canvas, 0, 0);
  tip.fillStyle = color;
  tip.fillRect(0, 0, 540, 560);
  tip.globalCompositeOperation = "source-over";
}
export function layers(actions: Stroke[], z: number) {
  const result = new Map<string, CanvasRenderingContext2D>();
  for (const a of actions) {
    if (a.style != null) continue;
    if (a.replace) result.delete(a.product);
    if (a.replace && a.erase) continue;
    let layer = result.get(a.product);
    if (!layer) {
      layer = surface();
      result.set(a.product, layer);
    }
    paint(a, z);
    layer.globalCompositeOperation = a.erase
      ? "destination-out"
      : "source-over";
    layer.globalAlpha = a.erase ? 1 : a.power;
    layer.drawImage(tip.canvas, 0, 0);
  }
  return result;
}
export function coverage(
  layer: CanvasRenderingContext2D | undefined,
  p: string,
  z: number,
  target: string,
) {
  if (!layer) return 0;
  stencil(p, z);
  const m = mask.getImageData(0, 0, 540, 560).data,
    d = layer.getImageData(0, 0, 540, 560).data;
  const rgb = target.match(/../g)!.map((x) => parseInt(x, 16));
  let total = 0,
    match = 0;
  for (let i = 3; i < m.length; i += 4)
    if (m[i] > 20) {
      total += m[i];
      const dist = Math.hypot(
        rgb[0] - d[i - 3],
        rgb[1] - d[i - 2],
        rgb[2] - d[i - 1],
      );
      match += Math.min(m[i], d[i] * 1.5) * Math.max(0, 1 - dist / 95);
    }
  return Math.min(1, (match * 1.23) / total);
}
export function render(
  c: CanvasRenderingContext2D,
  z: number,
  actions: Stroke[],
  cache = layers(actions, z),
  live?: Stroke,
  blink = false,
) {
  const style = (p: string) =>
    actions.findLast((a) => a.product === p)?.style || 0;
  const index = z + style("Style") * 2;
  const image = portrait(index);
  if (!image.naturalWidth) return;
  c.drawImage(image, 0, 0, 1586, 1190);
  c.save();
  c.translate(0, offsets[index]);
  for (const [p, [alpha, blend]] of Object.entries(tools)) {
    let source = cache.get(p);
    if (live?.product === p) {
      paint(live, z);
      ink.clearRect(0, 0, 540, 560);
      if (source) ink.drawImage(source.canvas, 0, 0);
      ink.save();
      ink.globalAlpha = live.erase ? 1 : live.power;
      ink.globalCompositeOperation = live.erase
        ? "destination-out"
        : "source-over";
      ink.drawImage(tip.canvas, 0, 0);
      ink.restore();
      source = ink;
    }
    if (!source) continue;
    c.save();
    c.globalCompositeOperation = blend;
    c.globalAlpha = alpha;
    c.drawImage(source.canvas, X, Y);
    if (p === "Lipstick" || p === "Shadow") {
      c.globalCompositeOperation = "multiply";
      c.globalAlpha = 0.35;
      c.drawImage(source.canvas, X, Y);
    }
    c.restore();
  }
  const pin = style("Clips");
  if (pin && portrait(4).naturalWidth)
    c.drawImage(
      portraits[4],
      pin === 1 ? 160 : 480,
      pin === 1 ? 160 : 480,
      160,
      160,
      485,
      150,
      135,
      135,
    );
  if (blink)
    for (const x of [650, 835]) {
      c.save();
      c.translate(x, 340);
      if (x > 750) c.scale(-1, 1);
      const g = c.createLinearGradient(0, -27, 0, 22);
      g.addColorStop(0, z ? "#71341e" : "#ba7256");
      g.addColorStop(0.7, z ? "#a65230" : "#f1a988");
      g.addColorStop(1, z ? "#612713" : "#af5e46");
      c.fillStyle = g;
      c.filter = "blur(3px)";
      c.beginPath();
      c.ellipse(0, 1, 54, 24, 0, 0, 7);
      c.fill();
      c.filter = "none";
      c.fillStyle = "#31131a";
      c.fill(new Path2D("M-64 -4 Q-15 25 48 12 Q-20 36 -64 -4"));
      c.restore();
    }
  c.restore();
}
