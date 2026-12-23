import { bottleShape } from "./bottles.js";
import { stillShape } from "./still-shapes.js";

// Preferências de exposição, sem duplicar preço, foto ou disponibilidade.
const featured = [
  "amouage-line-618", "loumari-saja", "kilian-angel-s-share-paradis",
  "xerjoff-blue-hope", "house-of-bo-oro-verde",
  "hind-al-oud-pink-musk", "sospiro-dolce-melodia", "xerjoff-naxos",
  "mind-games-checkmate", "bdk-parfums-oud-abramad",
];

// Luz sobre a pedra, nunca sobre o vidro, a tampa ou o rótulo.
const lighting = new Map([
  ["amouage-line-618", 0], ["oud-abramad", -15], ["vanille-leather", -5],
  ["royal-sapphires-set", 172], ["leather-set", 1], ["woody-set", 18],
  ["cuir-de-cerise", -30], ["sambac-rouge", -33], ["mangostino", 78],
  ["patchouli-noir", 65], ["royal-princess-oud", -53], ["dandy-or-not-ga", 22],
  ["balade-sauvage", 4], ["purple-oud", -67], ["goldfield-banks-sunset-hour-dark-peach", -15],
  ["chantilly", 5], ["hind-al-oud-alifi", 28], ["hind-al-oud-patchouli", 10],
  ["hind-al-oud-pink-musk", -43], ["house-of-bo-cosmos", 8], ["house-of-bo-infinitoud", 2],
  ["house-of-bo-oro-verde", 60], ["initio-oud-for-grace", 12], ["kajal-homme-iii", -16],
  ["kilian-angel-s-share-paradis", 0], ["pink-milk", -77], ["summer-hammer", -17],
  ["loumari-maydan", 93], ["loumari-noble-cavale", 180], ["loumari-saja", -55],
  ["mind-games-arabian-mate", -8], ["mind-games-check-please", 152], ["checkmate", 174],
  ["grand-master", 162], ["kingside", -11], ["mind-games-knight-s-tour", 5],
  ["mind-games-queening", 186], ["mind-games-queenside", 0], ["the-forward", 153],
  ["narcotica-dulce-diablo", 13], ["black-afgano", 3], ["blamage", -8],
  ["duro", -3], ["sadonaso", -16], ["ormonde-jayne-arabesque", 202],
  ["boccanera", -43], ["brutus", -12], ["seminalis", 15],
  ["stercus", -15], ["terroni", -34], ["dalika", 81],
  ["elixir-damour", -37], ["zaya", 76], ["pernoire-amoral", 174],
  ["pernoire-kama", -24], ["pernoire-luvani", -9], ["pernoire-masar", 151],
  ["pernoire-naki", 4], ["pernoire-otimo", 185], ["pernoire-oudian", 8],
  ["pernoire-poka", -15], ["pernoire-tierra", -8], ["pernoire-vitias", 160],
  ["rosendo-mateu-5", 7], ["rosendo-mateu-5-elixir", 11], ["bombay-gourmand", -18],
  ["saaqi", 3], ["sospiro-dolce-melodia", -7], ["unique-e-luxury-aphrodisiac-touch", 8],
  ["unique-e-luxury-beril", 16], ["unique-e-luxury-chypre-toscano", 14], ["unique-e-luxury-crush-on-me", -45],
  ["unique-e-luxury-hidden-accords", 18], ["unique-e-luxury-izmir", 20], ["unique-e-luxury-kutay", 4],
  ["unique-e-luxury-mangonifiscent", 89], ["unique-e-luxury-ocean-the-rive", 193], ["xerjoff-40knots", 211],
  ["xerjoff-alexandria-ii", -25], ["avanguardia", 165], ["xerjoff-blue-hope", 175],
  ["xerjoff-ceylon", -23], ["xerjoff-cruz-del-sur-ii", 6], ["erba-gold", 12],
  ["fierezza", -13], ["gibeon", 9], ["louis-xv-rose", -26],
  ["naxos", 10], ["perseveranza", 45], ["torino21", 190],
  ["torino22", 197],
]);

export function lightAngle(p) {
  const file = p.image?.split("/").pop().replace(/\.webp$/, "");
  return lighting.get(file);
}

export function lightFor(p) {
  return (lightAngle(p) ?? 0) + "deg";
}

