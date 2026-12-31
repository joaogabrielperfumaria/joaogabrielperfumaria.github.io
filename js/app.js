/**
 * Orquestração da interface: catálogo, busca, filtros, jornada olfativa,
 * vídeos, navegação e microinterações. Todo conteúdo dinâmico é inserido
 * via textContent / createElement — nunca innerHTML com dados externos.
 */
import { CONFIG } from "./config.js?v=desapegos2";
import { loadCatalog, loadDesapegos } from "./data.js?v=desapegos1";
import { FEATURED_VIDEOS } from "./videos.js?v=galeria";
import { initJourney } from "./journey.js?v=bo40b";
import { alcove, renderShowcase } from "./showcase.js?v=bo40b";

const $ = (sel, root = document) => root.querySelector(sel);

/* ── Links de contato ─────────────────────────────────────── */

function waUrl(message) {
  return `https://wa.me/${CONFIG.whatsapp.number}?text=${encodeURIComponent(message)}`;
}

function productMessage(perfume) {
  const nome = [perfume.brand, perfume.name].filter(Boolean).join(" ");
  return CONFIG.whatsapp.productMessage
    .replace("[NOME]", nome)
    .replace("[VOLUME]", perfume.volume ?? "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function wireStaticLinks() {
  const generic = waUrl(CONFIG.whatsapp.genericMessage);
  $("#contact-whatsapp").href = generic;
  $("#footer-whatsapp").href = generic;
  $("#shipping-cta").href = waUrl(
    "Olá! Gostaria de consultar as opções de envio disponíveis."
  );
  $("#channel-link").href = CONFIG.youtube.channelUrl + "/shorts";
  $("#footer-youtube").href = CONFIG.youtube.channelUrl;
  $("#simulator-link").href = CONFIG.simulator.url;
}

/* ── Header e navegação mobile ────────────────────────────── */

function initHeader() {
  const header = $("#site-header");
  const toggle = $("#nav-toggle");
  const menu = $("#nav-menu");

  const onScroll = () => header.classList.toggle("is-scrolled", scrollY > 24);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const closeMenu = () => {
    toggle.setAttribute("aria-expanded", "false");
    menu.classList.remove("is-open");
  };
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    menu.classList.toggle("is-open", !open);
  });
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) closeMenu();
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });
}

/* ── Revelação por scroll ─────────────────────────────────── */

const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
);

function observeReveals(root = document) {
  root.querySelectorAll(".reveal:not(.is-visible)").forEach((el) => {
    // Elementos já em viewport entram imediatamente (com a transição),
    // sem depender do timing do IntersectionObserver.
    if (el.getBoundingClientRect().top < innerHeight * 0.95) {
      setTimeout(() => el.classList.add("is-visible"), 60);
    } else {
      revealObserver.observe(el);
    }
  });
}

// Para fotos futuras sem contorno, mantenha a imagem inteira.
function buildVisual(perfume) {
  const visual = document.createElement("span");
  visual.className = "still";
  const initial = () => { visual.textContent = (perfume.brand || perfume.name).charAt(0); };
  if (perfume.image) {
    const img = new Image(900, 900);
    img.alt = perfume.fullName;
    img.src = perfume.image;
    img.addEventListener("error", initial);
    visual.append(img);
  } else initial();
  return visual;
}

/* ── Catálogo ─────────────────────────────────────────────── */

const alphabet = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

function byBrandAndName(a, b) {
  return alphabet.compare(a.brand, b.brand) || alphabet.compare(a.name, b.name)
    || alphabet.compare(a.volume ?? "", b.volume ?? "");
}

const state = {
  perfumes: [],
  query: "",
  brand: "",
  family: "",
  price: "",
  sort: "",
};

function metaLine(p) {
  return [p.volume, p.concentration, p.isTester ? "Tester" : null, p.noBox ? "Sem caixa" : null, p.observation]
    .filter(Boolean)
    .join(" · ");
}

