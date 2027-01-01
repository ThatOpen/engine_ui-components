import { LitElement, css, html, nothing, PropertyValues } from "lit";
import { property, state } from "lit/decorators.js";
import { ref, createRef } from "lit/directives/ref.js";
import { repeat } from "lit/directives/repeat.js";
import { classMap } from "lit/directives/class-map.js";
import { styles } from "../../core/Manager/src/styles";
import { Option } from "../Option";
import { HasName, HasValue } from "../../core/types";
import { TextInput } from "../TextInput";

/** How many options are drawn at a time, several times what a list shows. */
const DRAWN_AT_ONCE = 60;
/** The height of an option of one line, in pixels (`.option`, 1.75rem): what the room of those not drawn yet is reckoned with. */
const ROW_HEIGHT = 28;

/**
 * A custom dropdown web component for BIM applications.
 */
export class Dropdown extends LitElement implements HasValue<unknown[]>, HasName {
  static styles = [
    styles.scrollbar,
    css`
      :host {
        --bim-input--olw: 2px;
        --bim-input--olc: transparent;
        --bim-input--bdrs: var(--bim-ui_size-2xs);
        --bim-input--bgc: var(--bim-ui_bg-contrast-20);
        display: block;
      }

      :host([visible]) {
        --bim-input--olc: var(--bim-ui_accent-base);
      }

      :host(:focus-within:not([visible])) {
        --bim-input--olc: var(--bim-ui_bg-contrast-40);
      }

      .parent {
        display: flex;
        flex-wrap: wrap;
        gap: 0.375rem;
        user-select: none;
        flex: 1;
        align-items: normal;
      }

      :host(:not([vertical])) .parent {
        justify-content: space-between;
      }

      :host([vertical]) .parent {
        flex-direction: column;
      }

      bim-label.field-label {
        margin-top: var(--bim-input--label-mt, 0);
      }

      .wrapper {
        position: relative;
        overflow: hidden;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        min-height: 25px;
        min-width: 3rem;
        gap: var(--bim-input--g, var(--bim-ui_size-4xs));
        padding: var(--bim-input--p, 0 7px);
        background-color: var(--bim-input--bgc, var(--bim-ui_bg-contrast-50));
        border: var(--bim-input--olw, 2px) solid var(--bim-input--olc, transparent);
        border-radius: var(--bim-input--bdrs, var(--bim-ui_size-2xs));
        transition: border-color 0.15s;
      }

      :host(:not([vertical])) .wrapper {
        flex: 1;
      }

      :host(:not([vertical])[label]) .wrapper {
        max-width: var(--bim-input--maxw, fit-content);
      }

      @media (prefers-reduced-motion: reduce) {
        .wrapper {
          transition: none;
        }
      }

      /* --bim-dropdown--c: color of the trigger label and chevron. Default: --bim-ui_bg-contrast-100 */
      .input {
        --bim-label--c: var(--bim-dropdown--c, var(--bim-ui_bg-contrast-100));
        height: 100%;
        display: flex;
        flex: 1;
        overflow: hidden;
        column-gap: 0.25rem;
        outline: none;
        cursor: pointer;
        align-items: center;
        justify-content: space-between;
      }

      /* --bim-input--ta: horizontal alignment of the selected value. Default: current (start) */
      .input bim-label {
        --bim-label--p-grow: 1;
        flex: 1;
        min-width: 0;
        text-align: var(--bim-input--ta, inherit);
        pointer-events: none;
        overflow: hidden;
      }

      /* Compact: its icon and the chevron, nothing written (what is chosen is its tooltip's). */
      :host([compact]) .wrapper {
        min-width: 0;
      }

      :host([compact]) .input bim-label {
        flex: none;
      }

      .input svg {
        flex-shrink: 0;
        fill: var(--bim-dropdown--c, var(--bim-ui_bg-contrast-100));
      }

      dialog {
        position: fixed;
        margin: 0;
        padding: 0.375rem 0;
        border: none;
        outline: none;
        border-radius: 4px;
        background-color: var(--bim-ui_bg-contrast-10);
        box-shadow: 1px 2px 8px 2px rgba(0, 0, 0, 0.15);
        overflow: auto;
        /* (Its padding within its height: counted over it, a list opened near the foot of the window ran past it by as much.) */
        box-sizing: border-box;
        max-height: 20rem;
        min-width: 3rem;
        display: none;
        flex-direction: column;
        transform-origin: top left;
      }

      dialog[open] {
        display: flex;
        animation: bim-dropdown-open var(--bim-ui_duration-sm) var(--bim-ui_ease-standard);
      }

      dialog::backdrop {
        background: transparent;
      }

      /* (The search as every search is, with no colour of its own: Antonio 17-10, «SIEMPRE EL MISMO SEARCHBAR».) */
      dialog bim-text-input {
        margin: 0 0.375rem 0.125rem;
      }

      .option {
        display: flex;
        align-items: center;
        justify-content: space-between;
        column-gap: 0.5rem;
        padding: 0 0.5rem;
        min-height: 1.75rem;
        cursor: pointer;
        user-select: none;
        box-sizing: border-box;
      }

      /* The longest option of a long list, for its width alone: as wide from the start as it will be with all of it drawn. */
      .widest {
        flex: none;
        height: 0;
        overflow: hidden;
        visibility: hidden;
        white-space: nowrap;
        padding: 0 3.5rem 0 1.5rem;
      }

      .option:hover {
        background-color: var(--bim-ui_bg-contrast-20);
      }

      /* A long name wraps to the next line instead of being cut off at the list's edge (Antonio 9-11, a wall type in Designer). */
      .option bim-label {
        white-space: normal;
        min-width: 0;
      }

      .option:focus-visible {
        outline: 2px solid var(--bim-ui_accent-base);
        outline-offset: -2px;
      }

      .option.checked {
        --bim-label--c: color-mix(in lab, var(--bim-ui_main-base), white 30%);
      }

      .option.checked svg {
        flex-shrink: 0;
        fill: color-mix(in lab, var(--bim-ui_main-base), white 30%);
      }

      /* An option's group: a heading, and its options hung from it as the rows of a tree. */
      .group {
        display: flex;
        align-items: center;
        padding: 0 0.5rem;
        min-height: 1.75rem;
        user-select: none;
        --bim-label--c: var(--bim-ui_bg-contrast-60);
      }

      .group bim-label {
        white-space: normal;
        min-width: 0;
      }

      .option.grouped {
        position: relative;
        padding-left: 1.75rem;
      }

      .option.grouped::before {
        content: "";
        position: absolute;
        left: 0.9rem;
        top: 0;
        bottom: 0;
        width: 0.6rem;
        border-left: 1px solid var(--bim-ui_bg-contrast-40);
        background: linear-gradient(var(--bim-ui_bg-contrast-40), var(--bim-ui_bg-contrast-40)) 0 50% / 100% 1px no-repeat;
      }

      .option.grouped.last::before {
        border-left: none;
        background:
          linear-gradient(var(--bim-ui_bg-contrast-40), var(--bim-ui_bg-contrast-40)) 0 50% / 100% 1px no-repeat,
          linear-gradient(var(--bim-ui_bg-contrast-40), var(--bim-ui_bg-contrast-40)) 0 0 / 1px 50% no-repeat;
      }

      .no-options {
        --bim-label--c: var(--bim-ui_bg-contrast-60);
        padding: 0.25rem 0.5rem;
      }

      :host([invalid]) {
        --bim-input--olc: var(--bim-ui_danger-base);
      }

      .validation-message {
        display: block;
        font-size: var(--bim-ui_size-base);
        color: var(--bim-ui_danger-base);
        padding: 2px var(--bim-ui_size-xs);
      }

      :host(:not([vertical])) .validation-message {
        text-align: right;
      }

      @keyframes bim-dropdown-open {
        from { opacity: 0; transform: scale(0.95); }
        to   { opacity: 1; transform: scale(1); }
      }

      @media (prefers-reduced-motion: reduce) {
        dialog[open] { animation: none; }
      }
    `,
  ];

