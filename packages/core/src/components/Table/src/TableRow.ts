import { LitElement, PropertyValues, css, html, nothing } from "lit";
import { columnWidthVar } from "./column-width";
import { property, state } from "lit/decorators.js";
import { Table, TableGroup } from "../index";
import { TableCell } from "./TableCell";
import {
  TableRowData,
  CellCreatedEventDetail,
  RowSelectedEventDetail,
  RowDeselectedEventDetail,
  TableDataTransform,
} from "./types";
import { Checkbox } from "../../Checkbox";

// Rows of tables with keepRowsDrawn that start off-screen are drawn in the background, 10 every 16 ms, so scrolling
// finds them already drawn. Not in idle time: with some browser extensions the page is never idle, and an idle queue
// drew one row per second.
const rowsToDraw: TableRow<any>[] = [];
let rowDrawScheduled = false;
const drawQueuedRows = () => {
  rowDrawScheduled = false;
  for (let drawn = 0; rowsToDraw.length && drawn < 10; drawn++) rowsToDraw.shift()!.drawNow();
  if (rowsToDraw.length) scheduleRowDraw();
};
const scheduleRowDraw = () => {
  if (rowDrawScheduled) return;
  rowDrawScheduled = true;
  window.setTimeout(drawQueuedRows, 16);
};
const queueRowDraw = (row: TableRow<any>) => {
  rowsToDraw.push(row);
  scheduleRowDraw();
};

export class TableRow<T extends TableRowData> extends LitElement {
  /**
   * CSS styles for the component.
   */
  static styles = css`
    :host {
      position: relative;
      grid-area: Data;
      display: grid;
      min-height: var(--bim-table-row--min-h, 30px);
      /* Only what a hover or a selection changes: "all" animated the column
         widths too, so a column dragged from a flexible width only jumped
         once the pointer stopped (Antonio, 17-10). */
      transition: background-color 0.15s, color 0.15s;
      gap: var(--bim-table-row--gap, 4px);
      /* Off by default; consumers opt into row dividers by setting the
         bim-table-row--border-bottom token on the bim-table host
         (e.g. 1px solid #2d2d33). */
      border-bottom: var(--bim-table-row--border-bottom, none);
    }

    ::slotted(.branch.branch-vertical) {
      top: 50%;
      bottom: 0;
    }

    :host([selected]) {
      background-color: color-mix(in lab, var(--bim-ui_bg-contrast-20) 30%, var(--bim-ui_bg-contrast-70) 10%);
    }

    /* Chosen by clicking (click-select): the one purple every choice has (the active buttons', the tabs'), not the
       hover's grey nor a darker mix of it. */
    :host([selected][click-chosen]) {
      background-color: var(--bim-ui_main-base);
      color: var(--bim-ui_main-contrast, #fff);
      --bim-label--c: var(--bim-ui_main-contrast, #fff);
    }

    :host([is-header]) {
      min-height: auto;
      height: var(--bim-ui_size-10xl);
      border-bottom: 1px solid var(--bim-ui_bg-contrast-20);
    }
  `;

  @property({ type: Boolean, reflect: true })
  selected = false;

  get columns() {
    return this.table?.columns ?? [];
  }

  // @property({ attribute: false })
  // hiddenColumns: (keyof T)[] = [];

  get hiddenColumns() {
    return this.table?.hiddenColumns ?? [];
  }

  group: TableGroup<T> | null = null;

  get groupData() {
    return this.group?.data;
  }

  private _data: Partial<T> = {};

  get data() {
    return this.group?.data.data ?? this._data;
  }

  set data(value: Partial<T>) {
    this._data = value;
  }

  @property({ type: Boolean, attribute: "is-header", reflect: true })
  isHeader = false;

  table: Table<T> | null = null;

  private onTableColumnsChange = () => {
    if (!this.table) return;
    this.requestUpdate();
  };

  private _cellCache = new Map<string, TableCell<T>>();

  @state()
  private _intersecting = false;

  // private _cacheTimeout?: number
  private _intersectTimeout?: number;
  // A row draws its cells as soon as it comes near the view. It used to wait 250 ms the first time, and to start only
  // 36 px before showing, so scrolling a long table showed empty rows that filled in afterwards (2,000 rows: 680–780 ms
  // until a new screen was filled, empty rows in 100 of 120 frames of a steady scroll). Prepared one screen ahead and
  // with no wait, a new screen is filled in 240–390 ms and empty rows show in 10–21 of 120 frames, with the same
  // frame times.
  private _timeOutDelay = 0;