function buildCard(perfume, index) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "perfume-card";
  card.setAttribute("aria-label", `Ver detalhes de ${perfume.fullName}, ${perfume.priceFormatted} à vista`);
  const visual = alcove(perfume, "catalog-" + index, () => buildVisual(perfume));
  if (perfume.status) {
    const badge = document.createElement("span");
    badge.className = "perfume-status";
    badge.textContent = perfume.status;
    visual.appendChild(badge);
  }
  card.appendChild(visual);

  const info = document.createElement("span");
  info.className = "perfume-info";

  const brand = document.createElement("span");
  brand.className = "perfume-brand";
  brand.textContent = perfume.brand;

  const name = document.createElement("span");
  name.className = "perfume-name";
  name.textContent = perfume.name;

  const meta = document.createElement("span");
  meta.className = "perfume-meta";
  meta.textContent = [metaLine(perfume), perfume.family, perfume.contents ? "Kit" : ""].filter(Boolean).join(" · ");
  info.append(brand, name, meta);

  const price = document.createElement("span");
  price.className = "perfume-price";
  price.textContent = perfume.priceFormatted ?? "";
  const priceNote = document.createElement("small");
  priceNote.textContent = " à vista";
  price.appendChild(priceNote);

  info.appendChild(price);
  card.appendChild(info);

  card.setAttribute("aria-haspopup", "dialog");
  card.addEventListener("click", () => journey.open(index));
  return card;
}

function renderSkeletons(grid, count = 8) {
  grid.replaceChildren();
  for (let i = 0; i < count; i++) {
    const sk = document.createElement("div");
    sk.className = "skeleton-card";
    sk.setAttribute("aria-hidden", "true");
    sk.innerHTML =
      '<div class="skeleton-block skeleton-visual"></div>' +
      '<div class="skeleton-block skeleton-line"></div>' +
      '<div class="skeleton-block skeleton-line"></div>';
    grid.appendChild(sk);
  }
}

