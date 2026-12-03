import { LitElement, css, html } from "lit";
import { property } from "lit/decorators.js";
import { unsafeSVG } from "lit/directives/unsafe-svg.js";
import {
  FileIconCategory,
  FILE_ICON_MIN_SIZE,
  fileIconBody,
  fileIconCategory,
  fileIconTitle,
} from "./src/table";

export * from "./src/table";

/**
 * One icon for every file format: a filled rounded square with the extension
 * (3 letters at most) in white. Only the letters and the colour change from one
 * format to another, and the colour says only the format's category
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
 */
export class FileIcon extends LitElement {
  static styles = css`
    :host {
      --bim-file-icon--size: 24px;
      display: inline-flex;
      flex: none;
      width: var(--bim-file-icon--size);
      height: var(--bim-file-icon--size);
      /* Never under 24 px (FILE_ICON_MIN_SIZE). */
      min-width: 24px;
      min-height: 24px;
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
   * Side of the icon in pixels, 24 at least (`FILE_ICON_MIN_SIZE`).
   * Drawn on a 24 px grid, as the other icons.
   * @type {Number}
   * @default 24
   * @example <bim-file-icon ext="rvt" size="32"></bim-file-icon>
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
    this.style.setProperty("--bim-file-icon--size", `${Math.max(this.size || 0, FILE_ICON_MIN_SIZE)}px`);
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