  @property({ type: String, reflect: true })
  name?: string;

  @property({ type: String, reflect: true })
  icon?: string;

  @property({ type: String, reflect: true })
  label?: string;

  /**
   * A tooltip for it, shown with the library's one tooltip (`bim-tooltip`): what it is or what it does, beyond its
   * label. Every hover text of the library goes through `bim-tooltip`; no component uses the browser's own `title`.
   */
  @property({ type: String })
  tooltip?: string;

  @property({ type: Boolean, reflect: true })
  multiple = false;

  @property({ type: Boolean, reflect: true })
  required = false;

  @property({ type: Boolean, reflect: true })
  vertical = false;

  @property({ type: String, reflect: true })
  placeholder?: string;

  /**
   * Only its `icon` and the chevron, nothing written: for a list in a toolbar, where «Multiple (4)» says nothing (Antonio
   * 23-10, the snaps of the authoring apps: «la palabra "multiple" no aporta mucho»). What is chosen goes in `tooltip`.
   * @example <bim-dropdown compact multiple icon="tabler:adjustments" tooltip="Snaps"></bim-dropdown>
   */
  @property({ type: Boolean, reflect: true })
  compact = false;

  multipleLabel?: (count: number) => string;

  @property({ type: Boolean, reflect: true, attribute: "search-box" })
  searchBox = false;

