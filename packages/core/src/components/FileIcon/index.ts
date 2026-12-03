import { LitElement, css, html } from "lit";
import { property } from "lit/decorators.js";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import {
  FileIconCategory,
  fileIconBody,
  fileIconCategory,
  fileIconTitle,
} from "./src/table";

export * from "./src/table";

/**
 * One icon for every file format: a page with a folded corner and a band with
 * the extension written on it. Only the text and the band's colour change from
 * one format to another, and the colour says only the format's category
 * (open, proprietary, native, unknown), never who made it. HTML tag: bim-file-icon
 *
 * Drawn from the one template (`fileIconBody`, ./src/table.ts) that also gives
 * the `format:<ext>` icons and `fileIconSvg()`. Each colour is a CSS custom
 * property, so it can be changed without touching the code:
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
    const title = fileIconTitle(this.ext);
    return html`<svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      role="img"
      aria-label=${title}
    >
      ${unsafeSVG(`<title>${title}</title>${fileIconBody(this.ext, { themable: true })}`)}
    </svg>`;
  }
}
