import { Badge } from "./Badge";
import { Button } from "./Button";
import { ButtonGroup } from "./ButtonGroup";
import { Checkbox } from "./Checkbox";
import { ColorInput } from "./ColorInput";
import { DateInput } from "./DateInput";
import { InlineConfirm } from "./InlineConfirm";
import { ContextMenu } from "./ContextMenu";
import { Dropdown } from "./Dropdown";
import { EmptyState } from "./EmptyState";
import { FileIcon } from "./FileIcon";
import { ElementCreatedEventDetail, Grid } from "./Grid";
import { Icon } from "./Icon";
import { Input } from "./Input";
import { Label } from "./Label";
import { NumberInput } from "./NumberInput";
import { Option } from "./Option";
import { Panel, PanelSection } from "./Panel";
import { Selector } from "./Selector";
import {
  Table,
  TableRow,
  TableCell,
  TableChildren,
  TableGroup,
  CellCreatedEventDetail,
  RowCreatedEventDetail,
  RowSelectedEventDetail,
  RowDeselectedEventDetail,
  TableRowData,
  DataSelectedEventDetail,
} from "./Table";
import { Tabs, Tab } from "./Tabs";
import { TextInput } from "./TextInput";
import { Toolbar, ToolbarGroup, ToolbarSection } from "./Toolbar";
import { Viewport } from "./Viewport";
import { ChartLegend } from "./ChartLegend";
import { Chart, DataClickDetail } from "./Chart";
import { Tooltip } from "./Tooltip";
import { Slider, SliderChangedEventDetail } from "./Slider";
import { PaperSpace } from "./PaperSpace";
import { Modal } from "./Modal";
import { SortableList } from "./SortableList";
import { ToolStatus } from "./ToolStatus";

/**
 * Extends the global HTMLElementTagNameMap interface to include custom element tags.
 * This allows TypeScript to recognize and validate these custom elements.
 */
declare global {
  interface HTMLElementTagNameMap {
    "bim-badge": Badge;
    "bim-button": Button;
    "bim-button-group": ButtonGroup;
    "bim-checkbox": Checkbox;
    "bim-color-input": ColorInput;
    "bim-date-input": DateInput;
    "bim-inline-confirm": InlineConfirm;
    "bim-context-menu": ContextMenu;
    "bim-dropdown": Dropdown;
    "bim-empty-state": EmptyState;
    "bim-file-icon": FileIcon;
    "bim-grid": Grid;
    "bim-icon": Icon;
    "bim-input": Input;
    "bim-label": Label;
    "bim-number-input": NumberInput;
    "bim-option": Option;
    "bim-panel": Panel;
    "bim-panel-section": PanelSection;
    "bim-selector": Selector;
    "bim-table": Table;
    "bim-tabs": Tabs;
    "bim-tab": Tab;
    "bim-table-cell": TableCell<TableRowData>;
    "bim-table-children": TableChildren<TableRowData>;
    "bim-table-group": TableGroup<TableRowData>;
    "bim-table-row": TableRow<TableRowData>;
    "bim-text-input": TextInput;
    "bim-toolbar": Toolbar;
    "bim-toolbar-group": ToolbarGroup;
    "bim-toolbar-section": ToolbarSection;
    "bim-viewport": Viewport;
    "bim-chart-legend": ChartLegend;
    "bim-chart": Chart;
    "bim-tooltip": Tooltip;
    "bim-slider": Slider;
    "bim-paper-space": PaperSpace;
    "bim-modal": Modal;
    "bim-sortable-list": SortableList;
    "bim-tool-status": ToolStatus;
  }

  /**
   * Extends the GlobalEventHandlersEventMap interface to include custom events.
   * This allows TypeScript to recognize and validate these custom events.
   */
  interface GlobalEventHandlersEventMap {
    connected: Event;
    disconnected: Event;
    childrenhidden: Event;
    layoutchange: Event;
    hiddenchange: Event;
    columnschange: Event;
    dataselectioncleared: Event;
    cellcreated: CustomEvent<CellCreatedEventDetail>;
    rowcreated: CustomEvent<RowCreatedEventDetail>;
    rowselected: CustomEvent<RowSelectedEventDetail>;
    rowdeselected: CustomEvent<RowDeselectedEventDetail>;
    elementcreated: CustomEvent<ElementCreatedEventDetail>;
    sectionclick: CustomEvent<DataClickDetail>;
    dataselected: CustomEvent<DataSelectedEventDetail>;
    datadeselected: CustomEvent<DataSelectedEventDetail>;
    sliderchange: CustomEvent<SliderChangedEventDetail>;
    sliderchangecommitted: CustomEvent<SliderChangedEventDetail>;
  }
}

export * from "./Badge";
export * from "./Button";
export * from "./ButtonGroup";
export * from "./Checkbox";
export * from "./ColorInput";
export * from "./DateInput";
export * from "./InlineConfirm";
export * from "./ContextMenu";
export * from "./Dropdown";
export * from "./EmptyState";
export * from "./FileIcon";
export * from "./Grid";
export * from "./Icon";
export * from "./Input";
export * from "./Label";
export * from "./NumberInput";
export * from "./Option";
export * from "./Panel/src/Panel";
export * from "./Panel/src/Section";
export * from "./Selector";
export * from "./Table";
export * from "./Tabs";
export * from "./TextInput";
export * from "./Toolbar/src/Toolbar";
export * from "./Toolbar/src/Group";
export * from "./Toolbar/src/Section";
export * from "./Viewport";
export * from "./ChartLegend";
export * from "./Chart";
export * from "./Tooltip";
export * from "./Slider";
export * from "./PaperSpace";
export * from "./Modal";
export * from "./SortableList";
export * from "./ToolStatus";