  private _visible = false;

  /**
   * Whether the dropdown list is open.
   * @example <bim-dropdown visible></bim-dropdown>
   */
  @property({ type: Boolean, reflect: true })
  set visible(value: boolean) {
    const old = this._visible;
    if (value === old) return;
    this._visible = value;
    if (value) {
      this._drawn = DRAWN_AT_ONCE;
      const dialog = this._dialog.value;
      if (!dialog) { this._visible = false; return; }
      dialog.showModal();
      this._updatePosition();
    } else {
      this._dialog.value?.close();
      this._resetState();
      this._trigger.value?.focus();
      this.dispatchEvent(new Event("close", { bubbles: true, composed: true }));
    }
    this.requestUpdate("visible", old);
  }

  get visible() {
    return this._visible;
  }

  @state() private _options: Option[] = [];
  @state() private _value: Set<Option> = new Set();
  @state() private _searchValue = "";
  /**
   * How many of the options found are drawn: a screenful and some more, and more as the list is scrolled or walked with the keys. Three thousand
   * rows drawn to show ten took over half a second to open.
   */
  @state() private _drawn = DRAWN_AT_ONCE;

  private _dirty = false;
  private _currentValidation?: { valid: boolean; message?: string };
  private _validation?: (value: any[]) => { valid: boolean; message?: string };

  get validation() {
    return this._validation;
  }

  set validation(fn: ((value: any[]) => { valid: boolean; message?: string }) | undefined) {
    this._validation = fn;
    this.requestUpdate();
  }

  get isValid(): boolean {
    if (!this._dirty) return true;
    if (this.required && this.value.length === 0) return false;
    return this._currentValidation?.valid ?? true;
  }

  private get _validationMessage(): string | undefined {
    if (this.required && this.value.length === 0) return "This field is required.";
    return this._currentValidation?.message;
  }

  /** Whether an option answers the search: by its own name, or by the group it stands under. */
  private _found(option: Option): boolean {
    if (!this._searchValue) return true;
    return [option.label ?? String(option.value) ?? "", option.group ?? ""].some((one) => one.toLowerCase().includes(this._searchValue));
  }

  /**
   * The selected values in the dropdown.
   * @example dropdown.value = ['IfcWall', 'IfcSlab'];
   */
  set value(value: unknown[]) {
    const _value: Set<Option> = new Set();
    for (const v of value) {
      // Read children directly — avoids timing issues with _options state
      const opt = this._findOption(v);
      if (!opt) continue;
      _value.add(opt);
      if (!this.multiple && value.length === 1) break;
    }
    const changed =
      _value.size !== this._value.size || [..._value].some((opt) => !this._value.has(opt));
    if (!changed) return;
    this._value = _value;
    this._updateOptionsState();
    this.dispatchEvent(new Event("change"));
  }

  get value() {
    return [...this._value]
      .filter((o) => o instanceof Option && o.checked)
      .map((o) => o.value);
  }

  /**
   * @deprecated Listen to the "change" event instead:
   * `dropdown.addEventListener("change", () => { ... })`
   */
  onValueChange = new Event("change");

  private _dialog = createRef<HTMLDialogElement>();
  private _trigger = createRef<HTMLDivElement>();
  private _mutationObserver = new MutationObserver(() => this._syncOptions());

