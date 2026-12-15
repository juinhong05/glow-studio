import "./style.css";
import "@fontsource/dancing-script/700.css";
import {
  Gamepad2,
  ChevronDown,
  ShoppingBag,
  Volume2,
  VolumeX,
  Settings,
  Undo2,
  Redo2,
  Eraser,
  RotateCw,
  Columns2,
  X,
  Lock,
  createElement,
} from "lucide";
import {
  type Stroke,
  type Point,
  portraits,
  portrait,
  offsets,
  surface,
  layers,
  coverage,
  render,
} from "./paint";
const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const board = $("canvas") as HTMLCanvasElement,
  c = board.getContext("2d")!,
  dialog = $("dialog") as HTMLDialogElement;
const icons = {
  Gamepad2,
  ChevronDown,
  ShoppingBag,
  Volume2,
  VolumeX,
  Settings,
  Undo2,
  Redo2,
  Eraser,
  RotateCw,
  Columns2,
  X,
  Lock,
};
const icon = (i: keyof typeof icons) => createElement(icons[i]).outerHTML;
const pic = (i: number) =>
  '<i style="background-position:' +
  ((i % 4) * 100) / 3 +
  "% " +
  (Math.floor(i / 4) * 100) / 3 +
  '%"></i>';
const button = (id: string, label: string, cls = "", title = "") =>
  `<button data-do="${id}" class="${cls}" ${title ? 'aria-label="' + title + '" title="' + title + '"' : ""}>${label}</button>`;
const groups = {
  Skin: ["Cleanse", "Hydrate"],
  Face: ["Blush", "Base", "Conceal", "Glow"],
  Eyes: ["Shadow", "Glitter", "Eyeliner", "Mascara"],
  Lips: ["Lipstick", "Gloss", "Liner"],
  Hair: ["Style"],
  Extras: ["Clips"],
};
type Category = keyof typeof groups;
const productIcons: Record<string, number> = {
  Cleanse: 14,
  Hydrate: 0,
  Base: 8,
  Conceal: 8,
  Blush: 1,
  Glow: 9,
  Shadow: 2,
  Eyeliner: 11,
  Glitter: 9,
  Mascara: 10,
  Lipstick: 3,
  Gloss: 6,
  Liner: 7,
  Style: 4,
  Clips: 5,
};
const lips =
  "e68b74 ea817f db7467 d85564 f05c86 c92356 b33760 b5243b f14d32 e73127 b30b22 720e32";
const names =
  "Peach Kiss|Pink Sorbet|Soft Coral|Wild Rose|Cotton Candy|Rose Petal|Berry Crush|Cherry Jam|Sunset|Poppy|Ruby Red|Black Cherry".split(
    "|",
  );
const shadow =
  "ffd499 e49569 a66240 572936 ff96a5 d8457a ae5289 802060 c595ff 9152ce 475aba 123c67 50dace 209880 666069 211225";
const base = "ffdfc2 f6bd97 e99769 c06a3c 8a4122 542416";
const colors: Record<string, string[]> = Object.fromEntries(
  Object.entries({
    Lipstick: lips,
    Liner: lips,
    Gloss: lips,
    Shadow: shadow,
    Glitter: "fff9db ffc171 ffaade 99ddff",
    Eyeliner: "20131e 692e22 4e1d84 094386",
    Mascara: "140c15 563022 73105d 0e2962",
    Blush: "ff9188 ff654c ec5039 dd3849 f14577 e41755 b21952 993452",
    Base: base,
    Conceal: base,
    Glow: "fffac2 ffd498 ffbaaf f3bcff",
    Cleanse: "ceecff",
    Hydrate: "fffddd",
  }).map(([p, v]) => [p, v.split(" ")]),
);
const modes = ["Free Play", "Customer", "Challenge", "Career"];
const jobs = [
  ["Garden Party", 5, 4, 4],
  ["Golden Hour", 8, 1, 1],
  ["Midnight Gala", 11, 9, 6],
  ["Cherry Pop", 10, 5, 3],
  ["Ocean Lights", 1, 12, 0],
  ["Velvet Disco", 6, 7, 7],
] as const;
let save = {
  coins: 500,
  sound: true,
  level: 0,
  unlocks: [] as string[],
  salon: 0,
  model: 0,
  mode: 0,
  job: 0,
  actions: [] as Stroke[],
  claimed: false,
  motion: true,
};
try {
  Object.assign(save, JSON.parse(localStorage.glowStudio || "{}"));
} catch {}
function persist() {
  try {
    localStorage.glowStudio = JSON.stringify(save);
  } catch {
    toast("Storage full • download your look before leaving");
  }
}
let cat: Category = "Lips",
  p = "Lipstick",
  intensity = 80,
  size = 40,
  erase = false,
  before = false,
  redo: Stroke[] = [],
  live: Stroke | undefined,
  cache = layers(save.actions, save.model);
