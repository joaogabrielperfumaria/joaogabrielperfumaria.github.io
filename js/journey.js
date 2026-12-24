import { impressionFor } from "./impressions.js";
import { ingredientIcon } from "./ingredients.js";
import { displayPhoto, lightFor } from "./showcase.js?v=bo40b";
import { bottleShape } from "./bottles.js?v=bo40b";

const $ = (selector, root = document) => root.querySelector(selector);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const phaseDuration = 4000;

function phases(p) {
  if (p.contents?.length) return [["Conteúdo do kit", p.contents]];
  if (p.mainNotes?.length) return [["Notas principais", p.mainNotes]];
  return [["Saída", p.notes?.top], ["Coração", p.notes?.heart], ["Fundo", p.notes?.base]]
    .filter(([, notes]) => notes?.length);
}

// A escala normaliza as fotos sem esticar o frasco. A válvula é ilustrativa.
function flacon(p, [top, seam, bottom, width, cap, body], fallback) {
  const svg = $("#flacon").content.firstElementChild.cloneNode(true);
  const scale = Math.min(84 / (bottom - top), 30 / width);
  const y = 103 - (bottom - seam) * scale;
  $("#cap-mask path", svg).setAttribute("d", cap);
  $("#body-mask path", svg).setAttribute("d", body);
  const transform = `translate(60 103) scale(${scale}) translate(-60 ${-bottom})`;
  for (const layer of svg.querySelectorAll("image")) {
    layer.setAttribute("transform", transform);
    layer.setAttribute("href", p.image);
    layer.addEventListener("error", () => svg.replaceWith(fallback()));
  }
  $(".pump", svg).setAttribute("transform", `translate(60 ${y})`);
  svg.classList.toggle("lift", (seam - top) * scale > 27 || width * scale > 26);
  svg.style.setProperty("--cap-x", `-${Math.max(31, width * scale + 13)}px`);
  svg.style.setProperty("--cap-y", `${102 - y}px`);
  return svg;
}

// Uma nuvem breve de gotas, sem renderização contínua.
function mist(pump) {
  if (!pump || reduced.matches) return;
  const cloud = $(".mist", pump);
  cloud.replaceChildren();
  for (let i = 0; i < 150; i++) {
    const dot = document.createElementNS(pump.namespaceURI, "circle");
    dot.setAttribute("r", .12 + Math.random() * .34);
    const x = 10 + Math.random() * 46;
    const y = x * (Math.random() - .58) * .72;
    cloud.append(dot);
    dot.animate([
      { opacity: .2, transform: "translate(0, 0)" },
      { opacity: .95, offset: .18 },
      { opacity: 0, transform: `translate(${x}px, ${y}px)` },
    ], { duration: 680 + Math.random() * 720, delay: 590 + Math.random() * 300, easing: "ease-out" });
  }
}

function showAromas(notes, spraying) {
  const labels = notes.slice(0, 4).map((note) => {
    const label = document.createElement("span");
    label.append(ingredientIcon(note), note);
    return label;
  });
  $("#aromas").classList.toggle("evaporation", spraying);
  $("#aromas").replaceChildren(...labels);
}