  connectedCallback() {
    super.connectedCallback();
    this._mutationObserver.observe(this, { childList: true });
    customElements.whenDefined("bim-option").then(() => this._syncOptions());
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._mutationObserver.disconnect();
  }

  protected override willUpdate(_changed: PropertyValues) {
    this._currentValidation = this._validation
      ? this._validation(this.value)
      : undefined;
  }

  protected override updated() {
    this.toggleAttribute("invalid", !this.isValid);
  }

  protected firstUpdated() {
    if (this._visible) {
      this._dialog.value?.showModal();
      this._updatePosition();
    }
  }

  private _syncOptions() {
    const options = Array.from(this.children).filter(
      (c) => c.tagName === "BIM-OPTION",
    ) as Option[];
    this._options = options;
    const newValue = new Set(options.filter((o) => o.hasAttribute("checked")));
    const valueChanged = [...this._value].some((o) => !newValue.has(o));
    this._value = newValue;
    if (valueChanged) this.dispatchEvent(new Event("change"));
  }

  private _findOption(value: any): Option | undefined {
    // Reads this.children directly so it works before _syncOptions fires
    for (const child of Array.from(this.children)) {
      if (!(child instanceof Option)) continue;
      if (child.label === value || child.value === value) return child;
    }
    return undefined;
  }

  private _updateOptionsState() {
    for (const child of Array.from(this.children)) {
      if (child instanceof Option) child.checked = this._value.has(child);
    }
  }

  private _updatePosition() {
    const dialog = this._dialog.value;
    const trigger = this._trigger.value;
    if (!dialog || !trigger) return;

    const gap = 4;
    const padding = 5;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // (The field's box as it is seen, the trigger's frame round it: what the list, and its search, line up with.)
    const t = (trigger.parentElement ?? trigger).getBoundingClientRect();
    const m = dialog.getBoundingClientRect();

    // 🔴 IT OPENS DOWNWARD, AND A LIST WITH A SEARCH OPENS WITH ITS SEARCH ON THE INPUT (Antonio 17-10): flipped above the
    // input when there was no room under it, a list filtered to one name was left floating far above the field it was
    // opened from. Never above: with little room under the input the list is shorter and scrolls, and only when even
    // that is too little does it rise, as little as it must.
    // 🔴 AND ITS SEARCH LINED UP WITH THE FIELD (Antonio 22-10: «el searchbar estar alineado con la posición del
    // dropdown»): the search stands in from the list's edges by its own margins, so the list is put out by as much
    // and made as much wider: its search box is where the field's box is, as wide and at the same height.
    const search = this.searchBox ? dialog.querySelector<HTMLElement>("bim-text-input") : null;
    const s = search?.getBoundingClientRect();
    const inLeft = s && s.width ? s.left - m.left : 0;
    const inRight = s && s.width ? m.right - s.right : 0;
    const inTop = s && s.width ? s.top - m.top : parseFloat(getComputedStyle(dialog).paddingTop) || 0;
    let x = this.searchBox ? t.left - inLeft : t.left;
    let y = this.searchBox ? t.top - inTop : t.bottom + gap;

    if (x + m.width > vw - padding) x = t.right - m.width;
    x = Math.max(padding, Math.min(x, vw - m.width - padding));

    // (As tall as its entries need, up to this: four of a long list were all that was seen of one at the foot of a panel.)
    // (By how many they are, not by what is drawn yet: a long list is put in as it opens.)
    const fewest = Math.min(240, (this.searchBox ? 64 : 16) + this.children.length * 30);
    if (vh - padding - y < fewest) y = Math.max(padding, vh - padding - fewest);
    dialog.style.maxHeight = `${Math.min(320, vh - padding - y)}px`;

    dialog.style.minWidth = `${this.searchBox ? t.width + inLeft + inRight : t.width}px`;
    dialog.style.left = `${x}px`;
    dialog.style.top = `${y}px`;
  }

  // 🔴 THE SEARCH STAYS WHAT IT SAID, AND IS APPLIED AS THE LIST OPENS AGAIN (Antonio 23-10: «al abrir el buscador, si hay
  // una búsqueda anterior, debería aplicarse al inicio sin tener que tipear nada»): closing emptied the filter and left
  // its words in the box, so the list opened unfiltered under a search that said otherwise.
  private _resetState() {
    for (const child of Array.from(this.children)) {
      if (child instanceof Option) (child as HTMLElement).style.display = "";
    }
  }