  private _observer = new IntersectionObserver(
    (entries) => {
      // virtual tables draw their rows by themselves: a row coming into or out of view changes nothing (setting
      // this state would draw the row's cells again for nothing)
      if (this.table?.virtualRows) return;
      window.clearTimeout(this._intersectTimeout);
      this._intersectTimeout = undefined;
      if (entries[0].isIntersecting) {
        if (this._timeOutDelay <= 0) {
          this._intersecting = true;
          return;
        }
        this._intersectTimeout = window.setTimeout(() => {
          this._intersecting = true;
        }, this._timeOutDelay);
      } else if (!this.table?.keepRowsDrawn) {
        this._intersecting = false;
      }
    },
    { rootMargin: "100% 0px" },
  );

  private get _isSelected() {
    return this.table?.selection.has(this.data);
  }

  private _isRangeClick = false;

  /** A row clicked in a table that chooses by clicking (`click-select`): see {@link Table.clickSelect}. */
  private _onRowClick = (e: MouseEvent) => {
    const table = this.table;
    if (!table?.clickSelect || this.isHeader || !this.data) return;
    // (What is clicked inside a row that does something of its own is left to it.)
    const inside = e.composedPath().slice(0, e.composedPath().indexOf(this));
    if (inside.some((n) => n instanceof HTMLElement && /^(BIM-BUTTON|BIM-CHECKBOX|BIM-DROPDOWN|BIM-TEXT-INPUT|BIM-NUMBER-INPUT|INPUT|A|BUTTON|SELECT|TEXTAREA)$/.test(n.tagName))) return;
    const flat = Table.flattenData<T>(table.value).map((entry) => entry.data);
    const anchor = table._lastSelectedData;
    if (e.shiftKey && anchor && flat.includes(anchor)) {
      const [a, b] = [flat.indexOf(anchor), flat.indexOf(this.data)].sort((x, y) => x - y);
      // (With Ctrl as well, the run is added to what was chosen; alone, it is the choice.)
      if (!(e.ctrlKey || e.metaKey)) table.selection.clear();
      table.selection.add(...flat.slice(a, b + 1));
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      if (table.selection.has(this.data)) table.selection.delete(this.data);
      else table.selection.add(this.data);
    } else {
      table.selection.clear();
      table.selection.add(this.data);
    }
    table._lastSelectedData = this.data;
  };

  private _onCheckboxClick = (e: MouseEvent) => {
    e.stopPropagation()
    const key = this.table?.rangeSelectKey ?? "ctrlKey";
    this._isRangeClick = e[key];
  };

  private onSelectionChange(e: Event) {
    if (!this.table) return;
    const target = e.target as Checkbox;
    if (!this.isHeader) this.selected = target.value;

    if (target.value) {
      if (
        !this.isHeader &&
        this._isRangeClick &&
        this.table._lastSelectedData
      ) {
        const flat = Table.flattenData<T>(this.table.value).map(
          (entry) => entry.data,
        );
        const anchorIdx = flat.indexOf(this.table._lastSelectedData);
        const currentIdx = flat.indexOf(this.data);

        if (anchorIdx !== -1 && currentIdx !== -1) {
          const [start, end] =
            anchorIdx < currentIdx
              ? [anchorIdx, currentIdx]
              : [currentIdx, anchorIdx];
          this.table.selection.add(...flat.slice(start, end + 1));
        }
      } else {
        let data = [this.data];
        if (this.isHeader) {
          data = Table.flattenData<T>(this.table.value).map(
            (entry) => entry.data,
          );
        }
        this.table.selection.add(...data);
        if (this.isHeader) {
          this.table.dispatchEvent(
            new CustomEvent<RowSelectedEventDetail<T>>("rowselected", {
              detail: {
                data: this.data,
              },
            }),
          );
        }

        if (!this.isHeader) {
          this.table._lastSelectedData = this.data;
        }
      }
    } else {
      if (this.isHeader) {
        this.table.selection.clear();
      } else {
        this.table.selection.delete(this.data);
        this.table.dispatchEvent(
          new CustomEvent<RowDeselectedEventDetail<T>>("rowdeselected", {
            detail: {
              data: this.data,
            },
          }),
        );
      }
    }

    this._isRangeClick = false;
  }