const selected: Record<string, number> = {
  Lipstick: 5,
  Gloss: 1,
  Liner: 5,
  Blush: 4,
  Shadow: 5,
  Base: save.model ? 4 : 1,
  Conceal: save.model ? 3 : 0,
};
const shade = () => selected[p] || 0;
const style = (key: string) =>
  save.actions.findLast((a) => a.product === key)?.style || 0;
let audio: AudioContext, timeout: number;
function ding(freq = 660) {
  if (!save.sound) return;
  audio ??= new AudioContext();
  const o = audio.createOscillator(),
    g = audio.createGain();
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.055, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.22);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + 0.24);
}
function toast(t: string) {
  $("output").innerText = t;
  $("output").hidden = false;
  clearTimeout(timeout);
  timeout = window.setTimeout(() => ($("output").hidden = true), 2450);
}
const phone = matchMedia(
  "(max-width: 767px), (pointer: coarse) and (max-height: 540px)",
);
phone.onchange = () => {
  erase = false;
  ui();
  draw();
};
function draw(blink = false) {
  board.dataset.cut = String(save.model + (before ? 0 : style("Style") * 2));
  const image = portrait(save.model + (before ? 0 : style("Style") * 2));
  $("main").style.setProperty("--scene", "url(" + image.src + ")");
  if (before) render(c, save.model, []);
  else render(c, save.model, save.actions, cache, live, blink);
}
function change() {
  cache = layers(save.actions, save.model);
  before = false;
  persist();
  ui();
  draw();
}
function add(a: Stroke) {
  save.actions.push(a);
  redo = [];
  change();
}
function options() {
  return p === "Style"
    ? [save.model ? "Curls" : "Waves", save.model ? "Bob" : "Updo"]
    : ["None", "Silk Bow", "Star Clip"];
}
const premium = (name: string) =>
  ["Glitter", "Star Clip", "Lavender Suite"].includes(name) &&
  !save.unlocks.includes(name);
