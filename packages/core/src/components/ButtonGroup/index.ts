import { LitElement, PropertyValues, css, html } from "lit";
import { property } from "lit/decorators.js";
import { ref, createRef } from "lit/directives/ref.js";
import { SlidingIndicator } from "../../core/sliding-indicator";

/**
 * A segmented control: a row of `<bim-button>` children where exactly one is
 * active at a time, joined into a single pill with a sliding indicator
 * behind the active one. HTML tag: bim-button-group
 *
 * Unlike `<bim-tabs>`, this does not switch content panels — each child is
 * just an option (a view mode, a filter) that changes how ONE shared piece
 * of content behaves, not a separate pane of its own. Use `<bim-tabs>` when
 * each option owns its own content; use this when they don't.
 *
 * The indicator reuses the exact tokens `<bim-tabs>`'s own indicator does
 * (`--bim-ui_duration-md`, `--bim-ui_ease-standard`, `--bim-ui_main-base`),
 * so a segmented control and a tab switcher never drift apart in feel even
 * though they're built for different jobs (motion-pass-2, 14-11: Jesús on
 * model-tree's Tree/Categories/Models switcher not matching `<bim-tabs>`).
 *
 * @example
 * ```html
 * <bim-button-group value="tree">
 *   <bim-button value="tree" label="Tree"></bim-button>
 *   <bim-button value="categories" label="Categories"></bim-button>
 *   <bim-button value="models" label="Models"></bim-button>
 * </bim-button-group>
 * ```
 *
 * With `compact-when-narrow`, a row too narrow for every label shows only the icons, each label then its hover text.
 *
 * @fires change - Fired with `{ value }` when a different button is picked.
 */
export class ButtonGroup extends LitElement {
  static styles = css`
    :host {
      display: flex;
    }

    .group {
      position: relative;
      display: flex;
      width: 100%;
    }

    /* Slides and resizes to the active button's own rect — same mechanics
       as bim-tabs' own indicator (_updateIndicator), so the two share one
       feel instead of two hand-tuned copies drifting apart. */
    .indicator {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      z-index: 1;
      background-color: var(--bim-button-group--active-bgc, var(--bim-ui_main-base));
      transition: transform var(--bim-ui_duration-md) var(--bim-ui_ease-standard),
        width var(--bim-ui_duration-md) var(--bim-ui_ease-standard),
        border-radius var(--bim-ui_duration-md) var(--bim-ui_ease-standard);
      pointer-events: none;
    }

    .indicator[hidden] {
      display: none;
    }

    ::slotted(bim-button) {
      position: relative;
      z-index: 2;
      flex: 1 1 0;
      height: var(--bim-button-group--h, 1.7rem);
      /* The indicator supplies the active fill, not each button's own (the
         rest of the app's bim-buttons keep their default) — but the RESTING
         background needs the same treatment, not just the active one: left
         at its default grey, every button still faded grey↔transparent on
         its own, 0.15s, every time "active" toggled, layered behind the
         indicator's own 0.2s slide (two colour changes where bim-tabs' own
         .switcher — transparent at rest, nothing of its own while active —
         only ever has one). That's the mismatch Jesús saw (14-11): not a
         skip, a second fade nobody asked for racing the first. */
      --bim-button--bgc: transparent;
      --bim-button--bgc-active: transparent;
    }

    ::slotted(bim-button:first-child) {
      border-radius: var(--bim-button-group--bdrs, var(--bim-ui_size-2xs)) 0 0
        var(--bim-button-group--bdrs, var(--bim-ui_size-2xs));
    }

    ::slotted(bim-button:last-child) {
      border-radius: 0 var(--bim-button-group--bdrs, var(--bim-ui_size-2xs))
        var(--bim-button-group--bdrs, var(--bim-ui_size-2xs)) 0;
    }

    /* Source order matters: wins over the two rules above for a single child. */
    ::slotted(bim-button:only-child) {
      border-radius: var(--bim-button-group--bdrs, var(--bim-ui_size-2xs));
    }

    ::slotted(bim-button:not(:first-child):not(:last-child)) {
      border-radius: 0;
    }

    /* (Each as wide as its own label asks, and what is left shared: with equal shares a row wide enough for all of them together still
       cut the longest, "Categories", 1-1.) */
    :host([compact-when-narrow]:not([compacted])) ::slotted(bim-button) {
      flex: 1 1 auto;
    }

    /* Measured as wide as its labels need (compactWhenNarrow): each button its own width, for one read, never drawn so. */
    :host([measuring]) .group {
      width: max-content;
    }

    :host([measuring]) ::slotted(bim-button) {
      flex: 0 0 auto;
    }

    @media (prefers-reduced-motion: reduce) {
      .indicator {
        transition: none;
      }
    }
  `;

  /** The `value` of the currently active child `<bim-button>`. */
  @property({ type: String, reflect: true })
  value?: string;

  /**
   * 🔴 TOO NARROW FOR ITS LABELS, ONLY ITS ICONS (Antonio 23-12, the Items column's Tree / Categories / Systems / Models: «las pestañas deberían
   * comprimirse a iconos con tooltip, solo cuando estén comprimidas»): when the row is narrower than its buttons with their labels need, every
   * button shows its icon alone and says its label on hover (`data-tooltip`); wide enough again, the labels come back and the hover text goes.
   * Off unless asked: a group without it lays out as before.
   */
  @property({ type: Boolean, reflect: true, attribute: "compact-when-narrow" })
  compactWhenNarrow = false;

  /** Whether it shows only its icons now (`compactWhenNarrow`). */
  @property({ type: Boolean, reflect: true })
  compacted = false;

