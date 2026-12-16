/**
 * Orquestração da interface: catálogo, busca, filtros, jornada olfativa,
 * vídeos, navegação e microinterações. Todo conteúdo dinâmico é inserido
 * via textContent / createElement — nunca innerHTML com dados externos.
 */
import { CONFIG } from "./config.js";
import { loadCatalog, loadDesapegos } from "./data.js";
import { FEATURED_VIDEOS } from "./videos.js";
import { initJourney } from "./journey.js";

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
  $("#channel-link").href = CONFIG.youtube.channelUrl;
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
    if (e.target.matches("a")) closeMenu();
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

/* ── Visual editorial por perfume ─────────────────────────── */

/** Gradiente mineral determinístico por marca — discreto, nunca chamativo. */
const BRAND_TONES = [
  ["#ece5d8", "#dfd4bf"], // areia
  ["#e9e4dd", "#d8d0c4"], // pedra
  ["#eae3d9", "#d9c9b2"], // âmbar claro
  ["#e6e4e0", "#d2cfc9"], // grafite claro
  ["#ece7dc", "#ddd2bd"], // marfim
  ["#e8e2da", "#d5c8b8"], // castanho suave
];

function toneFor(text) {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)) % 997;
  return BRAND_TONES[h % BRAND_TONES.length];
}

/**
 * Visual do perfume: a foto oficial quando existe; caso contrário, um
 * fundo mineral com a inicial da marca (nunca uma imagem de outro produto).
 */
function buildVisual(perfume, className, { eager = false } = {}) {
  const visual = document.createElement("div");
  visual.className = className;

  if (perfume.image) {
    const img = document.createElement("img");
    img.className = "perfume-photo";
    img.src = perfume.image;
    img.alt = `${perfume.brand} ${perfume.name}`;
    img.loading = eager ? "eager" : "lazy";
    img.decoding = "async";
    img.width = 900;
    img.height = 900;
    // Se a foto falhar, cai para o fundo mineral em vez de deixar um vazio.
    img.addEventListener("error", () => {
      img.remove();
      visual.appendChild(buildInitial(perfume));
      applyTone(visual, perfume);
    });
    visual.appendChild(img);
    return visual;
  }

  applyTone(visual, perfume);
  visual.appendChild(buildInitial(perfume));
  return visual;
}

function applyTone(visual, perfume) {
  const [a, b] = toneFor(perfume.brand || perfume.name);
  visual.style.background = `linear-gradient(150deg, ${a}, ${b})`;
}

function buildInitial(perfume) {
  const initial = document.createElement("span");
  initial.className = "perfume-initial";
  initial.setAttribute("aria-hidden", "true");
  initial.textContent = (perfume.brand || perfume.name).charAt(0).toUpperCase();
  return initial;
}

/* ── Catálogo ─────────────────────────────────────────────── */

const state = {
  perfumes: [],
  query: "",
  brand: "",
  family: "",
  price: "",
};

function metaLine(p) {
  return [p.volume, p.concentration, p.isTester ? "Tester" : null, p.noBox ? "Sem caixa" : null, p.observation]
    .filter(Boolean)
    .join(" · ");
}

function buildCard(perfume, index) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "perfume-card reveal";
  card.style.setProperty("--reveal-delay", `${Math.min(index % 6, 4) * 0.06}s`);
  card.setAttribute(
    "aria-label",
    `Ver detalhes de ${perfume.fullName}`
  );

  // As primeiras imagens carregam de imediato; o resto sob demanda.
  const visual = buildVisual(perfume, "perfume-visual", { eager: index < 4 });
  if (perfume.status) {
    const badge = document.createElement("span");
    badge.className = "perfume-status";
    badge.textContent = perfume.status;
    visual.appendChild(badge);
  }
  card.appendChild(visual);

  const info = document.createElement("div");
  info.className = "perfume-info";

  const brand = document.createElement("span");
  brand.className = "perfume-brand";
  brand.textContent = perfume.brand;

  const name = document.createElement("span");
  name.className = "perfume-name";
  name.textContent = perfume.name;

  const meta = document.createElement("span");
  meta.className = "perfume-meta";
  meta.textContent = metaLine(perfume);

  info.append(brand, name, meta);

  // Resumo olfativo: só aparece quando a marca divulga a família.
  if (perfume.family) {
    const family = document.createElement("span");
    family.className = "perfume-family";
    family.textContent = perfume.family;
    info.appendChild(family);
  }

  const price = document.createElement("span");
  price.className = "perfume-price";
  price.textContent = perfume.priceFormatted ?? "";
  const priceNote = document.createElement("small");
  priceNote.textContent = "à vista · PIX ou TED";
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

function applyFilters() {
  const q = state.query.trim().toLowerCase();
  return state.perfumes.filter((p) => {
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
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (state.brand && p.brand !== state.brand) return false;
    if (state.family && p.family !== state.family) return false;
    if (state.price) {
      const [min, max] = state.price.split("-").map(Number);
      if (p.price === undefined || p.price < min || p.price >= max) return false;
    }
    return true;
  });
}

