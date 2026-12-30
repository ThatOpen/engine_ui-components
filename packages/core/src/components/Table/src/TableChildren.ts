import { LitElement, css, html } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { Table } from "../index";
import { TableGroup } from "./TableGroup";
import { TableGroupData, TableRowData } from "./types";

export class TableChildren<T extends TableRowData> extends LitElement {
  /**
   * CSS styles for the component.
   */
  static styles = css`
    :host {
      --bim-button--bgc: transparent;
      position: relative;
      display: block;
      overflow: hidden;
      grid-area: Children;
    }

    :host([hidden]) {
      height: 0;
      opacity: 0;
    }

    ::slotted(.branch.branch-vertical) {
      top: 0;
      bottom: 1.125rem;
    }
  `;

  // Stable numeric ID per TableGroupData object, used as repeat() key.
  private static _dataIds = new WeakMap<object, number>();
  private static _nextDataId = 0;

  private static _dataId(obj: object): number {
    let id = TableChildren._dataIds.get(obj);
    if (id === undefined) {
      id = TableChildren._nextDataId++;
      TableChildren._dataIds.set(obj, id);
    }
    return id;
  }

  // Cache of TableGroup elements keyed by their data object.
  // WeakMap ensures entries are GC'd when data objects are released.
  private _groupCache = new WeakMap<TableGroupData<T>, TableGroup<T>>();

  // Rows that carry an `id` are keyed by it instead, so their element survives
  // new data objects describing the same row. Pruned in `updated`.
  private _idCache = new Map<string, TableGroup<T>>();

  // Ids claimed by rows during the current render (first occurrence wins).
  private _claimedIds = new Map<TableGroupData<T>, string>();

  group = this.closest<TableGroup<T>>("bim-table-group");

  private _data: TableGroupData<T>[] = [];

  get data() {
    return this.group?.data.children ?? this._data;
  }

  set data(value: TableGroupData<T>[]) {
    this._data = value;
  }

  table = this.closest<Table<T>>("bim-table");

  /** The groups currently rendered by this list (direct children only). */
  get groupElements() {
    return Array.from(
      this.renderRoot.querySelectorAll<TableGroup<T>>("bim-table-group"),
    );
  }

  private _createGroup(groupData: TableGroupData<T>, depth: number) {
    // @ts-ignore
    const tg = document.createElement("bim-table-group") as TableGroup<T>;
    tg.table = this.table;
    tg.data = groupData;
    tg.depth = depth;
    return tg;
  }

  // repeat() keys: `id:<id>` for the first row with a given id among siblings,
  // the per-object numeric id otherwise (rows without id, or duplicated ids).
  private _keyOf = (groupData: TableGroupData<T>) => {
    const { id } = groupData;
    if (id != null) {
      const key = String(id);
      if (!this._claimedKeys.has(key)) {
        this._claimedKeys.add(key);
        this._claimedIds.set(groupData, key);
        return `id:${key}`;
      }
    }
    return TableChildren._dataId(groupData);
  };

  private _claimedKeys = new Set<string>();

  // ---- virtual tables (table.virtualRows), top level only ----
  // A set of group elements, never reordered in the page, each placed (absolutely) where its row goes. The rows in
  // view are drawn first, then the ones around them in the background, up to virtualPoolSize rows: a list that fits
  // ends up all drawn and scrolling changes nothing in the page. In a longer one, a row coming into view takes the
  // element of the row furthest from the view; nothing is created, removed or moved in the page.

  private get _virtual() {
    return !!this.table?.virtualRows && !this.group;
  }

  // Only a row that has drawn its cells for its current data has its real height.
  private static _drawn(tg: TableGroup<any>) {
    const row = tg.rowElement;
    return !!row && !row.isUpdatePending && !!row.shadowRoot?.querySelector("bim-table-cell");
  }

  private _pool: TableGroup<T>[] = [];
  private _expanded = new WeakMap<TableGroupData<T>, boolean>();
  private _heights = new WeakMap<TableGroupData<T>, number>();
  private _rowHeight = 0;
  private _window = { start: 0, end: 0 };
  private _scroller: HTMLElement | null = null;
  private _resize?: ResizeObserver;

  private _findScroller() {
    let el: Element | null = this;
    while (el) {
      const root = el.getRootNode() as ShadowRoot;
      el = el.parentElement ?? (root.host as Element | undefined) ?? null;
      if (el && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) return el as HTMLElement;
    }
    return document.scrollingElement as HTMLElement;
  }