  /** Puts the focus on one of the options found, by its place among them; from the end when negative. */
  private async _focusOption(index: number) {
    const found = this._options.filter((one) => this._found(one)).length;
    if (!found) return;
    const i = Math.max(0, Math.min(index < 0 ? found + index : index, found - 1));
    if (i >= this._drawn) {
      this._drawn = i + DRAWN_AT_ONCE;
      await this.updateComplete;
    }
    this._dialog.value?.querySelectorAll<HTMLElement>(".option")[i]?.focus();
  }

  /** As the list is scrolled, what is about to be seen is drawn. */
  private _onDialogScroll = (e: Event) => {
    const list = e.currentTarget as HTMLElement;
    const needed = Math.ceil((list.scrollTop + list.clientHeight) / ROW_HEIGHT) + DRAWN_AT_ONCE / 2;
    if (needed > this._drawn && this._drawn < this._options.length) this._drawn = needed + DRAWN_AT_ONCE / 2;
  };

  private _openWithFocus() {
    this.visible = true;
    requestAnimationFrame(() => {
      const dialog = this._dialog.value;
      if (!dialog) return;
      const checked = dialog.querySelector<HTMLElement>(".option.checked");
      const first = dialog.querySelector<HTMLElement>(".option");
      (checked ?? first)?.focus();
    });
  }

