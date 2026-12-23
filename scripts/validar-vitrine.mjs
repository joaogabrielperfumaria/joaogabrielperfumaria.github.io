// Auditoria local de dados públicos. Não consulta o estoque nem escreve arquivos.
import { readFileSync, statSync } from "node:fs";
import { toPerfume } from "../js/data.js";
import { lightAngle } from "../js/showcase.js";
import { impressionFor } from "../js/impressions.js";
import { bottleShape } from "../js/bottles.js";
import { stillShape } from "../js/still-shapes.js";

const root = new URL("../", import.meta.url);
const { items } = JSON.parse(readFileSync(new URL("js/catalog.json", root), "utf8"));
if (!Array.isArray(items) || !items.length) throw new Error("Catálogo ausente ou vazio");

let missing = 0;
for (const item of items) {
  const p = toPerfume(item);
  const gaps = [];
  const photo = p.image && statSync(new URL(p.image, root), { throwIfNoEntry: false });
  if (!photo?.isFile() || !photo.size) gaps.push("foto");
  if (!Number.isFinite(lightAngle(p))) gaps.push("iluminação");
  const text = impressionFor(p);
  if (typeof text !== "string" || !text.trim()) gaps.push(p.contents ? "texto do kit" : "Na sua pele");
  if (gaps.length) {
    console.error(`${item.id} — falta ${gaps.join(", ")}`);
    missing++;
  }
  if (photo && !bottleShape(p.image) && !stillShape(p.image)) {
    console.warn(`${item.id} — foto inteira, conferir visualmente`);
  }
}
console.log(`${items.length} produtos verificados. ${missing} com pendências de foto, iluminação ou texto.`);
if (missing) process.exitCode = 1;