  private _onScroll = () => {
    if (this._computeWindow()) this.requestUpdate();
  };

  private _heightOf(data: TableGroupData<T>) {
    return this._heights.get(data) ?? (this._rowHeight || 30);
  }

  // Which rows are within the view plus half a view above and below. True if that changed.
  private _computeWindow() {
    const rows = this.data;
    const scroller = this._scroller;
    if (!scroller) return false;
    const isPage = scroller === document.scrollingElement;
    const scrollerTop = isPage ? 0 : scroller.getBoundingClientRect().top;
    const viewTop = scrollerTop - this.getBoundingClientRect().top;
    const viewH = isPage ? window.innerHeight : scroller.clientHeight;
    const from = viewTop - viewH / 2;
    const to = viewTop + viewH * 1.5;
    let y = 0;
    let start = rows.length;
    let end = rows.length;
    for (let i = 0; i < rows.length; i++) {
      if (y >= to) { end = i; break; }
      const h = this._heightOf(rows[i]);
      if (start === rows.length && y + h > from) start = i;
      y += h;
    }
    if (start > end) start = end;
    if (start === this._window.start && end === this._window.end) return false;
    this._window = { start, end };
    return true;
  }

  private _virtualReady = false;

  // Set up on the first virtual render (the table assigns itself to this list after it is connected).
  private _setupVirtual() {
    if (this._virtualReady) return;
    this._virtualReady = true;
    this._resize = new ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        const tg = entry.target as TableGroup<T>;
        const h = tg.offsetHeight;
        if (!h || tg.style.display === "none" || !TableChildren._drawn(tg)) continue;
        if (tg.childrenHidden) this._rowHeight = h;
        if (this._heights.get(tg.data) !== h) { this._heights.set(tg.data, h); changed = true; }
      }
      if (changed) { this._computeWindow(); this.requestUpdate(); }
    });
    for (const tg of this._pool) this._resize.observe(tg);
    // once the table is laid out
    requestAnimationFrame(() => {
      if (!this.isConnected) return;
      this._scroller = this._findScroller();
      const target = this._scroller === document.scrollingElement ? window : this._scroller;
      target.addEventListener("scroll", this._onScroll, { passive: true });
      this._onScroll();
    });
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._virtualReady = false;
    if (this._scroller) {
      const target = this._scroller === document.scrollingElement ? window : this._scroller;
      target.removeEventListener("scroll", this._onScroll);
      this._scroller = null;
    }
    this._resize?.disconnect();
  }

  /**
   * Most rows a virtual table keeps drawn. Up to this many, every row ends up drawn (the ones out of view in the
   * background, a few at a time) and scrolling changes nothing in the page. Past it, the rows coming into view take
   * the elements of the rows furthest from it.
   */
  static virtualPoolSize = 150;

  // Rows drawn ahead in the background, around the window, while the pool can still grow.
  private _ahead = 0;
  private _aheadScheduled = false;

  private _scheduleAhead() {
    if (this._aheadScheduled) return;
    this._aheadScheduled = true;
    window.setTimeout(() => {
      this._aheadScheduled = false;
      if (!this.isConnected) return;
      // what is in view is drawn first: nothing ahead until it is
      const { start, end } = this._window;
      const inView = this._pool.filter((tg) => tg.style.display !== "none" && this._indexInView(tg, start, end));
      if (inView.some((tg) => !TableChildren._drawn(tg))) { this._scheduleAhead(); return; }
      this._ahead += 10;
      this.requestUpdate();
    }, 16);
  }

  private _indexInView(tg: TableGroup<T>, start: number, end: number) {
    const i = this.data.indexOf(tg.data);
    return i >= start && i < end;
  }

  private _newPoolElement(row: TableGroupData<T>, depth: number) {
    const tg = this._createGroup(row, depth);
    tg.style.position = "absolute";
    tg.style.top = "0";
    tg.style.left = "0";
    tg.style.right = "0";
    this._pool.push(tg);
    this._resize?.observe(tg);
    return tg;
  }

  private _bind(tg: TableGroup<T>, row: TableGroupData<T>, depth: number) {
    // the row leaving keeps its expanded/collapsed state for when it comes back (rows without id too)
    this._expanded.set(tg.data, !tg.childrenHidden);
    tg.rebind(row, depth, this._expanded.get(row));
  }

  private _renderWindow(depth: number) {
    const rows = this.data;
    const cap = Math.max(TableChildren.virtualPoolSize, 1);
    if (this._scroller) this._computeWindow();
    else this._window = { start: 0, end: Math.min(rows.length, 40) };
    const { start, end } = this._window;
    const index = new Map<TableGroupData<T>, number>();
    rows.forEach((row, i) => { if (!index.has(row)) index.set(row, i); });

    // which element shows which row; elements whose row is gone are free
    const elementOf = new Map<TableGroupData<T>, TableGroup<T>>();
    const free: TableGroup<T>[] = [];
    for (const tg of this._pool) {
      if (index.has(tg.data) && !elementOf.has(tg.data)) elementOf.set(tg.data, tg);
      else free.push(tg);
    }
    const take = (row: TableGroupData<T>, recycle: boolean) => {
      let tg = free.pop();
      if (!tg && this._pool.length < cap) return this._newPoolElement(row, depth);
      if (!tg && recycle) {
        // the element of the row furthest from the window
        let far = -1;
        let best: TableGroup<T> | undefined;
        for (const [data, el] of elementOf) {
          const i = index.get(data)!;
          if (i >= start && i < end) continue;
          const d = i < start ? start - i : i - end + 1;
          if (d > far) { far = d; best = el; }
        }
        if (best) { elementOf.delete(best.data); tg = best; }
      }
      if (tg) this._bind(tg, row, depth);
      return tg;
    };
    // the window first: it is what is seen
    for (let i = start; i < end; i++) {
      const row = rows[i];
      if (elementOf.has(row)) continue;
      const tg = take(row, true);
      if (tg) elementOf.set(row, tg);
    }
    // then rows around it, drawn ahead while the pool can still grow (never taking a drawn row's element)
    if (this._ahead > 0) {
      let added = 0;
      for (let k = 1; added < this._ahead && (start - k >= 0 || end - 1 + k < rows.length); k++) {
        for (const i of [end - 1 + k, start - k]) {
          if (i < 0 || i >= rows.length || elementOf.has(rows[i])) continue;
          if (!free.length && this._pool.length >= cap) break;
          const tg = take(rows[i], false);
          if (tg) { elementOf.set(rows[i], tg); added++; }
        }
        if (!free.length && this._pool.length >= cap) break;
      }
      this._ahead = 0;
    }
    if (elementOf.size < Math.min(cap, rows.length)) this._scheduleAhead();

    // every element where its row goes
    let y = 0;
    for (const row of rows) {
      const tg = elementOf.get(row);
      if (tg) {
        if (tg.style.display) tg.style.display = "";
        const t = `translateY(${y}px)`;
        if (tg.style.transform !== t) tg.style.transform = t;
      }
      y += this._heightOf(row);
    }
    for (const tg of free) if (tg.style.display !== "none") tg.style.display = "none";
    return html`<slot></slot>
      <div style="position: relative; height: ${y}px">${this._pool}</div>`;
  }

  protected render() {
    this._claimedIds.clear();
    this._claimedKeys.clear();
    const depth = (this.group?.depth ?? -1) + 1;
    if (this._virtual) {
      this._setupVirtual();
      return this._renderWindow(depth);
    }
    return html`
      <slot></slot>
      ${repeat(
        this.data,
        this._keyOf,
        (groupData) => {
          const id = this._claimedIds.get(groupData);
          if (id !== undefined) {
            let tg = this._idCache.get(id);
            if (!tg) {
              tg = this._createGroup(groupData, depth);
              this._idCache.set(id, tg);
            } else {
              tg.reuse(groupData, depth);
            }
            return tg;
          }
          let tg = this._groupCache.get(groupData);
          if (!tg) {
            tg = this._createGroup(groupData, depth);
            this._groupCache.set(groupData, tg);
          }
          return tg;
        },
      )}
    `;
  }

  // Virtual tables: the rows in the window are measured after each render (a row that takes another row's data
  // keeps its size, so a size observer alone would not report it).
  private _measureWindow() {
    let changed = false;
    for (const tg of this._pool) {
      if (tg.style.display === "none" || !TableChildren._drawn(tg)) continue;
      const h = tg.offsetHeight;
      if (!h) continue;
      if (tg.childrenHidden) this._rowHeight = h;
      if (this._heights.get(tg.data) !== h) {
        this._heights.set(tg.data, h);
        changed = true;
      }
    }
    if (changed) {
      this._computeWindow();
      this.requestUpdate();
    }
  }

  protected updated() {
    if (this._virtual) this._measureWindow();
    // Drop the elements of ids that are no longer present among the siblings.
    for (const key of this._idCache.keys()) {
      if (!this._claimedKeys.has(key)) this._idCache.delete(key);
    }
  }
}
