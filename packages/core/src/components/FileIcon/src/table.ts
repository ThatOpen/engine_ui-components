// THE file-format icon's table and template, with no DOM and no Lit: the one source every app draws a file format
// from — `<bim-file-icon>` (../index.ts), the `format:<ext>` iconify icons (core/icons/format-icons.ts) and, through
// the `@thatopen/ui/file-icon` entry, the apps that are not Lit (the platform's React dashboard).

/**
 * What a file format is, which is the only thing the icon's colour says:
 *
 * - `open`: a public standard anyone can implement (ISO, open specifications).
 * - `proprietary`: a closed format whose specification one owner controls.
 * - `native`: That Open's own formats.
 * - `unknown`: anything not in the table, or a file without extension.
 */
export type FileIconCategory = "open" | "proprietary" | "native" | "unknown";

export interface FileIconFormat {
  category: FileIconCategory;
  /** Text on the band when the extension is longer than 4 characters. */
  label?: string;
}

/**
 * THE TABLE. Adding a format is adding one line. Labels are at most 4
 * characters: longer extensions must give a short `label` here (never two
 * lines, which cannot be read at 16 px).
 */
export const FILE_ICON_FORMATS: Readonly<Record<string, FileIconFormat>> = {
  // That Open native
  frag: { category: "native" },
  tostrm: { category: "native", label: "STRM" },
  federation: { category: "native", label: "FED" },

  // openBIM (ISO and open specifications)
  ifc: { category: "open" },
  ids: { category: "open" },
  bcf: { category: "open" },
  bcfzip: { category: "open", label: "BCF" },

  // 3D / meshes
  gltf: { category: "open" },
  glb: { category: "open" },
  obj: { category: "open" },
  fbx: { category: "proprietary" },
  "3tz": { category: "open" },

  // Reality capture
  las: { category: "open" },
  laz: { category: "open" },
  e57: { category: "open" },
  ply: { category: "open" },
  xyz: { category: "open" },
  potree: { category: "open", label: "PTRE" },
  splat: { category: "open", label: "SPLT" },
  spz: { category: "open" },

  // Documents and data
  pdf: { category: "open" }, // ISO 32000
  docx: { category: "open" }, // ISO/IEC 29500
  xlsx: { category: "open" }, // ISO/IEC 29500
  csv: { category: "open" },
  tsv: { category: "open" },
  json: { category: "open" },
  xml: { category: "open" },
  yaml: { category: "open" },
  txt: { category: "open" },
  md: { category: "open" },
  zip: { category: "open" }, // ISO/IEC 21320-1
  "7z": { category: "open" },

  // Images
  png: { category: "open" },
  jpg: { category: "open" },
  svg: { category: "open" },
  webp: { category: "open" },
  gif: { category: "open" },
  tiff: { category: "open" },

  // Proprietary (specification controlled by one owner)
  rvt: { category: "proprietary" },
  rfa: { category: "proprietary" },
  dwg: { category: "proprietary" },
  dxf: { category: "proprietary" },
  nwd: { category: "proprietary" },
  nwc: { category: "proprietary" },
  "3dm": { category: "proprietary" },
  skp: { category: "proprietary" },
  doc: { category: "proprietary" },
  xls: { category: "proprietary" },
  rar: { category: "proprietary" },
};

/** Extensions that share another one's icon. */
export const FILE_ICON_ALIASES: Readonly<Record<string, string>> = {
  jpeg: "jpg",
  tif: "tiff",
  yml: "yaml",
  ifczip: "ifc",
};

/**
 * The colours: the band's per category, and the page's. None is the selection
 * purple, so an icon never reads as "selected".
 */
export const FILE_ICON_COLORS = {
  open: "#75C3FF",
  proprietary: "#FCCC5B",
  native: "#BCF124",
  unknown: "#ADADAD",
  ink: "#19191E",
  page: "#FFFFFF",
  fold: "#D9D9D9",
} as const;

export const FILE_ICON_FONT = "Sora, 'Plus Jakarta Sans', system-ui, Arial, sans-serif";

const MAX_LABEL = 4;

/**
 * Normalises what `ext` may hold: `"ifc"`, `".IFC"` or a whole file name
 * (`"Cabin.ifc"`) all give `"ifc"`. A value without a dot is taken as the
 * extension itself, so pass `""` for a file that has none.
 */
