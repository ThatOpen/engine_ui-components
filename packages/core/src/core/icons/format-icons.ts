import { Manager } from "../Manager";
import { FILE_ICON_FORMATS, fileIconBody, fileIconKey } from "../../components/FileIcon/src/table";

// Every file format as an iconify icon, `format:<ext>`, drawn from the one file-icon template
// (components/FileIcon/src/table.ts): a page with the extension on a band coloured by category. No maker's
// mark, letter or colour stands for a format (legal review before launch, 03-12): a file of somebody's format
// is still a file, and is drawn as one.

/** The formats of the table, and nothing else is registered up front; any other is registered when asked for. */
export const FORMATS_DRAWN = Object.keys(FILE_ICON_FORMATS);

export type FormatDrawn = string;

/**
 * FRAG keeps That Open's own isotype (Antonio, 18-10: «para el frag, usa el logo de That Open»; and 03-12: our
 * fragments keep the icons they have), the brand mark's two pieces as outlines: a ring open at its upper left
 * quarter, and that quarter lifted by the ring's thickness so its end stands on the ring's top end.
 */
const MARKS: Record<string, string> = {
  frag: (() => {
    const [cx, cy, R, r] = [12, 14.2, 8.5, 4.3];
    const lift = R - r;
    const q = cy - lift;
    const ring = `M${cx} ${cy - R}A${R} ${R} 0 1 1 ${cx - R} ${cy}L${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx} ${cy - r}Z`;
    const quarter = `M${cx - R} ${q}A${R} ${R} 0 0 1 ${cx} ${q - R}L${cx} ${q - r}A${r} ${r} 0 0 0 ${cx - r} ${q}Z`;
    return `<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${ring}"/><path d="${quarter}"/></g>`;
  })(),
};

const registered = new Set<string>();
const register = (keys: string[]) => {
  const fresh = keys.filter((key) => !registered.has(key));
  if (!fresh.length) return;
  // ("unknown" is the key of a file with no extension: drawn with "?".)
  Manager.addIconsCollection(
    Object.fromEntries(
      fresh.map((key) => [key, { body: MARKS[key] ?? fileIconBody(key === "unknown" ? "" : key) }]),
    ),
    { prefix: "format" },
  );
  for (const key of fresh) registered.add(key);
};
register([...FORMATS_DRAWN, "unknown"]);

/**
 * The icon of a file format (`format:ifc`), for `<bim-label icon>` and `<bim-icon icon>`. Accepts `"ifc"`, `".ifc"`
 * or `"Cabin.ifc"`. A format not in the table is registered before its name is returned (grey, with its own
 * letters): an unregistered name would make iconify ask its public API for it. Nothing given: `undefined`.
 */
export const formatIcon = (format?: string | null): string | undefined => {
  if (format === undefined || format === null) return undefined;
  const key = fileIconKey(format) || "unknown";
  register([key]);
  return `format:${key}`;
};

/**
 * @deprecated Kept so that code importing it still builds: it is no longer a
 * maker's mark (file icons are ours, by category, 03-12), only a rounded square.
 * Use `fileIconSvg()` / `<bim-file-icon>` instead.
 */
export const RHINO_MARK_PATH = "M5 1h14a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4Z";