  private _onTriggerKeydown = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (this.visible) this.visible = false;
      else this._openWithFocus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!this.visible) this._openWithFocus();
      else this._focusOption(0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!this.visible) this._openWithFocus();
      else this._focusOption(-1);
    }
  };

  private _onOptionKeydown = (e: KeyboardEvent, option: Option, index: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this._onOptionClick(option);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      this._focusOption(index + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      this._focusOption(index - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      this._focusOption(0);
    } else if (e.key === "End") {
      e.preventDefault();
      this._focusOption(-1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      this.visible = false;
    }
  };

  private _onDialogClick = (e: MouseEvent) => {
    if (e.target === this._dialog.value) this.visible = false;
  };

  private _onCancel = (e: Event) => {
    e.preventDefault();
    this.visible = false;
  };

  private _onOptionClick = (option: Option) => {
    const selected = this._value.has(option);
    if (!this.multiple && !this.required && !selected) {
      this._value = new Set([option]);
    } else if (!this.multiple && !this.required && selected) {
      this._value = new Set([]);
    } else if (!this.multiple && this.required && !selected) {
      this._value = new Set([option]);
    } else if (!this.multiple && this.required && selected) {
      this._value = new Set([]);
    } else if (this.multiple && !this.required && !selected) {
      this._value = new Set([...this._value, option]);
    } else if (this.multiple && !this.required && selected) {
      this._value = new Set([...this._value].filter((v) => v !== option));
    } else if (this.multiple && this.required && !selected) {
      this._value = new Set([...this._value, option]);
    } else if (this.multiple && this.required && selected) {
      this._value = new Set([...this._value].filter((v) => v !== option));
    }
    this._dirty = true;
    this._updateOptionsState();
    this.dispatchEvent(new Event("change"));
  };

  private _onSearch = (e: Event) => {
    this._searchText = (e.target as TextInput).value ?? "";
    this._searchValue = this._searchText.toLowerCase();
    this._drawn = DRAWN_AT_ONCE;
  };
  /** The search as it was typed, given back to its box when the list opens again. */
  private _searchText = "";

  /** One of those found (`those`), and its group's heading before the first of it. */
  private _renderOption(option: Option, index: number, those: readonly Option[]) {
    const checked = this._value.has(option);
    const grouped = option.group !== undefined;
    const first = grouped && those[index - 1]?.group !== option.group;
    const last = grouped && those[index + 1]?.group !== option.group;

    return html`
      ${first ? html`<div class="group" role="presentation"><bim-label .icon=${option.groupIcon}>${option.group}</bim-label></div>` : nothing}
      <div
        class=${classMap({ option: true, checked, grouped, last })}
        role="option"
        aria-selected=${checked}
        tabindex="-1"
        @click=${() => this._onOptionClick(option)}
        @keydown=${(e: KeyboardEvent) => this._onOptionKeydown(e, option, index)}
      >
        <bim-label
          .icon=${option.icon}
          .img=${option.img}
          .vertical=${option.vertical}
        >${option.label}</bim-label>
        ${checked && !option.noMark
          ? html`<svg xmlns="http://www.w3.org/2000/svg" height="1.125rem" viewBox="0 0 24 24" width="1.125rem">
              <path d="M0 0h24v24H0z" fill="none"/>
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
            </svg>`
          : nothing}
      </div>
    `;
  }

  /** The options found, those drawn so far, and the room the rest will take, so the scroll says how long the list is. */
  private _renderOptions() {
    const those = this._options.filter((one) => this._found(one));
    // (The one chosen is always drawn: opened with the keys, the focus goes to it.)
    const chosen = those.findIndex((one) => this._value.has(one));
    const drawn = Math.max(this._drawn, chosen + 1);
    const rest = those.length - drawn;
    const widest = those.length > DRAWN_AT_ONCE ? those.reduce((long, one) => ((one.label?.length ?? 0) > long.length ? one.label! : long), "") : "";
    return html`
      ${repeat(those.slice(0, drawn), (o) => o, (o, i) => this._renderOption(o, i, those))}
      ${rest > 0 ? html`<div aria-hidden="true" style="flex: none; height: ${rest * ROW_HEIGHT}px"></div>` : nothing}
      ${widest ? html`<bim-label class="widest" aria-hidden="true">${widest}</bim-label>` : nothing}
      ${those.length === 0 ? html`<bim-label class="no-options">No options found...</bim-label>` : nothing}
    `;
  }

  protected render() {
    let inputLabel: string;
    let inputImg: string | undefined;
    let inputIcon: string | undefined;

    if (this._value.size === 0) {
      inputLabel = this.placeholder ?? "Select an option...";
    } else if (this._value.size === 1) {
      const option = [...this._value][0];
      inputLabel = option?.label ?? String(option?.value ?? "");
      inputImg = option?.img;
      inputIcon = option?.icon;
    } else {
      inputLabel = this.multipleLabel
        ? this.multipleLabel(this._value.size)
        : `Multiple (${this._value.size})`;
    }

    return html`
      <div class="parent">
        ${this.tooltip ? html`<bim-tooltip>${this.tooltip}</bim-tooltip>` : nothing}
        ${(this.label || this.icon) && !this.compact
          ? html`<bim-label class="field-label" .icon=${this.icon}>${this.label}</bim-label>`
          : null}
        <div class="wrapper">
          <div
            ${ref(this._trigger)}
            class="input"
            tabindex="0"
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded=${this.visible}
            aria-controls="bim-dropdown-listbox"
            aria-label=${this.label ?? "Dropdown"}
            @click=${() => (this.visible = !this.visible)}
            @keydown=${this._onTriggerKeydown}
          >
            ${this.compact
              ? html`<bim-label aria-hidden="true" .icon=${this.icon}></bim-label>`
              : html`<bim-label aria-hidden="true" .img=${inputImg} .icon=${inputIcon}>${inputLabel}</bim-label>`}
            <svg xmlns="http://www.w3.org/2000/svg" height="1.125rem" viewBox="0 0 24 24" width="1.125rem">
              <path d="M0 0h24v24H0V0z" fill="none"/>
              <path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/>
            </svg>
          </div>
        </div>
      </div>
      ${!this.isValid && this._validationMessage
        ? html`<span class="validation-message">${this._validationMessage}</span>`
        : nothing}
      <dialog
        id="bim-dropdown-listbox"
        role="listbox"
        aria-label=${this.label ?? "Options"}
        aria-multiselectable=${this.multiple}
        ${ref(this._dialog)}
        @click=${this._onDialogClick}
        @scroll=${this._onDialogScroll}
        @cancel=${this._onCancel}
      >
        ${this.searchBox
          ? html`<bim-text-input
              type="search"
              .value=${this._searchText}
              @input=${this._onSearch}
              debounce="200"
            ></bim-text-input>`
          : nothing}
        ${this._renderOptions()}
      </dialog>
    `;
  }
}