export const fileIconKey = (ext: string | null | undefined) => {
  const value = String(ext ?? "")
    .trim()
    .toLowerCase();
  const dot = value.lastIndexOf(".");
  const bare = (dot >= 0 ? value.slice(dot + 1) : value).replace(/[^a-z0-9]/g, "");
  return FILE_ICON_ALIASES[bare] ?? bare;
};

/**
 * The category of a file extension. Accepts `"ifc"`, `".ifc"` or `"Cabin.ifc"`.
 *
 * @example fileIconCategory("rvt") // "proprietary"
 * @example fileIconCategory("dat") // "unknown"
 */
export const fileIconCategory = (ext: string | null | undefined): FileIconCategory =>
  FILE_ICON_FORMATS[fileIconKey(ext)]?.category ?? "unknown";

/**
 * The text drawn on the icon's band (at most 4 characters, upper case).
 * Known formats use their table label; unknown ones show their own extension
 * cut to 4 characters; `"?"` only when there is no extension at all.
 */
export const fileIconLabel = (ext: string | null | undefined) => {
  const key = fileIconKey(ext);
  if (!key) return "?";
  return (FILE_ICON_FORMATS[key]?.label ?? key).slice(0, MAX_LABEL).toUpperCase();
};

/** The icon's accessible name: `"IFC file"`, or `"File"` without extension. */
export const fileIconTitle = (ext: string | null | undefined) => {
  const label = fileIconLabel(ext);
  return label === "?" ? "File" : `${label} file`;
};

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * THE TEMPLATE: the icon's markup on a 24 × 24 grid, without the `<svg>`
 * around it (an iconify body). With `themable`, each colour is read from the
 * `--bim-file-icon--*` custom properties (falling back to the same values),
 * which is how `<bim-file-icon>` draws it.
 */
export const fileIconBody = (ext: string | null | undefined, options: { themable?: boolean } = {}) => {
  const category = fileIconCategory(ext);
  const label = fileIconLabel(ext);
  const n = label.length;
  const fontSize = n <= 2 ? 8 : n === 3 ? 7.5 : 6.5;
  // Band centre (15) plus half the cap height.
  const y = (15 + fontSize * 0.36).toFixed(2);
  const c = FILE_ICON_COLORS;
  const paint = (name: keyof typeof FILE_ICON_COLORS, kind: "fill" | "stroke") =>
    options.themable ? ` style="${kind}: var(--bim-file-icon--${name}, ${c[name]})"` : ` ${kind}="${c[name]}"`;
  const ink = paint("ink", "stroke");
  const font = options.themable ? `var(--bim-file-icon--ff, ${FILE_ICON_FONT})` : FILE_ICON_FONT;
  const text = options.themable
    ? ` style="fill: var(--bim-file-icon--ink, ${c.ink}); font-family: ${font.replace(/"/g, "'")}"`
    : ` fill="${c.ink}" font-family="${font}"`;
  // (Both a fill and a stroke on one element: two style attributes would be one too many, so they are joined.)
  const both = (fill: keyof typeof FILE_ICON_COLORS) =>
    options.themable
      ? ` style="fill: var(--bim-file-icon--${fill}, ${c[fill]}); stroke: var(--bim-file-icon--ink, ${c.ink})"`
      : ` fill="${c[fill]}"${ink}`;
  return (
    `<path d="M4.5 1.5H14.5L19.5 6.5V22.5H4.5Z"${both("page")} stroke-width="1" stroke-linejoin="round"/>` +
    `<path d="M14.5 1.5V6.5H19.5"${both("fold")} stroke-width="1" stroke-linejoin="round"/>` +
    `<rect x="1.5" y="11" width="21" height="8" rx="1.5"${both(category)} stroke-width="0.75"/>` +
    `<text x="12" y="${y}" text-anchor="middle" font-size="${fontSize}" font-weight="700"${text}${
      n === MAX_LABEL ? ` textLength="18.5" lengthAdjust="spacingAndGlyphs"` : ""
    }>${escape(label)}</text>`
  );
};

/** The whole icon as an SVG string, for markup that is not Lit (React, plain DOM, a file). */
export const fileIconSvg = (ext: string | null | undefined, size: number | string = 24) => {
  const title = escape(fileIconTitle(ext));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" role="img" aria-label="${title}" data-category="${fileIconCategory(
    ext,
  )}"><title>${title}</title>${fileIconBody(ext)}</svg>`;
};