function normalizeSearch(text) {
  return text.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

function applyFilters() {
  const q = normalizeSearch(state.query);
  const results = state.perfumes.filter((p) => {
    if (q) {
      // A busca alcança também família olfativa e notas da pirâmide.
      const notes = p.notes
        ? [...(p.notes.top ?? []), ...(p.notes.heart ?? []), ...(p.notes.base ?? [])]
        : (p.mainNotes ?? []);
      const haystack = [
        p.brand,
        p.name,
        p.concentration,
        p.volume,
        p.family,
        ...notes,
        ...(p.contents ?? []),
      ].filter(Boolean).join(" ");
      if (!normalizeSearch(haystack).includes(q)) return false;
    }
    if (state.brand && p.brand !== state.brand) return false;
    if (state.family && p.family !== state.family) return false;
    if (state.price) {
      const [min, max] = state.price.split("-").map(Number);
      if (p.price === undefined || (min && p.price <= min) || p.price > max) return false;
    }
    return true;
  });
  if (state.sort === "asc") results.sort((a, b) => a.price - b.price);
  if (state.sort === "desc") results.sort((a, b) => b.price - a.price);
  if (state.sort === "name") results.sort((a, b) => alphabet.compare(a.name, b.name));
  return results;
}

// A busca e a jornada percorrem a seleção inteira. Só as fotos visíveis
// e as solicitadas em "Ver mais" entram no DOM.
function renderCatalog() {
  const grid = $("#catalog-grid");
  const empty = $("#catalog-empty");
  const count = $("#catalog-count");
  const results = applyFilters();
  journey.setResults(results);
  const summary = $(".catalog-summary");
  if (grid.querySelector(".perfume-card") && summary.getBoundingClientRect().top < 0) {
    summary.scrollIntoView({ behavior: "instant", block: "start" });
  }

  grid.replaceChildren();
  const groupSize = 12;
  const more = $("#load-more");
  const all = $("#show-all");
  function append(count, focus = false) {
    const start = grid.childElementCount;
    const batch = results.slice(start, start + count);
    grid.append(...batch.map((p, i) => buildCard(p, start + i)));
    const shown = grid.childElementCount;
    $("#showing").textContent = `${shown} de ${results.length}`;
    $("#browse").hidden = shown === results.length;
    all.hidden = results.length - shown <= groupSize;
    if (focus && batch.length) {
      const first = grid.children[start];
      first.focus({ preventScroll: true });
      first.scrollIntoView({ block: "start" });
    }
  }
  more.onclick = () => append(groupSize, true);
  all.onclick = () => append(results.length, true);
  append(groupSize);

  const filtering = state.query || state.brand || state.family || state.price;
  empty.hidden = results.length > 0;
  grid.hidden = results.length === 0;
  $("#filter-clear").hidden = !filtering && !state.sort;
  const n = [state.brand, state.family, state.price, state.sort].filter(Boolean).length;
  $("#toggle-filters span").textContent = n || "";

  count.textContent =
    filtering ? `${results.length} de ${state.perfumes.length}` : `${state.perfumes.length} disponíveis`;
}

function initCatalogTools() {
  const search = $("#search-input");
  const brandSel = $("#filter-brand");
  const familySel = $("#filter-family");
  const priceSel = $("#filter-price");
  const sort = $("#sort");
  const toggle = $("#toggle-filters");
  const collapse = () => toggle.setAttribute("aria-expanded", "false");
  toggle.onclick = () => toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
  $("#filters").addEventListener("keydown", (event) => {
    if (event.key === "Escape") { collapse(); toggle.focus(); }
  });
  sort.onchange = () => { state.sort = sort.value; renderCatalog(); };

  let debounce;
  search.addEventListener("input", () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      state.query = search.value;
      renderCatalog();
    }, 120);
  });

  brandSel.addEventListener("change", () => {
    state.brand = brandSel.value;
    renderCatalog();
  });
  familySel.addEventListener("change", () => {
    state.family = familySel.value;
    renderCatalog();
  });
  priceSel.addEventListener("change", () => {
    state.price = priceSel.value;
    renderCatalog();
  });

  const clear = () => {
    clearTimeout(debounce);
    state.query = state.brand = state.family = state.price = state.sort = "";
    sort.value = "";
    collapse();
    search.value = "";
    brandSel.value = "";
    familySel.value = "";
    priceSel.value = "";
    renderCatalog();
  };
  $("#filter-clear").addEventListener("click", clear);
  $("#empty-clear").addEventListener("click", clear);
}

/** Popula os selects a partir dos dados reais — nada é fixo no HTML. */
function populateFilters() {
  const fill = (sel, values) => {
    for (const v of values) {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = v;
      sel.appendChild(opt);
    }
  };
  const unique = (key) =>
    [...new Set(state.perfumes.map((p) => p[key]).filter(Boolean))].sort(alphabet.compare);

  fill($("#filter-brand"), unique("brand"));

  const families = unique("family");
  const familyGroup = $("#filter-family").closest(".filter-group");
  // Sem famílias na base, o filtro simplesmente não existe.
  if (families.length) fill($("#filter-family"), families);
  else familyGroup.hidden = true;
}

async function initCatalog() {
  const grid = $("#catalog-grid");
  renderSkeletons(grid);
  let perfumes;
  try {
    ({ perfumes } = await loadCatalog());
  } catch (err) {
    $("#showcase").hidden = true;
    console.error("Catálogo indisponível.", err);
    grid.replaceChildren();
    const msg = document.createElement("p");
    msg.className = "catalog-note";
    msg.textContent =
      "Não foi possível carregar o catálogo agora. Chame no WhatsApp para ver os perfumes disponíveis.";
    grid.append(msg);
    return;
  }
  // Ordene antes de filtrar ou paginar para manter a sequência em toda a loja.
  state.perfumes = perfumes.sort(byBrandAndName);
  populateFilters();
  renderCatalog();
  renderShowcase(state.perfumes, journey.open, buildVisual);
  if (location.hash === "#jornada-olfativa" && perfumes.length) {
    $("#journey").addEventListener("close", () => {
      $("#jornada-olfativa").scrollIntoView({ behavior: "instant" });
      $("#start-journey").focus({ preventScroll: true });
    }, { once: true });
    journey.open(0);
  }
}