  private _widthSeen = new ResizeObserver(() => {
    this._fitTheLabels();
    // (The active one may be moved by its neighbours and keep its own width, which nobody would tell of.)
    this._updateIndicator();
  });
  private _labelsNeed: number | null = null;
  /** The labels that width was read of, and whether their font was there. */
  private _labelsRead = "";

  private _indicatorRef = createRef<HTMLDivElement>();
  // (Slid by the one indicator every row shares, `SlidingIndicator`: hidden with none active, and with the active button's corners.)
  private _indicator = new SlidingIndicator({
    indicator: () => this._indicatorRef.value,
    active: () => this.querySelector<HTMLElement>("bim-button[active]"),
    whenNone: "hide",
    ownCorners: true,
  });
  private _bound = new WeakSet<Element>();

  constructor() {
    super();
    if (!this.hasAttribute("role")) this.setAttribute("role", "group");
  }

  connectedCallback() {
    super.connectedCallback();
    this._widthSeen.observe(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._widthSeen.disconnect();
    this._indicator.dispose();
    for (const el of this.children) {
      if (el.tagName === "BIM-BUTTON") el.removeEventListener("click", this._onClick);
    }
  }

  /**
   * How wide its buttons are with their labels shown: each as wide as it would be on its own, read once while they show them. Not from
   * the buttons as laid out: they share the row (`flex: 1 1 0`), so their width says what they are given, not what they need. (Read
   * while its labels are hidden, it would be the icons' width: then the one read before is kept.)
   */
  private _labelsWidth() {
    if (this.compacted) return null;
    // (Measured again only for other labels or another font: each measure lays the whole page out, and a divider dragged asked for one a frame, 1-1.)
    const labels = [document.fonts?.status, ...Array.from(this.children, (el) => el.getAttribute("label"))].join("|");
    if (labels === this._labelsRead && this._labelsNeed !== null) return this._labelsNeed;
    this.setAttribute("measuring", "");
    let total = 0;
    for (const el of this.children) if (el.tagName === "BIM-BUTTON") total += el.getBoundingClientRect().width;
    this.removeAttribute("measuring");
    this._labelsRead = labels;
    return total > 0 ? total : null;
  }

  private _fitTheLabels() {
    if (!this.compactWhenNarrow) {
      if (this.compacted) this._showTheLabels(true);
      return;
    }
    const wide = this.getBoundingClientRect().width;
    if (!(wide > 0)) return;
    // (Read again each time they are shown, so a label changed, another language, is read as it is now; hidden, the last one read.)
    if (!this.compacted) this._labelsNeed = this._labelsWidth() ?? this._labelsNeed;
    if (this._labelsNeed === null) return;
    // (The measure itself notifies the observer again: nothing changed, nothing done.)
    // (A few pixels between the two ways, so a width right at the edge does not flick between them.)
    const fits = this.compacted ? wide >= this._labelsNeed + 8 : wide >= this._labelsNeed;
    if (fits === !this.compacted) return;
    this._showTheLabels(fits);
  }

  private _showTheLabels(shown: boolean) {
    this.compacted = !shown;
    for (const el of this.children) {
      if (el.tagName !== "BIM-BUTTON") continue;
      el.toggleAttribute("label-hidden", !shown);
      // (Its hover text only while its label is hidden, and only one put here: one its own is left as it was.)
      if (!shown && !el.hasAttribute("data-tooltip")) {
        el.setAttribute("data-tooltip", el.getAttribute("label") ?? "");
        el.setAttribute("data-tooltip-from-group", "");
      } else if (shown && el.hasAttribute("data-tooltip-from-group")) {
        el.removeAttribute("data-tooltip");
        el.removeAttribute("data-tooltip-from-group");
      }
    }
  }

  protected updated(changed: PropertyValues) {
    super.updated(changed);
    if (changed.has("compactWhenNarrow")) this._fitTheLabels();
    if (changed.has("value")) {
      this._syncActive();
      this._updateIndicator();
    }
  }

  private _onClick = (e: Event) => {
    const btn = e.currentTarget as HTMLElement;
    const value = btn.getAttribute("value");
    if (value === null || value === this.value) return;
    this.value = value;
    this.dispatchEvent(new CustomEvent("change", { detail: { value }, bubbles: true, composed: true }));
  };

  private _onSlotChange = (e: Event) => {
    const slot = e.target as HTMLSlotElement;
    for (const el of slot.assignedElements()) {
      if (el.tagName !== "BIM-BUTTON" || this._bound.has(el)) continue;
      this._bound.add(el);
      el.addEventListener("click", this._onClick);
    }
    this._syncActive();
    this._updateIndicator();
    // (Other buttons, other labels: their width read again, with the labels shown, after they are drawn.)
    this._labelsNeed = null;
    if (this.compacted) this._showTheLabels(true);
    requestAnimationFrame(() => this._fitTheLabels());
  };

  private _syncActive() {
    for (const el of this.children) {
      if (el.tagName !== "BIM-BUTTON") continue;
      if (el.getAttribute("value") === this.value) el.setAttribute("active", "");
      else el.removeAttribute("active");
    }
  }

  /** Slides and resizes `.indicator` to match the active child's own rect. */
  private _updateIndicator() {
    this._indicator.update();
  }

  protected render() {
    return html`
      <div class="group">
        <div class="indicator" ${ref(this._indicatorRef)} hidden aria-hidden="true"></div>
        <slot @slotchange=${this._onSlotChange}></slot>
      </div>
    `;
  }
}