// O mesmo enquadramento para a abertura, o catálogo e as fotos sem tampa móvel.
export function displayPhoto(p, id, onError) {
  const shape = bottleShape(p.image) ?? stillShape(p.image);
  if (!shape) return null;
  const [top, , bottom, half, cap, body] = shape;
  const svg = document.getElementById("display-photo").content.firstElementChild.cloneNode(true);
  svg.setAttribute("viewBox", [60 - half, top, 2 * half, bottom - top].join(" "));
  svg.classList.toggle("case", !!p.contents);
  const mask = svg.querySelector("clipPath");
  mask.id = id + "-mask";
  mask.children[0].setAttribute("d", cap);
  mask.children[1].setAttribute("d", body);
  const photo = svg.querySelector("image");
  photo.id = id;
  photo.setAttribute("clip-path", "url(#" + mask.id + ")");
  photo.addEventListener("error", () => onError(svg), { once: true });
  photo.setAttribute("href", p.image);
  const reflection = svg.querySelector("use");
  reflection.setAttribute("href", "#" + id);
  reflection.setAttribute("transform", "translate(0 " + 2 * bottom + ") scale(1 -1)");
  return svg;
}

export function alcove(p, id, fallback) {
  const box = document.createElement("span");
  box.classList.add("alcove");
  box.style.setProperty("--light", lightFor(p));
  const photo = displayPhoto(p, id, svg => svg.replaceWith(fallback()));
  box.append(photo || fallback());
  return box;
}

// Intercala casas para que uma página não se limite a variações do mesmo frasco.
export function byHouse(perfumes) {
  const houses = new Map();
  for (const p of perfumes) {
    if (!houses.has(p.brand)) houses.set(p.brand, []);
    houses.get(p.brand).push(p);
  }
  const rows = [];
  for (const group of houses.values()) {
    group.forEach((p, i) => (rows[i] ??= []).push(p));
  }
  return rows.flat();
}

export function selectShowcase(perfumes) {
  const first = featured.map(slug => perfumes.find(p => p.slug === slug && !p.isTester && !p.noBox && bottleShape(p.image)));
  return [...new Set([...first.filter(Boolean), ...perfumes])];
}

export function renderShowcase(perfumes, open, fallback) {
  const shelf = document.getElementById("showcase");
  const controls = document.getElementById("shelf-controls");
  const items = selectShowcase(perfumes);
  const visible = Math.min(5, items.length);
  const pages = Math.ceil(items.length / visible);
  let page = 0;

  function show(step) {
    page = (page + step + pages) % pages;
    const start = page * visible;
    const buttons = Array.from({ length: visible }, (_, slot) => {
      const index = (start + slot) % items.length;
      const p = items[index];
      const button = document.createElement("button");
      button.className = "display-bottle";
      button.type = "button";
      button.setAttribute("aria-label", "Ver " + p.fullName + ", " + p.priceFormatted + " à vista");
      button.setAttribute("aria-haspopup", "dialog");
      const name = document.createElement("span");
      name.className = "label-name";
      name.textContent = p.name;
      const brand = document.createElement("span");
      brand.className = "label-brand";
      brand.textContent = p.brand;
      brand.dataset.price = p.priceFormatted + " à vista";
      button.append(alcove(p, "showcase-" + slot, () => fallback(p)), brand, name);
      button.addEventListener("click", () => open(index, items));
      return button;
    });
    shelf.replaceChildren(...buttons);
    if (step && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shelf.animate([{ opacity: .45, transform: "translateX(" + (step * 28) + "px)" },
        { opacity: 1, transform: "none" }], { duration: 450, easing: "ease-out" });
    }
    document.getElementById("shelf-page").textContent = String(page + 1).padStart(2, "0") + " / " + pages;
  }

  controls.hidden = pages <= 1;
  document.getElementById("shelf-previous").onclick = () => show(-1);
  document.getElementById("shelf-next").onclick = () => show(1);
  let startX;
  shelf.onpointerdown = event => { startX = event.isPrimary ? event.clientX : null; };
  shelf.onpointercancel = () => { startX = null; };
  shelf.onpointerup = event => {
    if (startX != null && pages > 1 && Math.abs(event.clientX - startX) > 50) {
      show(event.clientX < startX ? 1 : -1);
    }
    startX = null;
  };
  show(0);
}
