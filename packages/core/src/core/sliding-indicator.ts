/**
 * THE ONE SLIDING INDICATOR: a fill behind the active one of a row (a tab, a button of a group, the tool in hand on a toolbar) that
 * slides and resizes to it, instead of each one switching its own fill on and off. `<bim-tabs>`, `<bim-button-group>` and
 * `<bim-toolbar sliding>` all move theirs with this, so the three share one feel and one set of fixes (motion-pass-2, 14-11; the
 * resize loop of 25-11; the toolbar's tool in hand, Antonio 30-11: «igual que las animaciones del selector de tabs, mismo código»).
 *
 * The indicator is an absolutely positioned element inside the box it slides in (its offset parent). Its transition is the host's own
 * CSS (the tokens `--bim-ui_duration-md` / `--bim-ui_ease-standard`); this only says where it goes. The first placing snaps: there is
 * nothing to slide from yet, and growing in from nothing would read as a motion of its own.
 */
export interface SlidingIndicatorOptions {
  /** The indicator element, once rendered. */
  readonly indicator: () => HTMLElement | null | undefined;
  /** The element it covers now, or null for none. */
  readonly active: () => HTMLElement | null;
  /**
   * `"x"`: it slides along the row and is as wide as the active one (its top and bottom are the host's CSS). `"both"`: it is placed
   * and sized on both axes, for a row that may run vertically or wrap. Default `"x"`.
   */
  readonly axis?: "x" | "both";
  /** With none active: `"collapse"` to no width, `"hide"` to `hidden`. Default `"collapse"`. */
  readonly whenNone?: "collapse" | "hide";
  /** Takes the active one's own rounded corners (a group whose first and last buttons are rounded on one side). */
  readonly ownCorners?: boolean;
}

export class SlidingIndicator {
  private positioned = false;
  private observed: HTMLElement | null = null;
  // (The one it was last placed on: it slides only to another. The same one moved or resized, its row's box made wider or narrower, it
  // follows at once: sliding there too, it trailed a fifth of a second behind every frame of a panel being dragged wider, Antonio 23-12:
  // «el marcador morado va lento al redimensionar».)
  private placedOn: HTMLElement | null = null;
  private readonly resized = new ResizeObserver(() => this.update());

  constructor(private readonly options: SlidingIndicatorOptions) {}

  /** Places it on the active one: call after every render, and whenever the active one may have changed. */
  update(): void {
    const indicator = this.options.indicator();
    if (!indicator) return;
    // (One not drawn now, of no size — the floor's button while its sketch is open, its toolbar's buttons put away — is as none: the
    // indicator went to the row's corner and shrank there, Antonio 30-11.)
    const found = this.options.active();
    const active = found && (found.offsetWidth > 0 || found.offsetHeight > 0) ? found : null;
    // Observed again only when the active one is another: observing an element always notifies once, so re-observing the same one
    // from its own observer's callback notified again on every frame, a resize loop that never ended (25-11).
    // (The one found is observed, drawn or not: drawn again, its size says so, and it is covered then.)
    if (found !== this.observed) {
      this.resized.disconnect();
      if (found) this.resized.observe(found);
      this.observed = found;
    }
    if (!active) {
      if (this.options.whenNone === "hide") indicator.hidden = true;
      else indicator.style.width = "0px";
      return;
    }
    indicator.hidden = false;
    // By rects, not offsets: the active one may be slotted from the consumer's light DOM, whose offsetParent lies out there, not in
    // the box the indicator slides in. Measured from that box's padding edge, scrolled as it is.
    const box = (indicator.offsetParent as HTMLElement | null) ?? indicator.parentElement!;
    const frame = box.getBoundingClientRect();
    const rect = active.getBoundingClientRect();
    const x = rect.left - frame.left - box.clientLeft + box.scrollLeft;
    const y = rect.top - frame.top - box.clientTop + box.scrollTop;
    indicator.style.transition = this.positioned && active !== this.placedOn ? "" : "none";
    this.positioned = true;
    this.placedOn = active;
    indicator.style.width = `${rect.width}px`;
    if (this.options.axis === "both") {
      indicator.style.height = `${rect.height}px`;
      indicator.style.transform = `translate(${x}px, ${y}px)`;
    } else indicator.style.transform = `translateX(${x}px)`;
    if (this.options.ownCorners) indicator.style.borderRadius = getComputedStyle(active).borderRadius;
  }

  /** Stops following the active one's size. */
  dispose(): void {
    this.resized.disconnect();
    this.observed = null;
  }
}