  protected firstUpdated(_changedProperties: PropertyValues) {
    super.firstUpdated(_changedProperties);
    queueMicrotask(() => {
      if (!this.isConnected) return;
      const rect = this.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        this._intersecting = true;
      }
      this._observer.observe(this);
      if (!this._intersecting && this.table?.keepRowsDrawn) queueRowDraw(this);
    });
  }

  /** Draws the row now if it was not drawn yet (used to draw off-screen rows in the background). */
  drawNow() {
    if (this.isConnected && !this._intersecting) this._intersecting = true;
  }

  private _headerCheckboxUpdatePending = false;

  private _updateHeaderCheckbox() {
    if (this._headerCheckboxUpdatePending) return;
    this._headerCheckboxUpdatePending = true;
    requestAnimationFrame(() => {
      this._headerCheckboxUpdatePending = false;
      const checkbox = this.renderRoot.querySelector<Checkbox>("bim-checkbox");
      if (!checkbox || !this.table) return;
      const visibleData = Table.flattenData(this.table.value).map(e => e.data);
      const selectedCount = visibleData.filter(d => this.table!.selection.has(d)).length;
      checkbox.checked = selectedCount > 0 && selectedCount === visibleData.length;
      checkbox.indeterminate = selectedCount > 0 && !checkbox.checked;
    });
  }

  private _onDataSelected = () => {
    if (this.isHeader) { this._updateHeaderCheckbox(); return; }
    this.toggleAttribute("selected", this.table?.selection.has(this.data));
    this.toggleAttribute("click-chosen", !!this.table?.clickSelect);
  };

  private _onDataDeselected = () => {
    if (this.isHeader) { this._updateHeaderCheckbox(); return; }
    if (!this.table?.selection.has(this.data)) this.removeAttribute("selected");
  };

  private _onDataSelectionCleared = () => {
    if (this.isHeader) { this._updateHeaderCheckbox(); return; }
    this.removeAttribute("selected");
  };

  connectedCallback() {
    super.connectedCallback();
    this.addEventListener("click", this._onRowClick);
    if (!this.table) return;
    this.table.addEventListener("dataselected", this._onDataSelected);
    this.table.addEventListener("datadeselected", this._onDataDeselected);
    this.table.addEventListener(
      "dataselectioncleared",
      this._onDataSelectionCleared,
    );
    this.toggleAttribute("selected", this._isSelected);
    this.table.addEventListener("columnschange", this.onTableColumnsChange);
    if (this._disconnectPending) {
      // Moved inside the DOM (not discarded): keep data/table and observe again.
      this._disconnectPending = false;
      if (this.hasUpdated) this._observer.observe(this);
    }
  }

  // True between a disconnect and the microtask that finalises it; a reconnect while
  // pending is a DOM move (repeat() reordering) and must not lose data/table.
  private _disconnectPending = false;

  disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener("click", this._onRowClick);
    this._observer.unobserve(this);
    this.table?.removeEventListener("dataselected", this._onDataSelected);
    this.table?.removeEventListener("datadeselected", this._onDataDeselected);
    this.table?.removeEventListener(
      "dataselectioncleared",
      this._onDataSelectionCleared,
    );
    this._disconnectPending = true;
    queueMicrotask(() => {
      if (!this._disconnectPending) return;
      this._disconnectPending = false;
      this.data = {};
      this.table = null;
    });
  }

  @state()
  dataTransform: TableDataTransform<T> | null = null;

  private _interval: number | null = null;

  private clearDataTransform = () => {
    this.dataTransform = null;
    if (this._interval === null) return;
    clearInterval(this._interval);
    this._interval = null;
  };

  applyAdaptativeDataTransform(dataTransform: TableDataTransform<T>) {
    this.addEventListener("pointerenter", () => {
      this.dataTransform = dataTransform;
      this._interval = window.setInterval(() => {
        if (this.matches(":hover")) return;
        this.clearDataTransform();
      }, 50);
    });
  }

  protected render() {
    if (!(this.table && (this._intersecting || this.table.virtualRows))) return html`${nothing}`;
    if (this.table.virtualRows && !this.isHeader) {
      // a row element that took another row's data shows that row's selection, not the previous one's
      const selected = !!this._isSelected;
      if (this.hasAttribute("selected") !== selected) this.toggleAttribute("selected", selected);
      if (selected && this.hasAttribute("click-chosen") !== !!this.table.clickSelect)
        this.toggleAttribute("click-chosen", !!this.table.clickSelect);
    }
    const filtered = this.columns.filter(c => !this.hiddenColumns.includes(c.name as string));
    const columnNames = filtered.map(c => c.name);
    // Each width through a variable of its column (`columnWidthVar`): a column
    // being dragged wider changes only that variable, and no row renders again.
    const columnWidths = filtered.map(c => `var(${columnWidthVar(c.name as string)}, ${c.width})`);
    this.style.gridTemplateAreas = `"${this.table.selectableRows ? "Selection" : ""} ${columnNames.join(" ")}"`;
    this.style.gridTemplateColumns = `${this.table.selectableRows ? "1.6rem" : ""} ${columnWidths.join(" ")}`;

    let headerChecked = false;
    let headerIndeterminate = false;
    if (this.isHeader && this.table.selectableRows) {
      const visibleData = Table.flattenData(this.table.value).map(e => e.data);
      const selectedCount = visibleData.filter(d => this.table!.selection.has(d)).length;
      headerChecked = selectedCount > 0 && selectedCount === visibleData.length;
      headerIndeterminate = selectedCount > 0 && !headerChecked;
    }

    const indentation = this.table.getRowIndentation(this.data) ?? 0;
    const cells: Element[] = [];
    let data = this.data;
    if (this.groupData?._isComputedGroup) {
      const visibleColumns = this.table.dataKeys.filter(
        (key) => !this.table?.hiddenColumns.includes(key),
      );
      for (const column of visibleColumns) {
        if (columnNames.indexOf(column) === 0) continue;
        (data as any)[column] = "";
      }
    }
    for (const column in data) {
      if (
        !this.groupData?._isComputedGroup &&
        this.hiddenColumns.includes(column)
      )
        continue;

      // Virtual tables reuse each column's cell when the row takes another row's data: only what differs changes in
      // the page. ("cellcreated" is sent when a cell is made, not when it is reused.)
      const reused = this.table.virtualRows && !this.isHeader ? this._cellCache.get(column) : undefined;
      const cell = reused ?? (document.createElement("bim-table-cell") as TableCell<T>);
      if (this.table.virtualRows && !this.isHeader) this._cellCache.set(column, cell);
      cell.group = this.group;
      cell.table = this.table;
      cell.row = this;
      cell.column = column;
      const columnIndex =
        this.group?.data._isComputedGroup &&
        this.table.groupedBy.includes(column)
          ? 0
          : columnNames.indexOf(column);
      if (columnIndex === 0) {
        const margin = this.table.noIndentation
          ? "0"
          : `calc(${indentation} * var(--bim-table--indent-step, 1rem) + 0.9375rem)`;
        if (cell.style.marginLeft !== margin) cell.style.marginLeft = margin;
      }
      if (cell.getAttribute("data-column-index") !== String(columnIndex))
        cell.setAttribute("data-column-index", String(columnIndex));
      const noIndent = columnIndex === 0 && this.table.noIndentation;
      if (cell.hasAttribute("data-no-indentation") !== noIndent)
        cell.toggleAttribute("data-no-indentation", noIndent);
      if (cell.hasAttribute("data-cell-header") !== this.isHeader)
        cell.toggleAttribute("data-cell-header", this.isHeader);
      cell.rowData = this.data;
      if (reused) cell.requestUpdate();
      else
        this.table.dispatchEvent(
          new CustomEvent<CellCreatedEventDetail<T>>("cellcreated", {
            detail: { cell },
          }),
        );

      cells.push(cell);
    }

    this._timeOutDelay = 0;

    return html`
      ${this.table.selectableRows
        ? html`<bim-checkbox
            @click=${this._onCheckboxClick}
            @change=${this.onSelectionChange}
            .checked=${this.isHeader ? headerChecked : (this._isSelected ?? false)}
            .indeterminate=${headerIndeterminate}
            .disabled=${this.table.rowsSelectionDisabled}
            style="align-self: center; justify-self: center"
          ></bim-checkbox>`
        : null}
      ${cells}
      <slot></slot>
    `;
  }
}