export function initJourney({ buildVisual, metaLine, interestUrl, simulatorUrl }) {
  const dialog = $("#journey");
  const stage = $(".stage", dialog);
  const playback = $("#playback");
  const terms = $('[aria-controls="terms"]');
  const spray = $("#spray");
  let results, items, index, tiers, phase, progress, ignoredClick;

  function stop() {
    if (progress) {
      progress.onfinish = null;
      progress.cancel();
    }
    progress = null;
    playback.removeAttribute("data-playing");
    playback.textContent = phase === tiers?.length - 1 ? "Repetir" : "Continuar";
  }

  function activate(i, play = false, spraying = false) {
    phase = i;
    stop();
    const buttons = [...$("#tiers").querySelectorAll("button")];
    buttons.forEach((button, n) => button.setAttribute("aria-pressed", n === i));
    showAromas(items[index].contents ? [] : tiers[i]?.[1] ?? [], spraying);
    if (play && !reduced.matches && i + 1 < tiers.length) {
      playback.textContent = "Pausar";
      playback.setAttribute("data-playing", "");
      progress = $(".progress", buttons[i]).animate(
        [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], phaseDuration
      );
      progress.onfinish = () => activate(i + 1, true);
    }
  }

  function release() {
    if (spray.hidden) return;
    stage.classList.remove("releasing");
    void stage.offsetWidth; // Reinicia a sequência mesmo ao borrifar o mesmo perfume.
    if (!reduced.matches) stage.classList.add("releasing");
    const pump = $(".pump", stage);
    mist(pump);
    activate(0, true, !!pump);
  }

  function render(direction = 1) {
    const p = items[index];
    tiers = phases(p);
    const kit = !!p.contents?.length;
    const shape = bottleShape(p.image);
    dialog.style.setProperty("--light", lightFor(p));
    const fallback = () => buildVisual(p);
    const photo = shape ? flacon(p, shape, fallback) : displayPhoto(p, "journey-still", svg => svg.replaceWith(fallback()));
    $("#bottle").replaceChildren(photo || fallback());
    stage.classList.toggle("wide", !!shape && shape[3] / (shape[2] - shape[0]) > .31);
    $("#position").textContent = `${String(index + 1).padStart(2, "0")} / ${items.length}`;
    $("#previous").disabled = $("#next").disabled = items.length < 2;
    $("#journey-brand").textContent = p.brand;
    $("#journey-name").textContent = p.name;
    $("#journey-specs").textContent = [metaLine(p), p.status].filter(Boolean).join(" · ");
    $("#journey-price").textContent = p.priceFormatted;
    $("#interest").href = interestUrl(p);
    $("#interest span").textContent = kit ? "Quero esse kit" : "Quero esse perfume";
    $("#interest").setAttribute("aria-label", $("#interest span").textContent + " · Falar pelo WhatsApp");
    const impression = impressionFor(p);
    $("#impression").hidden = !impression;
    $("#impression h3").textContent = kit ? "O prazer de escolher" : "Na sua pele";
    $("#impression p").textContent = impression || "";
    $(".profile").hidden = !tiers.length && !p.family && !p.perfumer && !p.source;
    $("#journey-family").textContent = p.family || (tiers.length && !kit ? "Perfil olfativo" : "");
    $("#credit").textContent = [
      p.perfumer && `Perfumista: ${p.perfumer}`,
      p.source && `Fonte: ${p.source}`,
    ].filter(Boolean).join("  ·  ");
    playback.hidden = tiers.length < 2 || reduced.matches;
    spray.hidden = reduced.matches || kit || (!shape && tiers.length < 2);
    $("span", spray).textContent = shape ? "Borrifar" : "Revelar notas";
    $("#tiers").replaceChildren(...tiers.map(([title, notes], i) => {
      const row = document.createElement(tiers.length > 1 ? "button" : "div");
      const label = document.createElement("strong");
      label.textContent = title;
      row.append(label, notes.join(" · "));
      if (tiers.length > 1) {
        row.appendChild(document.createElement("span")).className = "progress";
        row.addEventListener("click", () => activate(i));
      }
      return row;
    }));
    terms.setAttribute("aria-expanded", "false");
    $("#terms").hidden = true;
    dialog.scrollTop = 0;
    stage.classList.remove("releasing");
    // Preserva o teclado se a etapa focada sair da árvore ou o novo item for um kit.
    if (!dialog.contains(document.activeElement) || document.activeElement.hidden) {
      $(direction > 0 ? "#next" : "#previous").focus({ preventScroll: true });
    }
    if (spray.hidden) activate(0);
    else release();
    if (!reduced.matches) {
      for (const node of [$("#bottle"), $(".journey-info")]) {
        node.animate([{ opacity: 0, transform: `translateX(${direction * 38}px)` },
          { opacity: 1, transform: "none" }], { duration: 470, easing: "cubic-bezier(.2,.75,.2,1)" });
      }
    }
  }

  function move(step) {
    if (items.length < 2) return;
    index = (index + step + items.length) % items.length;
    render(step);
  }

  function open(i, selection = results) {
    items = selection;
    index = i;
    dialog.showModal();
    render();
  }

  $("#start-journey").onclick = () => open(0);
  $("#previous").onclick = () => move(-1);
  $("#next").onclick = () => move(1);
  $("#journey-close").onclick = () => dialog.close();
  $("#simulate").href = simulatorUrl;
  terms.onclick = () => {
    $("#terms").hidden = !$("#terms").hidden;
    terms.setAttribute("aria-expanded", String(!$("#terms").hidden));
    if (!$("#terms").hidden) $("#terms").scrollIntoView({ block: "nearest" });
  };
  playback.onclick = () => {
    if (!progress) {
      activate(phase === tiers.length - 1 ? 0 : phase, true);
      return;
    }
    const playing = progress.playState === "running";
    if (playing) progress.pause();
    else progress.play();
    playback.toggleAttribute("data-playing", !playing);
    playback.textContent = playing ? "Continuar" : "Pausar";
  };
  spray.onclick = release;
  stage.onclick = release;
  dialog.onclose = () => { if (!dialog.open) stop(); };
  dialog.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      move(e.key === "ArrowLeft" ? -1 : 1);
    }
  };
  reduced.addEventListener("change", () => { if (dialog.open) render(); });

  let start;
  dialog.onpointerdown = (e) => {
    ignoredClick = false;
    start = e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
  };
  dialog.onpointercancel = () => { start = null; };
  dialog.onpointerup = (e) => {
    if (start?.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) > Math.max(48, Math.abs(e.clientY - start.y) * 1.6)) {
      ignoredClick = true;
      move(dx < 0 ? 1 : -1);
    }
    start = null;
  };
  dialog.addEventListener("click", (e) => {
    if (ignoredClick && e.detail) {
      e.preventDefault();
      e.stopPropagation();
    } else if (e.target === dialog) {
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
    }
  }, true);

  return {
    open,
    setResults(list) {
      results = list;
      $("#start-journey").hidden = !list.length;
    },
  };
}