function renderCatalog() {
  const grid = $("#catalog-grid");
  const empty = $("#catalog-empty");
  const count = $("#catalog-count");
  const results = applyFilters();
  journey.setResults(results);

  grid.replaceChildren(...results.map((p, i) => buildCard(p, i)));
  observeReveals(grid);

  const filtering = state.query || state.brand || state.family || state.price;
  empty.hidden = results.length > 0;
  grid.hidden = results.length === 0;
  $("#filter-clear").hidden = !filtering;

  count.textContent =
    results.length === 0
      ? ""
      : filtering
        ? `${results.length} de ${state.perfumes.length} fragrâncias`
        : `${state.perfumes.length} fragrâncias a pronta entrega`;
}

function initCatalogTools() {
  const search = $("#search-input");
  const brandSel = $("#filter-brand");
  const familySel = $("#filter-family");
  const priceSel = $("#filter-price");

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
    state.query = state.brand = state.family = state.price = "";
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
    [...new Set(state.perfumes.map((p) => p[key]).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "pt-BR")
    );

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
    console.error("Catálogo indisponível.", err);
    grid.replaceChildren();
    const msg = document.createElement("p");
    msg.className = "catalog-note";
    msg.textContent =
      "Não foi possível carregar o catálogo agora. Chame no WhatsApp para ver os perfumes disponíveis.";
    grid.append(msg);
    return;
  }
  state.perfumes = perfumes;
  populateFilters();
  renderCatalog();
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
  FEATURED_VIDEOS.forEach((video, i) => {
    // aceita somente IDs válidos do YouTube — proteção contra dados malformados
    if (!/^[\w-]{11}$/.test(video.id)) return;

    const card = document.createElement("a");
    card.className = "video-card reveal";
    card.style.setProperty("--reveal-delay", `${(i % 3) * 0.08}s`);
    card.href = `https://www.youtube.com/watch?v=${video.id}`;
    card.target = "_blank";
    card.rel = "noopener noreferrer";

    const thumb = document.createElement("div");
    thumb.className = "video-thumb";
    const img = document.createElement("img");
    img.src = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 480;
    img.height = 270;
    const play = document.createElement("span");
    play.className = "video-play";
    play.setAttribute("aria-hidden", "true");
    play.innerHTML =
      '<svg viewBox="0 0 12 14"><path d="M0 0l12 7-12 7z" fill="#17161a"/></svg>';
    thumb.append(img, play);

    const info = document.createElement("div");
    info.className = "video-info";
    const cat = document.createElement("span");
    cat.className = "video-category";
    cat.textContent = video.category;
    const title = document.createElement("h3");
    title.className = "video-title";
    title.textContent = video.title;
    const desc = document.createElement("p");
    desc.className = "video-desc";
    desc.textContent = video.description;
    info.append(cat, title, desc);

    card.append(thumb, info);
    grid.appendChild(card);
  });
}

/* ── Desapegos (acervo pessoal, frascos usados) ───────────── */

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

  const price = document.createElement("span");
  price.className = "desapego-price";
  price.textContent = item.priceFormatted;

  const link = document.createElement("a");
  link.className = "desapego-link";
  link.href = waUrl(CONFIG.whatsapp.desapegoMessage.replace("[NOME]", item.fullName));
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Tenho interesse";
  link.setAttribute("aria-label", `Tenho interesse em ${item.fullName}`);

  row.append(text, price, link);
  return row;
}

function renderDesapegos() {
  const list = $("#desapegos-list");
  const q = desapegos.query.trim().toLowerCase();
  const inTab = desapegos.items.filter((i) => i.category === desapegos.tab);
  const results = inTab.filter(
    (i) =>
      (!desapegos.brand || i.brand === desapegos.brand) &&
      (!q || `${i.brand} ${i.name} ${i.concentration ?? ""}`.toLowerCase().includes(q))
  );

  const groups = new Map();
  for (const item of [...results].sort((a, b) =>
    a.brand.localeCompare(b.brand, "pt-BR") || a.name.localeCompare(b.name, "pt-BR")
  )) {
    if (!groups.has(item.brand)) groups.set(item.brand, []);
    groups.get(item.brand).push(item);
  }

  list.replaceChildren(
    ...[...groups].map(([brand, items]) => {
      const group = document.createElement("section");
      group.className = "desapego-group";
      const title = document.createElement("h3");
      title.className = "perfume-brand desapego-brand";
      title.textContent = brand;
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
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));
  sel.replaceChildren(new Option("Todas", ""), ...brands.map((b) => new Option(b, b)));
}

async function initDesapegos() {
  const list = $("#desapegos-list");
  try {
    desapegos.items = await loadDesapegos();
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

/* ── Parallax sutil no hero ───────────────────────────────── */

function initHeroParallax() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const content = $(".hero-content");
  const glows = document.querySelectorAll(".hero-glow");
  let ticking = false;
  addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = Math.min(scrollY, innerHeight);
        content.style.transform = `translateY(${y * 0.18}px)`;
        content.style.opacity = String(Math.max(0, 1 - y / (innerHeight * 0.85)));
        glows.forEach((g, i) => {
          g.style.translate = `0 ${y * (i ? 0.06 : 0.1)}px`;
        });
        ticking = false;
      });
    },
    { passive: true }
  );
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
initHeroParallax();
observeReveals();
initCatalog();
initDesapegos();
