import { LitElement, css, html, nothing } from "lit";
import { property } from "lit/decorators.js";

/**
 * THE ONE INLINE CONFIRMATION (Antonio 23-10: «que la confirmación no sea otro modal, sino una confirmación inline. Creo
 * que ya tenemos otras confirmaciones inline, debería ser un componente de la librería de ui… para que todos usen LA
 * MISMA»). HTML tag: bim-inline-confirm
 *
 * A question and its two answers on one line, where the thing asked about is (a row of a list, a bar): the person says
 * yes or no there, and nothing opens over what they were doing (a modal asked from inside another took its place and
 * closed it). Esc is no.
 *
 * 🔴 OR OVER WHAT IS UNDER IT, `floating` (Antonio 03-12: «al darle a discard en el toolbar superior, el menú crece demasiado… mejor como dropdown por
 * encima para que no se quede sin espacio horizontal el toolbar»): only its icon stays in its place, and the question and its answers open in a
 * card under it, over the view. Unsaid, it is on its line, as it was.
 *
 * @fires accept - When the answer is yes.
 * @fires decline - When the answer is no (its button, or Esc).
 *
 * (Not `confirm` and `cancel`, and not bubbling: inside a modal, those are the modal's own, and a «no» said here closed
 * the modal it was asked in, a «yes» would have confirmed it.)
 */
export class InlineConfirm extends LitElement {
  static styles = css`
    :host {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      min-width: 0;
    }

    bim-label.says {
      flex: 1;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      --bim-label--c: var(--bim-ui_bg-contrast-100);
    }

    bim-button {
      flex: 0 0 auto;
    }

    :host([floating]) {
      position: relative;
      display: inline-flex;
      flex: 0 0 auto;
    }

    .card {
      /* (In the page's top layer, over every menu, Antonio 03-12: an edit's menu was over it. Placed under its icon, in updated().) */
      position: fixed;
      inset: auto;
      margin: 0;
      color: inherit;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      /* (One column, as narrow as its words: the question, then each answer under it as wide as it, Antonio 03-12.) */
      width: max-content;
      max-width: 16rem;
      padding: 0.75rem;
      border-radius: var(--bim-ui_size-4xs, 0.5rem);
      background-color: var(--bim-ui_bg-base);
      border: 1px solid var(--bim-ui_bg-contrast-20);
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
    }

    .card bim-label.says {
      white-space: normal;
    }

    .card .answers {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 0.375rem;
    }

    :host([danger]) bim-button.yes {
      --bim-button--bgc: var(--bim-ui_error-base, #d84343);
      --bim-button--c: #fff;
    }
  `;

  /** The question: «Archive «Ground floor»?». */
  @property({ type: String }) says = "Are you sure?";
  /** What yes does, on its button: «Archive», «Delete». */
  @property({ type: String, attribute: "confirm-label" }) confirmLabel = "Yes";
  @property({ type: String, attribute: "cancel-label" }) cancelLabel = "Cancel";
  /** An icon before the question. */
  @property({ type: String }) icon?: string;
  /** Yes takes something away: its button is the library's error colour. */
  @property({ type: Boolean, reflect: true }) danger = false;
  /** Its question and answers in a card under its icon, over what is there, not on its line: in a bar with no room to grow. */
  @property({ type: Boolean, reflect: true }) floating = false;

  private keys = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    this.answer("decline");
  };

  connectedCallback() {
    super.connectedCallback();
    addEventListener("keydown", this.keys, true);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    removeEventListener("keydown", this.keys, true);
  }

  private answer(what: "accept" | "decline") {
    this.dispatchEvent(new Event(what));
  }

  /** Floating, its card in the top layer under its icon, its right edge with the icon's. */
  protected updated() {
    if (!this.floating) return;
    const card = this.shadowRoot?.querySelector<HTMLElement>(".card");
    if (!card) return;
    const at = this.getBoundingClientRect();
    card.style.top = `${at.bottom + 8}px`;
    card.style.right = `${Math.max(0, window.innerWidth - at.right)}px`;
    try {
      if (!card.matches(":popover-open")) card.showPopover();
    } catch {
      // (A page without the top layer: the card where it is.)
    }
  }

  protected render() {
    const yes = html`<bim-button
        class="yes"
        data-confirm="yes"
        label=${this.confirmLabel}
        @click=${(event: Event) => {
          event.stopPropagation();
          this.answer("accept");
        }}
      ></bim-button>`;
    const no = html`<bim-button
        data-confirm="no"
        label=${this.cancelLabel}
        @click=${(event: Event) => {
          event.stopPropagation();
          this.answer("decline");
        }}
      ></bim-button>`;
    if (this.floating) {
      return html`
        <bim-label .icon=${this.icon ?? nothing}></bim-label>
        <div class="card" role="alertdialog" popover="manual">
          <bim-label class="says">${this.says}</bim-label>
          <div class="answers">${yes}${no}</div>
        </div>
      `;
    }
    return html`
      <bim-label class="says" .icon=${this.icon ?? nothing}>${this.says}</bim-label>
      <bim-button
        class="yes"
        data-confirm="yes"
        label=${this.confirmLabel}
        @click=${(event: Event) => {
          event.stopPropagation();
          this.answer("accept");
        }}
      ></bim-button>
      <bim-button
        data-confirm="no"
        label=${this.cancelLabel}
        @click=${(event: Event) => {
          event.stopPropagation();
          this.answer("decline");
        }}
      ></bim-button>
    `;
  }
}
