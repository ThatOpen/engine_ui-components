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
  /** Text drawn when the extension is longer than 3 characters. */
  label?: string;
}

/**
 * THE TABLE. Adding a format is adding one line. Labels are at most 3
 * characters (more cannot be read at the size file icons are drawn): longer
 * extensions give a short `label` here.
 */
export const FILE_ICON_FORMATS: Readonly<Record<string, FileIconFormat>> = {
  // That Open native
  frag: { category: "native", label: "FRG" },
  tostrm: { category: "native", label: "STR" },
  federation: { category: "native", label: "FED" },

  // openBIM (ISO and open specifications)
  ifc: { category: "open" },
  ids: { category: "open" },
  bcf: { category: "open" },
  bcfzip: { category: "open", label: "BCF" },

  // 3D / meshes
  gltf: { category: "open", label: "GLT" },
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
  potree: { category: "open", label: "PTR" },
  splat: { category: "open", label: "SPL" },
  spz: { category: "open" },

  // Documents and data
  pdf: { category: "open" }, // ISO 32000
  docx: { category: "open", label: "DOC" }, // ISO/IEC 29500
  xlsx: { category: "open", label: "XLS" }, // ISO/IEC 29500
  csv: { category: "open" },
  tsv: { category: "open" },
  json: { category: "open", label: "JSN" },
  xml: { category: "open" },
  yaml: { category: "open", label: "YML" },
  txt: { category: "open" },
  md: { category: "open" },
  zip: { category: "open" }, // ISO/IEC 21320-1
  "7z": { category: "open" },

  // Images
  png: { category: "open" },
  jpg: { category: "open" },
  svg: { category: "open" },
  webp: { category: "open", label: "WBP" },
  gif: { category: "open" },
  tiff: { category: "open", label: "TIF" },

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
 * The tiles' colours, one per category; the letters are white on all of them.
 * None is the selection purple, so an icon never reads as "selected".
 */
export const FILE_ICON_COLORS = {
  open: "#176BFF",
  proprietary: "#FF7043",
  native: "#5E9E00",
  unknown: "#80808A",
} as const;

/** The smallest size the icon is drawn at, in px. */
export const FILE_ICON_MIN_SIZE = 24;

const MAX_LABEL = 3;

/** The platform's font, for the letters. */
export const FILE_ICON_FONT = "Sora, 'Plus Jakarta Sans', system-ui, Arial, sans-serif";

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
 * The letters drawn on the icon (at most 3, upper case).
 * Known formats use their table label; unknown ones show their own extension
 * cut to 3 characters; `"?"` only when there is no extension at all.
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
 * around it (an iconify body): a filled rounded square in the category's colour,
 * as big as the platform's other icons, with the extension (3 letters at most)
 * in white, bold, filling its width. With `themable`, the colour is read from
 * the `--bim-file-icon--<category>` custom property (falling back to the same
 * value), which is how `<bim-file-icon>` draws it.
 */
export const fileIconBody = (ext: string | null | undefined, options: { themable?: boolean } = {}) => {
  const category = fileIconCategory(ext);
  const label = fileIconLabel(ext);
  const n = label.length;
  const colour = options.themable
    ? `var(--bim-file-icon--${category}, ${FILE_ICON_COLORS[category]})`
    : FILE_ICON_COLORS[category];
  const tile = options.themable ? ` style="fill: ${colour}"` : ` fill="${colour}"`;
  const font = FILE_ICON_FONT.replace(/"/g, "'");
  // (The letters fill the tile's width, as the platform's PDF tile does: 3 at 18 of 24.)
  const fontSize = n <= 1 ? 13 : n === 2 ? 11 : 9.5;
  const fit = n >= 2 ? ` textLength="${n === 2 ? 14 : 18}" lengthAdjust="spacingAndGlyphs"` : "";
  return (
    `<rect x="1" y="1" width="22" height="22" rx="4"${tile}/>` +
    `<text x="12" y="${(12 + fontSize * 0.36).toFixed(2)}" text-anchor="middle" font-size="${fontSize}" font-weight="800"` +
    ` fill="#FFFFFF" font-family="${font}"${fit}>${escape(label)}</text>`
  );
};

/** The whole icon as an SVG string, for markup that is not Lit (React, plain DOM, a file). */
export const fileIconSvg = (ext: string | null | undefined, size: number | string = FILE_ICON_MIN_SIZE) => {
  const title = escape(fileIconTitle(ext));
  const asked = Number.parseFloat(String(size));
  if (!Number.isFinite(asked) || asked < FILE_ICON_MIN_SIZE) size = FILE_ICON_MIN_SIZE;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" role="img" aria-label="${title}" data-category="${fileIconCategory(
    ext,
  )}"><title>${title}</title>${fileIconBody(ext)}</svg>`;
};
