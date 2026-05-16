import fs from "fs";

const p = "apps/cart-sync/assets/images/bottem nave bar/Group.svg";
const lines = fs.readFileSync(p, "utf8").split(/\r?\n/);

const kept = lines.filter((line) => {
  if (line.includes("mix-blend-mode")) return false;
  if (line.includes('fill="url(#')) return false;
  if (line.trim().startsWith("<radialGradient")) return false;
  if (line.trim().startsWith("</radialGradient")) return false;
  if (line.trim().startsWith("<stop")) return false;
  if (line.includes("<defs>") || line.includes("</defs>")) return false;
  return true;
});

let out = kept.join("\n").replace(/\n{3,}/g, "\n\n");
if (!out.trim().endsWith("</svg>")) {
  out = `${out.trim()}\n</svg>\n`;
}

fs.writeFileSync(p, out);
const paths = (out.match(/<path /g) || []).length;
console.log(`paths kept: ${paths}, lines: ${out.split("\n").length}`);
