import * as BUI from "../..";

BUI.Manager.init();

const SIZES = [16, 24, 32, 48];
const THEMES = ["light", "dark"];

// Every extension in the component's table, plus examples of the fallback:
// an unknown extension shows itself in grey, "" (no extension) shows "?".
const EXTENSIONS = [
  "frag", "tostrm", "federation",
  "ifc", "ids", "bcf", "bcfzip", "gltf", "glb", "obj", "3tz",
  "las", "laz", "e57", "ply", "xyz", "potree", "splat", "spz",
  "pdf", "docx", "xlsx", "csv", "tsv", "json", "xml", "yaml", "txt", "md", "zip", "7z",
  "png", "jpg", "svg", "webp", "gif", "tiff",
  "rvt", "rfa", "dwg", "dxf", "nwd", "nwc", "3dm", "skp", "doc", "xls", "rar",
  "dat", "backup", "",
];

const GROUPS: { category: BUI.FileIconCategory; title: string }[] = [
  { category: "native", title: "Native" },
  { category: "open", title: "Open standard" },
  { category: "proprietary", title: "Proprietary" },
  { category: "unknown", title: "Unknown / no extension" },
];

const cells = (ext: string) =>
  THEMES.map(
    (theme) =>
      `<div class="cell ${theme}">${SIZES.map(
        (size) => `<bim-file-icon ext="${ext}" size="${size}"></bim-file-icon>`,
      ).join("")}</div>`,
  ).join("");

const sections = document.getElementById("sections")!;
for (const { category, title } of GROUPS) {
  const exts = EXTENSIONS.filter((ext) => BUI.fileIconCategory(ext) === category);
  sections.insertAdjacentHTML(
    "beforeend",
    `<div class="section-title">${title} <small>(${exts.length})</small></div>
    <div class="head"><span></span><span>light: 16 · 24 · 32 · 48</span><span>dark: 16 · 24 · 32 · 48</span></div>
    ${exts
      .map((ext) => `<div class="row"><code>${ext ? `.${ext}` : "(none)"}</code>${cells(ext)}</div>`)
      .join("")}`,
  );
}

const FILES = ["Cabin.frag", "Cabin.ifc", "Cabin.rvt", "Cabin.xlsx", "Scan.e57", "notes.dat", "README"];
const context = document.getElementById("context")!;
for (const theme of THEMES) {
  context.insertAdjacentHTML(
    "beforeend",
    `<div class="cell ${theme}">${FILES.map((name) => {
      const ext = name.includes(".") ? name : "";
      return `<div class="line"><bim-file-icon ext="${ext}" size="16"></bim-file-icon><span>${name}</span></div>`;
    }).join("")}</div>`,
  );
}