function ui() {
  $("main").className = save.salon ? "lavender" : "";
  $("#mode").innerHTML =
    icon("Gamepad2") + modes[save.mode] + icon("ChevronDown");
  $("header").innerHTML =
    button("shop", pic(13) + save.coins + " ＋", "shell money", "Coins") +
    button("shop", icon("ShoppingBag"), "shell", "Shop") +
    button(
      "sound",
      icon(save.sound ? "Volume2" : "VolumeX"),
      "shell",
      "Sound",
    ) +
    button("settings", icon("Settings"), "shell", "Settings");
  $("nav").innerHTML = Object.keys(groups)
    .map((g, i) => button("cat-" + g, pic(i) + g, cat === g ? "active" : ""))
    .join("");
  board.ariaLabel = phone.matches ? "Makeup preview" : "Drag to apply makeup";
  const applied = save.actions.findLast((a) => a.product === p);
  if (phone.matches && applied?.replace && !applied.erase && colors[p]) {
    selected[p] = colors[p].indexOf(applied.color.slice(1));
    intensity = Math.round(applied.power * 100);
  }
  const tabs = groups[cat]
    .map((t) =>
      button(
        "tool-" + t,
        pic(productIcons[t]) + t + (premium(t) ? icon("Lock") : ""),
        p === t ? "active" : "",
      ),
    )
    .join("");
  const list = colors[p];
  const label =
    cat === "Lips"
      ? names[shade()]
      : list?.length === 1
        ? phone.matches
          ? "Tap to apply"
          : p === "Cleanse"
            ? "Sweep over the face"
            : "Massage into skin"
        : p + " " + (shade() + 1);
  $("aside").innerHTML =
    `<h1>${cat}</h1><div class="tabs">${tabs}</div>` +
    (list
      ? `<section class="${cat === "Lips" ? "lips" : ""}">${list.map((v, i) => button("color-" + i, '<span style="--color:#' + v + '">' + (cat === "Lips" ? pic(12) : "") + "</span>", shade() === i && (!phone.matches || (applied && !applied.erase)) ? "chosen" : "", cat === "Lips" ? names[i] : p + " " + (i + 1))).join("")}</section><b>${label}</b>` +
        (phone.matches ? ["Intensity"] : ["Intensity", "Size"])
          .map(
            (t, i) =>
              `<label>${t}<input type="range" aria-label="${t}" style="background-size:${i ? size : intensity}% 100%" min="5" max="100" value="${i ? size : intensity}"><small>${i ? size : intensity}%</small></label>`,
          )
          .join("")
      : '<div class="choices">' +
        options()
          .map((v, i) =>
            button(
              "style-" + i,
              (p === "Style"
                ? '<img src="' + portrait(save.model + i * 2).src + '">'
                : i
                  ? pic(i === 1 ? 5 : 15)
                  : "") +
                v +
                (premium(v) ? icon("Lock") : ""),
              style(p) === i ? "active" : "",
            ),
          )
          .join("") +
        "</div>");
  $("footer").innerHTML = (
    ["Undo2", "Redo2", "Eraser", "RotateCw", "Columns2"] as const
  )
    .map((k, i) => {
      const t = ["Undo", "Redo", "Eraser", "Reset", "Compare"][i];
      return button(
        t,
        icon(k) + (phone.matches && i === 2 ? "Remove" : t),
        (i === 2 && erase) || (i === 4 && before) ? "active" : "",
      );
    })
    .join("");
  $("#brief").hidden = !save.mode;
  $("#brief").textContent = "✦ " + jobs[save.job][0] + " • View goal";
}
function fullShade(remove = false): Stroke {
  return {
    product: p,
    color: "#" + colors[p][shade()],
    power: intensity / 100,
    replace: true,
    erase: remove,
    r: 850,
    points: [[750, 355]],
  };
}
function selectShade() {
  if (phone.matches) add(fullShade());
  else choose(p);
}
document.onchange = (e) => {
  if (
    phone.matches &&
    (e.target as HTMLInputElement).type === "range" &&
    colors[p]
  )
    add(fullShade());
};
document.oninput = (e) => {
  const el = e.target as HTMLInputElement;
  if (el.type !== "range") return;
  if (el.ariaLabel === "Size") size = +el.value;
  else intensity = +el.value;
  if (phone.matches && colors[p]) {
    before = false;
    render(c, save.model, [...save.actions, fullShade()]);
  }
  el.style.backgroundSize = el.value + "% 100%";
  el.nextElementSibling!.textContent = el.value + "%";
};
function modal(title: string, body: string) {
  dialog.innerHTML =
    button("close", icon("X"), "close", "Close") +
    "<h2>" +
    title +
    "</h2>" +
    body;
  if (!dialog.open) dialog.showModal();
}
function menu() {
  modal(
    "Glow Studio",
    "<p>Choose your mode</p>" +
      modes
        .map((t, i) =>
          button(
            "mode-" + i,
            t + (i === 3 ? " • Level " + (save.level + 1) : ""),
            save.mode === i ? "active" : "",
          ),
        )
        .join("") +
      (save.mode
        ? ""
        : '<p>Choose your model</p><div class="choices">' +
          ["Mia", "Zoe"]
            .map((t, i) =>
              button(
                "model-" + i,
                '<img src="' + portrait(i).src + '">' + t,
                save.model === i ? "active" : "",
              ),
            )
            .join("") +
          "</div>") +
      button("help", "How to play"),
  );
}
const requests = () =>
  ["Lipstick", "Shadow", "Blush"].map((product, i) => ({
    product,
    index: Number(jobs[save.job][i + 1]),
  }));
