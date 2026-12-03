import { LitElement, css, html, svg } from "lit";
import { property } from "lit/decorators.js";

/**
 * What a file format is, which is the only thing the icon's colour says:
 *
 * - `open`: a public standard anyone can implement (ISO, open specifications).
 * - `proprietary`: a closed format whose specification one owner controls.
 * - `native`: That Open's own formats.
 * - `unknown`: anything not in the table, or a file without extension.
 */
export type FileIconCategory = "open" | "proprietary" | "native" | "unknown";

interface FileIconFormat {
  category: FileIconCategory;
  /** Text on the band when the extension is longer than 4 characters. */
  label?: string;
}

/**
 * THE TABLE. Adding a format is adding one line. Labels are at most 4
 * characters: longer extensions must give a short `label` here (never two
 * lines, which cannot be read at 16 px).
 */
const FORMATS: Record<string, FileIconFormat> = {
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
const ALIASES: Record<string, string> = {
  jpeg: "jpg",
  tif: "tiff",
  yml: "yaml",
  ifczip: "ifc",
};

const MAX_LABEL = 4;

/**
 * Normalises what `ext` may hold: `"ifc"`, `".IFC"` or a whole file name
 * (`"Cabin.ifc"`) all give `"ifc"`. A value without a dot is taken as the
 * extension itself, so pass `""` for a file that has none.
 */
const normalize = (ext: string | null | undefined) => {
  const value = String(ext ?? "")
    .trim()
    .toLowerCase();
  const dot = value.lastIndexOf(".");
  const bare = dot >= 0 ? value.slice(dot + 1) : value;
  return ALIASES[bare] ?? bare;
};

/**
 * The category of a file extension. Pure: no DOM, usable anywhere (sorting,
 * filtering, legends). Accepts `"ifc"`, `".ifc"` or `"Cabin.ifc"`.
 *
 * @example fileIconCategory("rvt") // "proprietary"
 * @example fileIconCategory("dat") // "unknown"
 */
export const fileIconCategory = (ext: string | null | undefined): FileIconCategory =>
  FORMATS[normalize(ext)]?.category ?? "unknown";

/**
 * The text drawn on the icon's band (at most 4 characters, upper case).
 * Known formats use their table label; unknown ones show their own extension
 * cut to 4 characters; `"?"` only when there is no extension at all.
 */
export const fileIconLabel = (ext: string | null | undefined) => {
  const key = normalize(ext);
  if (!key) return "?";
  return (FORMATS[key]?.label ?? key).slice(0, MAX_LABEL).toUpperCase();
};

/**
 * One icon for every file format: a page with a folded corner and a band with
 * the extension written on it. Only the text and the band's colour change from
 * one format to another, and the colour says only the format's category
 * (open, proprietary, native, unknown), never who made it. HTML tag: bim-file-icon
 *
 * Each category colour is a CSS custom property, so it can be changed without
 * touching the code:
 *
 * - `--bim-file-icon--open`
 * - `--bim-file-icon--proprietary`
 * - `--bim-file-icon--native`
 * - `--bim-file-icon--unknown`
 * - `--bim-file-icon--ink` (outline and text), `--bim-file-icon--page`,
 *   `--bim-file-icon--fold`, `--bim-file-icon--ff` (font family).
 */
export class FileIcon extends LitElement {
  static styles = css`
    :host {
      --bim-file-icon--size: 24px;
      display: inline-flex;
      flex: none;
      width: var(--bim-file-icon--size);
      height: var(--bim-file-icon--size);
      line-height: 0;
      vertical-align: middle;
    }

    :host([hidden]) {
      display: none;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
    }

    .page {
      fill: var(--bim-file-icon--page, #ffffff);
    }

    .fold {
      fill: var(--bim-file-icon--fold, #d9d9d9);
    }

    .page,
    .fold,
    .band {
      stroke: var(--bim-file-icon--ink, #19191e);
      stroke-linejoin: round;
    }

    .band {
      fill: var(--bim-file-icon--unknown, #adadad);
    }

    :host([category="open"]) .band {
      fill: var(--bim-file-icon--open, #75c3ff);
    }

    :host([category="proprietary"]) .band {
      fill: var(--bim-file-icon--proprietary, #fccc5b);
    }

    :host([category="native"]) .band {
      fill: var(--bim-file-icon--native, #bcf124);
    }

    text {
      fill: var(--bim-file-icon--ink, #19191e);
      font-family: var(
        --bim-file-icon--ff,
        Sora,
        "Plus Jakarta Sans",
        system-ui,
        Arial,
        sans-serif
      );
      font-weight: 700;
    }
  `;

  /**
   * The file's extension (`"ifc"`, `".ifc"`) or its whole name (`"Cabin.ifc"`).
   * Empty (or a name ending in a dot) means "no extension" and shows `?`.
   * @type {String}
   * @default ""
   * @example <bim-file-icon ext="ifc"></bim-file-icon>
   */
  @property({ type: String, reflect: true })
  ext = "";

  /**
   * Side of the icon in pixels. Drawn on a 24 px grid; reads at 16, 24, 32, 48.
   * @type {Number}
   * @default 24
   * @example <bim-file-icon ext="rvt" size="16"></bim-file-icon>
   */
  @property({ type: Number, reflect: true })
  size = 24;

  /**
   * The category the extension belongs to. Set by the component from `ext`
   * (read-only in practice), reflected so CSS can target it.
   */
  @property({ type: String, reflect: true })
  category: FileIconCategory = "unknown";

  protected willUpdate() {
    this.category = fileIconCategory(this.ext);
    this.style.setProperty("--bim-file-icon--size", `${this.size}px`);
  }

  protected render() {
    const label = fileIconLabel(this.ext);
    const n = label.length;
    const fontSize = n <= 2 ? 8 : n === 3 ? 7.5 : 6.5;
    // Band centre (15) plus half the cap height.
    const y = (15 + fontSize * 0.36).toFixed(2);
    const title = label === "?" ? "File" : `${label} file`;

    return html`<svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      role="img"
      aria-label=${title}
    >
      ${svg`<title>${title}</title>
        <path class="page" d="M4.5 1.5H14.5L19.5 6.5V22.5H4.5Z" stroke-width="1"/>
        <path class="fold" d="M14.5 1.5V6.5H19.5" stroke-width="1"/>
        <rect class="band" x="1.5" y="11" width="21" height="8" rx="1.5" stroke-width="0.75"/>
        ${
          n === MAX_LABEL
            ? svg`<text x="12" y=${y} text-anchor="middle" font-size=${fontSize} textLength="18.5" lengthAdjust="spacingAndGlyphs">${label}</text>`
            : svg`<text x="12" y=${y} text-anchor="middle" font-size=${fontSize}>${label}</text>`
        }`}
    </svg>`;
  }
}