/* ── Vídeos ───────────────────────────────────────────────── */

function initVideos() {
  const grid = $("#videos-grid");
  FEATURED_VIDEOS.forEach((video) => {
    // aceita somente IDs válidos do YouTube — proteção contra dados malformados
    if (!/^[\w-]{11}$/.test(video.id)) return;

    const card = document.createElement("a");
    card.className = "video-card";
    card.href = `https://www.youtube.com/shorts/${video.id}`;
    card.target = "_blank";
    card.rel = "noopener noreferrer";

    const thumb = document.createElement("div");
    thumb.className = "video-thumb";
    const img = document.createElement("img");
    const base = `https://i.ytimg.com/vi/${video.id}/`;
    img.addEventListener("error", () => { img.src = base + "mqdefault.jpg"; }, { once: true });
    img.src = base + "hq720.jpg";
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 405;
    img.height = 720;
    const play = document.createElement("span");
    play.className = "video-play";
    play.setAttribute("aria-hidden", "true");
    play.innerHTML =
      '<svg viewBox="0 0 12 14"><path d="M0 0l12 7-12 7z" fill="#fff"/></svg>';
    thumb.append(img, play);

    const title = document.createElement("h3");
    title.className = "video-title";
    title.textContent = video.title;
    card.append(thumb, title);
    grid.appendChild(card);
  });
}

/* ── Desapegos (acervo pessoal) ──────────────────────────── */

const desapegos = { items: [], tab: "nicho", query: "", brand: "" };

function desapegoRow(item) {
  const row = document.createElement("li");
  row.className = "desapego-row";

  const text = document.createElement("div");
  text.className = "desapego-text";
  const name = document.createElement("span");
  name.className = "desapego-name";
  name.textContent = item.name;
  const meta = document.createElement("span");
  meta.className = "perfume-meta";
  meta.textContent = [item.concentration, item.volume].filter(Boolean).join(" · ");
  text.append(name, meta);
  if (item.remaining || item.observation) {
    const condition = document.createElement("span");
    condition.className = "perfume-meta";
    const level = item.remaining === "Cheio" ? "Frasco cheio" : item.remaining && `${item.remaining} restantes`;
    const photo = item.volumeByPhoto ? "Peça a foto pelo WhatsApp para conferir o volume." : "";
    const notes = [item.observation, photo].filter(Boolean).join(" ");
    condition.textContent = [level, notes].filter(Boolean).join(" · ");
    text.append(condition);
  }

  const price = document.createElement("span");
  price.className = "desapego-price";
  price.textContent = item.priceFormatted;

  const link = document.createElement("a");
  link.className = "desapego-link";
  const message = item.remaining
    ? CONFIG.whatsapp.desapegoDetailedMessage
    : CONFIG.whatsapp.desapegoMessage;
  const photoRequest = item.volumeByPhoto ? CONFIG.whatsapp.desapegoPhotoRequest : "";
  link.href = waUrl([message.replace("[NOME]", item.fullName), photoRequest].filter(Boolean).join(" "));
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Tenho interesse";
  link.setAttribute("aria-label", `Tenho interesse em ${item.fullName}`);

  row.append(text, price, link);
  return row;
}