async function brief() {
  if (save.mode === 2)
    await portrait(save.model)
      .decode()
      .catch(() => {});
  const preview = surface(1586, 1190);
  const goal = requests().map(({ product, index }) => ({
    product,
    color: "#" + colors[product][index],
    power: 0.85,
    r: 500,
    points: [[750, 355] as Point],
  }));
  render(preview, save.model, goal);
  modal(
    jobs[save.job][0],
    (save.mode === 2
      ? '<p>Match this look from memory.</p><img class="reference" src="' +
        preview.canvas.toDataURL("image/jpeg") +
        '">'
      : "<p>" +
        ["Mia", "Zoe"][save.model] +
        " would love these shades. Tap one to select it.</p>" +
        requests()
          .map(({ product, index }) =>
            button(
              "goal-" + product,
              '<em style="background:#' +
                colors[product][index] +
                '"></em>' +
                product +
                " • " +
                (product === "Lipstick" ? names[index] : index + 1),
            ),
          )
          .join("")) +
      "<p>Cover the lips, both lids and cheeks. Score 75% to " +
      (save.mode === 3 ? "advance." : "earn coins.") +
      "</p>" +
      button("close", "Start styling", "pink"),
  );
}
async function finish() {
  await portrait(save.model + style("Style") * 2)
    .decode()
    .catch(() => {});
  before = false;
  draw();
  ui();
  const score = Math.round(
    (requests().reduce(
      (n, { product, index }) =>
        n +
        coverage(
          cache.get(product),
          product,
          save.model,
          colors[product][index],
        ),
      0,
    ) *
      100) /
      3,
  );
  const win = save.mode > 0 && score >= 75;
  let prize = "";
  if (win && !save.claimed) {
    save.claimed = true;
    const pay = save.mode * 100;
    save.coins += pay;
    if (save.mode === 3) save.level++;
    prize = " • +" + pay + " coins";
    persist();
    ui();
    ding(980);
  }
  modal(
    save.mode ? score + "% match" + prize : "Your look",
    '<div class="results"><figure><img src="' +
      portrait(save.model).src +
      '">Before</figure><figure><img src="' +
      board.toDataURL("image/jpeg", 0.94) +
      '">After</figure></div>' +
      (save.mode && !win ? "<p>Reach 75% to complete this look.</p>" : "") +
      button("download", "Download PNG", "pink") +
      button("close", "Keep styling") +
      (save.mode
        ? button("brief", "View goal") +
          button(
            "next",
            save.mode === 3 && !save.claimed ? "Retry level" : "Next look",
          )
        : button("menu", "Main menu")),
  );
}
const items = ["Glitter", "Star Clip", "Lavender Suite"];
function shop() {
  modal(
    "Beauty shop",
    "<p>" +
      save.coins +
      " coins • Earn more by completing requests</p>" +
      items
        .map((t, i) =>
          button(
            "buy-" + i,
            t +
              " • " +
              (premium(t)
                ? (i + 1) * 150 + " coins"
                : i === 2
                  ? save.salon
                    ? "Restore pink"
                    : "Use lavender"
                  : "Owned"),
          ),
        )
        .join(""),
  );
}
function choose(t: string) {
  p = t;
  erase = before = false;
  ui();
  draw();
}
function start(mode: number, model: number, job: number) {
  save.mode = mode;
  save.model = model;
  save.job = job;
  save.actions = [];
  save.claimed = false;
  redo = [];
  cat = "Lips";
  p = "Lipstick";
  erase = false;
  selected.Base = model ? 4 : 1;
  selected.Conceal = model ? 3 : 0;
  change();
  if (mode) brief();
}
let pending: () => void;
function confirmNew(fn: () => void) {
  if (!save.actions.length) return fn();
  pending = fn;
  modal(
    "Start fresh?",
    "<p>This clears your current look.</p>" +
      button("yes", "Start fresh", "pink") +
      button("close", "Cancel"),
  );
}
document.onclick = (e) => {
  const id = (e.target as HTMLElement).closest("button")?.dataset.do;
  if (!id || live) return;
  const [a, v] = id.split("-"),
    i = Number(v);
  dialog.close();
  ding();
  switch (a) {
    case "menu":
      menu();
      break;
    case "mode":
      if (i === save.mode) {
        if (i) brief();
        break;
      }
      confirmNew(() =>
        start(
          i,
          i === 3 ? save.level % 2 : save.model,
          i === 3 ? save.level % jobs.length : i === 2 ? 2 : 0,
        ),
      );
      break;
    case "next":
      start(
        save.mode,
        1 - save.model,
        save.mode === 3
          ? save.level % jobs.length
          : (save.job + 1) % jobs.length,
      );
      break;
    case "yes":
      pending();
      break;
    case "model":
      if (i !== save.model) confirmNew(() => start(0, i, 0));
      break;
    case "settings":
      modal(
        "Settings",
        button("sound", "Sound • " + (save.sound ? "On" : "Off")) +
          button(
            "motion",
            "Blink animation • " + (save.motion ? "On" : "Off"),
          ) +
          button("menu", "Modes & models") +
          button("help", "How to play"),
      );
      break;
    case "sound":
      save.sound = !save.sound;
      if (save.sound) ding();
      break;
    case "motion":
      save.motion = !save.motion;
      break;
    case "help":
      modal(
        "How to play",
        (phone.matches
          ? "<p>Tap a shade to apply it. Adjust intensity or tap Remove to clear that product.</p>"
          : "<p>Choose a product and shade. Drag over the face to apply it. Repeat for more color. Eraser removes only the current product.</p>") +
          "<p>Tap Compare to switch between the original and your look. Use Hair and Extras for finishing touches.</p><p>Open the mode menu to meet clients, match a reference or build your career.</p>" +
          button("close", "Let’s play", "pink"),
      );
      break;
    case "shop":
      shop();
      break;
    case "buy":
      if (premium(items[i])) {
        if (save.coins < (i + 1) * 150) {
          shop();
          dialog.insertAdjacentHTML(
            "beforeend",
            "<p>Complete more requests to earn coins.</p>",
          );
          break;
        }
        save.coins -= (i + 1) * 150;
        save.unlocks.push(items[i]);
      }
      if (i === 2) save.salon = 1 - save.salon;
      shop();
      break;
    case "brief":
      brief();
      break;
    case "goal":
      cat = v === "Lipstick" ? "Lips" : v === "Shadow" ? "Eyes" : "Face";
      selected[v] = requests().find((r) => r.product === v)!.index;
      p = v;
      selectShade();
      break;
    case "cat":
      cat = v as Category;
      choose(groups[cat][0]);
      break;
    case "tool":
      if (premium(v)) shop();
      else if (phone.matches && colors[v]?.length === 1) {
        p = v;
        selectShade();
      } else choose(v);
      break;
    case "color":
      selected[p] = i;
      selectShade();
      break;
    case "style":
      if (premium(options()[i])) shop();
      else add({ product: p, style: i, r: 0, power: 0, color: "", points: [] });
      break;
    case "Undo":
      if (save.actions.length) {
        redo.push(save.actions.pop()!);
        change();
      }
      break;
    case "Redo":
      if (redo.length) {
        save.actions.push(redo.pop()!);
        change();
      }
      break;
    case "Reset":
      confirmNew(() => {
        save.actions = [];
        redo = [];
        change();
      });
      break;
    case "Compare":
      before = !before;
      draw();
      toast(before ? "Before • tap Compare to return" : "After");
      break;
    case "Eraser":
      if (colors[p]) {
        if (phone.matches) {
          add(fullShade(true));
          break;
        }
        erase = !erase;
        before = false;
        draw();
        toast((erase ? "Erasing " : "Applying ") + p);
      } else toast("Choose a makeup product first");
      break;
    case "finish":
      finish();
      break;
    case "download": {
      const link = document.createElement("a");
      link.href = board.toDataURL();
      link.download = "Glow-Studio.png";
      link.click();
      break;
    }
  }
  persist();
  ui();
};
function point(e: PointerEvent): Point {
  const rect = board.getBoundingClientRect();
  return [
    Math.round(((e.clientX - rect.left) * 1586) / rect.width),
    Math.round(((e.clientY - rect.top) * 1190) / rect.height) -
      offsets[save.model + style("Style") * 2],
  ];
}
const radius = () =>
  Math.round(9 + size * (cat === "Skin" ? 1.45 : cat === "Face" ? 0.96 : 0.58));
