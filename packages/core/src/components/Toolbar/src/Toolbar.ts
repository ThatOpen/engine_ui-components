import { LitElement, PropertyValues, css, html } from "lit";
import { property } from "lit/decorators.js";
import { ref, createRef } from "lit/directives/ref.js";
import { SlidingIndicator } from "../../../core/sliding-indicator";
import { ToolbarSection } from "./Section";
import { Manager } from "../../../core/Manager";

/**
 * A custom toolbar web component for BIM applications. HTML tag: bim-toolbar
 */
export class Toolbar extends LitElement {
  static styles = css`
    :host {
      --bim-button--bgc: transparent;
      overflow: auto;
      display: block;
      contain: layout style;
      background-color: var(--bim-toolbar--bgc, var(--bim-ui_bg-contrast-10));
      border: var(--bim-toolbar--border, 1px solid var(--bim-ui_bg-contrast-20));
      border-radius: var(--bim-toolbar--bdrs, var(--bim-ui_frame--bdrs, var(--bim-ui_size-2xs)));
    }

    :host([hidden]) {
      display: none;
    }

    .parent {
      position: relative;
      display: flex;
      width: var(--bim-toolbar--w, max-content);
      pointer-events: auto;
    }

    :host([vertical]) .parent {
      flex-direction: column;
    }

    /* THE TOOL IN HAND, A FILL THAT SLIDES TO IT (with \`sliding\`): the one indicator of bim-tabs and bim-button-group
       (\`SlidingIndicator\`), its same tokens, behind the buttons, which give up their own active fill for it. */
    .indicator {
      position: absolute;
      top: 0;
      left: 0;
      width: 0;
      border-radius: var(--bim-ui_size-2xs);
      background-color: var(--bim-toolbar--active-bgc, var(--bim-ui_main-base));
      transition: transform var(--bim-ui_duration-md) var(--bim-ui_ease-standard),
        width var(--bim-ui_duration-md) var(--bim-ui_ease-standard),
        height var(--bim-ui_duration-md) var(--bim-ui_ease-standard);
      pointer-events: none;
    }

    .indicator[hidden],
    :host(:not([sliding])) .indicator {
      display: none;
    }

    :host([sliding]) {
      --bim-button--bgc-active: transparent;
    }

    @media (prefers-reduced-motion: reduce) {
      .indicator {
        transition: none;
      }
    }

    :host([vertical]) {
      width: var(--bim-toolbar--vertical-w, min-content);
    }

    ::slotted(bim-toolbar-section:not(:last-child)) {
      border-right: var(--bim-toolbar--divider, 1px solid var(--bim-ui_bg-contrast-20));
      border-bottom: none;
    }

    :host([vertical]) ::slotted(bim-toolbar-section:not(:last-child)) {
      border-bottom: var(--bim-toolbar--divider, 1px solid var(--bim-ui_bg-contrast-20));
      border-right: none;
    }
  `;

  /**
   * When `true`, section name labels are hidden across all sections.
   * @defaultValue false
   */
  @property({ type: Boolean, attribute: "labels-hidden", reflect: true })
  labelsHidden = false;

  /**
   * When `true`, the toolbar renders vertically.
   * @defaultValue false
   */
  @property({ type: Boolean, reflect: true })
  vertical = false;

  /**
   * When `true`, the active button (the tool in hand) is shown by one fill that slides to it from the one before, as
   * `<bim-tabs>` shows its active tab, instead of each button switching its own fill.
   * @defaultValue false
   */
  @property({ type: Boolean, reflect: true })
  sliding = false;

  private _indicatorRef = createRef<HTMLDivElement>();
  private _indicator = new SlidingIndicator({
    indicator: () => this._indicatorRef.value,
    active: () => (this.sliding ? this.querySelector<HTMLElement>("bim-button[active]") : null),
    axis: "both",
    whenNone: "hide",
  });
  /** Hears a button of it made active or not, anywhere in its sections. */
  private _activeChanges = new MutationObserver(() => this._indicator.update());

  override set hidden(value: boolean) {
    super.hidden = value;
    this.dispatchEvent(new Event("hiddenchange"));
  }

  override get hidden() {
    return super.hidden;
  }

  connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute("role")) this.setAttribute("role", "toolbar");
    this.addEventListener("keydown", this._onKeyDown);
    this._activeChanges.observe(this, { subtree: true, childList: true, attributes: true, attributeFilter: ["active", "hidden"] });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener("keydown", this._onKeyDown);
    this._activeChanges.disconnect();
    this._indicator.dispose();
  }

  private _onKeyDown = (e: KeyboardEvent) => {
    const items = Array.from(
      this.querySelectorAll<HTMLElement>("bim-button:not([disabled])"),
    );
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement as HTMLElement);
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(
        e.key,
      )
    )
      return;
    e.preventDefault();
    let target: HTMLElement | undefined;
    if (e.key === "Home") target = items[0];
    else if (e.key === "End") target = items[items.length - 1];
    else if (e.key === "ArrowRight" || e.key === "ArrowDown")
      target = items[(idx + 1) % items.length];
    else target = items[(idx - 1 + items.length) % items.length];
    target?.focus();
  };

  protected updated(changed: PropertyValues) {
    this.setAttribute("aria-orientation", this.vertical ? "vertical" : "horizontal");
    if (changed.has("vertical") || changed.has("labelsHidden")) {
      this.updateSections();
    }
    this._indicator.update();
  }

  private updateSections() {
    for (const child of this.children) {
      if (child instanceof ToolbarSection) {
        child.labelHidden =
          this.labelsHidden ||
          (this.vertical && !Manager.config.sectionLabelOnVerticalToolbar);
        child.vertical = this.vertical;
      }
    }
  }

  protected render() {
    return html`
      <div class="parent">
        <div class="indicator" ${ref(this._indicatorRef)} hidden aria-hidden="true"></div>
        <slot @slotchange=${this.updateSections}></slot>
      </div>
    `;
  }
}