function renderDesapegos() {
  const list = $("#desapegos-list");
  const q = normalizeSearch(desapegos.query);
  const inTab = desapegos.items.filter((i) => i.category === desapegos.tab);
  const results = inTab.filter(
    (i) =>
      (!desapegos.brand || i.brand === desapegos.brand) &&
      (!q || normalizeSearch(`${i.brand} ${i.name} ${i.concentration ?? ""}`).includes(q))
  );

  const groups = new Map();
  for (const item of results) {
    if (!groups.has(item.brand)) groups.set(item.brand, []);
    groups.get(item.brand).push(item);
  }

  list.replaceChildren(
    ...[...groups].map(([brand, items]) => {
      const group = document.createElement("details");
      group.open = !!(q || desapegos.brand);
      group.className = "desapego-group";
      const title = document.createElement("summary");
      title.className = "desapego-brand";
      const amount = document.createElement("span");
      amount.textContent = items.length;
      title.append(brand, amount);
      const ul = document.createElement("ul");
      ul.append(...items.map(desapegoRow));
      group.append(title, ul);
      return group;
    })
  );

  const filtering = desapegos.query || desapegos.brand;
  list.hidden = results.length === 0;
  $("#desapegos-empty").hidden = results.length > 0;
  $("#desapegos-clear").hidden = !filtering;
  $("#desapegos-count").textContent =
    results.length === 0
      ? ""
      : filtering
        ? `${results.length} de ${inTab.length} desapegos`
        : `${inTab.length} desapegos`;
}

function fillDesapegoBrands() {
  const sel = $("#desapegos-brand");
  const brands = [
    ...new Set(desapegos.items.filter((i) => i.category === desapegos.tab).map((i) => i.brand)),
  ].sort(alphabet.compare);
  sel.replaceChildren(new Option("Marca", ""), ...brands.map((b) => new Option(b, b)));
}

async function initDesapegos() {
  const list = $("#desapegos-list");
  try {
    desapegos.items = (await loadDesapegos()).sort(byBrandAndName);
  } catch (err) {
    console.error("Desapegos indisponíveis.", err);
    const msg = document.createElement("p");
    msg.className = "catalog-note";
    msg.textContent = "Não foi possível carregar os desapegos agora. Chame no WhatsApp para ver os disponíveis.";
    list.replaceChildren(msg);
    return;
  }

  const tabs = document.querySelectorAll(".desapegos-tab");
  for (const tab of tabs) {
    const n = desapegos.items.filter((i) => i.category === tab.dataset.tab).length;
    tab.querySelector("span").textContent = `(${n})`;
    tab.addEventListener("click", () => {
      desapegos.tab = tab.dataset.tab;
      desapegos.brand = "";
      tabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
      list.setAttribute("aria-labelledby", tab.id);
      fillDesapegoBrands();
      renderDesapegos();
    });
  }

  const search = $("#desapegos-search");
  const brandSel = $("#desapegos-brand");
  let debounce;
  search.addEventListener("input", () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      desapegos.query = search.value;
      renderDesapegos();
    }, 120);
  });
  brandSel.addEventListener("change", () => {
    desapegos.brand = brandSel.value;
    renderDesapegos();
  });
  const clear = () => {
    desapegos.query = desapegos.brand = "";
    search.value = "";
    brandSel.value = "";
    renderDesapegos();
  };
  $("#desapegos-clear").addEventListener("click", clear);
  $("#desapegos-empty-clear").addEventListener("click", clear);

  fillDesapegoBrands();
  renderDesapegos();
}

/* ── Bootstrap ────────────────────────────────────────────── */

wireStaticLinks();
initHeader();
const journey = initJourney({
  buildVisual, metaLine,
  interestUrl: (p) => waUrl(productMessage(p)),
  simulatorUrl: CONFIG.simulator.url,
});
initVideos();
initCatalogTools();
observeReveals();
// As duas listas empurram as seções abaixo quando substituem os espaços
// reservados. Reposicione a âncora de entrada só se a pessoa não navegou.
const initialAnchor = location.hash.slice(1);
const listsReady = Promise.all([initCatalog(), initDesapegos()]);
if (["catalogo", "curso", "desapegos", "videos", "pagamento", "entrega", "contato"].includes(initialAnchor)) {
  const interaction = new AbortController();
  for (const event of ["pointerdown", "wheel", "keydown", "hashchange"]) {
    addEventListener(event, () => interaction.abort(), { once: true, signal: interaction.signal });
  }
  listsReady.then(async () => {
    await document.fonts.ready;
    if (interaction.signal.aborted) return;
    interaction.abort();
    document.getElementById(initialAnchor).scrollIntoView({ behavior: "instant" });
  });
}