let pointer = -1;
board.onpointerdown = (e) => {
  if (phone.matches || live || !colors[p] || e.button !== 0) return;
  before = false;
  pointer = e.pointerId;
  board.setPointerCapture(pointer);
  live = {
    product: p,
    points: [point(e)],
    color: "#" + colors[p][shade()],
    erase,
    power: intensity / 100,
    r: radius(),
  };
  draw();
};
board.onpointermove = (e) => {
  const cursor = $("#cursor"),
    d = (radius() * board.clientWidth) / 793;
  cursor.style.cssText =
    "display:" +
    (!phone.matches && colors[p] && e.pointerType !== "touch"
      ? "block"
      : "none") +
    ";left:" +
    e.clientX +
    "px;top:" +
    e.clientY +
    "px;width:" +
    d +
    "px;height:" +
    d +
    "px";
  if (!live || pointer !== e.pointerId) return;
  live.points.push(point(e));
  draw();
};
board.onpointerleave = () => ($("#cursor").style.display = "none");
board.onlostpointercapture = (e) => {
  if (!live || pointer !== e.pointerId) return;
  const s = live;
  live = undefined;
  add(s);
  ding(450);
};
async function boot() {
  for (const im of portraits) {
    im.onload = () => draw();
    im.onerror = () => toast("Artwork unavailable. Please reload.");
  }
  const first = portrait(save.model + style("Style") * 2);
  if (style("Style")) portrait(save.model);
  portrait(4);
  await first.decode().catch(() => {});
  $("#loading").remove();
  $("main").inert = false;
  ui();
  draw();
  setInterval(() => {
    if (!save.motion || live || dialog.open || document.hidden || before)
      return;
    draw(true);
    setTimeout(() => draw(), 120);
  }, 6300);
}
boot();
