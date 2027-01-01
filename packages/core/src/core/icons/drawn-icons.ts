import { Manager } from "../Manager";

// Icons no family has as we need them, drawn here as tabler draws: one stroke 2 wide, round ends, no fill, on a
// 24 grid, so they stand among the rest as one family (Antonio, 19-11: «me gustaría que los iconos fueran más
// uniformes»: lineal, sencillo). A CLOSED list: a drawing is added here, by hand, and asked for as `drawn:<name>`.
// Each is lines (`M x y L x y … [Z]`) and, where it needs them, circles `[cx, cy, r]`.
type Drawing = { paths: string[]; circles?: [number, number, number][] };

const DRAWINGS: Record<string, Drawing> = {
  // A thick plate in perspective: the top a rhombus, the two front faces under it, the near edge between.
  slab: { paths: ["M12 5.5 L21 10 L12 14.5 L3 10 Z", "M3 10 L3 14 L12 18.5 L21 14 L21 10", "M12 14.5 L12 18.5"] },
  // A box seen from a corner with its two back flaps open: any thing placed whole.
  "box-open": {
    paths: [
      "M4 10 L12 14 L20 10",
      "M4 10 L12 6 L20 10",
      "M4 10 L2 6 L10 2 L12 6",
      "M20 10 L22 6 L14 2 L12 6",
      "M4 10 L4 17 L12 21 L20 17 L20 10",
      "M12 14 L12 21",
    ],
  },
  // A handrail on two posts, a bottom rail and two balusters.
  railing: { paths: ["M3 6 L21 6", "M3 17 L21 17", "M5 6 L5 21", "M19 6 L19 21", "M9.67 6 L9.67 17", "M14.33 6 L14.33 17"] },
  // A corner in section, with the board that runs along it.
  trim: { paths: ["M4 3 L4 21 L21 21", "M4 9 L8 9 L8 14 L12 17 L12 21"] },
  // The slope, as a wedge.
  ramp: { paths: ["M3 19 L21 19 L21 8 Z"] },
  // A pitched roof with its thickness.
  roof: { paths: ["M2 13 L12 5 L22 13 L22 17 L12 9 L2 17 Z"] },
  // A wall as two courses of bricks, plain (tabler's has too many).
  wall: { paths: ["M3 6 L21 6 L21 18 L3 18 Z", "M3 12 L21 12", "M10 6 L10 12", "M14 12 L14 18"] },
  // The ground as two peaks (tabler's mountain read as a volcano, Antonio 19-11).
  ground: { paths: ["M2 19 L9 7 L12.34 12.73", "M12.34 12.73 L15.5 8 L22 19", "M2 19 L22 19"] },
  // A wall of glass: its frame, two mullions and a transom.
  "curtain-wall": { paths: ["M3 4 L21 4 L21 20 L3 20 Z", "M9 4 L9 20", "M15 4 L15 20", "M3 10 L21 10"] },
  // One pane of it, between its bars, with the light on it.
  "curtain-panel": { paths: ["M6 2.5 L6 21.5", "M18 2.5 L18 21.5", "M2.5 6 L21.5 6", "M2.5 18 L21.5 18", "M9.5 12.5 L12.5 9.5", "M11.5 14.5 L14.5 11.5"] },
  // One bar of it, its glass either side.
  "curtain-bar": { paths: ["M9.5 2.5 L14.5 2.5 L14.5 21.5 L9.5 21.5 Z", "M2.5 7 L9.5 7", "M2.5 17 L9.5 17", "M14.5 7 L21.5 7", "M14.5 17 L21.5 17"] },
  // A cupboard: its two doors, their handles and its feet.
  casework: { paths: ["M4 3 L20 3 L20 19 L4 19 Z", "M12 3 L12 19", "M9 10 L9 12", "M15 10 L15 12", "M6 19 L6 21.5", "M18 19 L18 21.5"] },
  // A bar that leans.
  member: { paths: ["M3.5 17 L17 3.5 L20.5 7 L7 20.5 Z"] },
  // A ceiling hung from over it.
  ceiling: { paths: ["M2.5 10 L21.5 10 L18.5 18 L5.5 18 Z", "M12 10 L12 18", "M7 10 L7 4", "M17 10 L17 4"] },
  // A wall with a hole through it.
  opening: { paths: ["M3 4 L21 4 L21 20 L3 20 Z", "M8.5 8.5 L15.5 8.5 L15.5 15.5 L8.5 15.5 Z", "M8.5 15.5 L15.5 8.5"] },
  // A plane seen from over it, and which way it looks.
  "work-plane": { paths: ["M12 9 L21.5 14.5 L12 20 L2.5 14.5 Z", "M12 14.5 L12 3", "M9.5 5.5 L12 3 L14.5 5.5"] },
  // A duct that turns, and one with its damper.
  "duct-fitting": { paths: ["M3 4 L12 4 L20 12 L20 21 L11 21 L11 16 L8 13 L3 13 Z"] },
  damper: { paths: ["M2.5 6 L21.5 6", "M2.5 18 L21.5 18", "M8 15.5 L16 8.5"] },
  // A column: its shaft between a capital and a base.
  column: { paths: ["M7 4 L17 4", "M7 20 L17 20", "M10 4 L10 20", "M14 4 L14 20"] },
  // A beam on its two supports.
  beam: { paths: ["M3 8 L21 8 L21 12 L3 12 Z", "M6 12 L6 20", "M18 12 L18 20"] },
  // A bay and the beams across it at a spacing.
  "beam-system": { paths: ["M4 4 L20 4 L20 20 L4 20 Z", "M9.33 4 L9.33 20", "M14.67 4 L14.67 20"] },
  // A brace between two columns.
  brace: { paths: ["M4 3 L4 21", "M20 3 L20 21", "M4 19 L20 5", "M4 5 L20 19"] },
  // A column standing on its base plate, two anchors through it.
  "base-plate": { paths: ["M10 3 L10 15", "M14 3 L14 15", "M3 15 L21 15 L21 18 L3 18 Z", "M6 18 L6 21", "M18 18 L18 21"] },
  // A beam's end against its plate.
  "end-plate": { paths: ["M3 8 L15 8", "M3 16 L15 16", "M15 4 L19 4 L19 20 L15 20 Z"] },
  // Two members joined, the joint's plate over them.
  splice: { paths: ["M3 9 L21 9", "M3 15 L21 15", "M8 6 L16 6 L16 18 L8 18 Z", "M12 9 L12 15"] },
  // A column on its pad.
  footing: { paths: ["M10 3 L10 13", "M14 3 L14 13", "M4 13 L20 13 L20 19 L4 19 Z"] },
  // A wall on its strip.
  "strip-footing": { paths: ["M7 3 L7 13", "M17 3 L17 13", "M7 8 L17 8", "M3 13 L21 13 L21 18 L3 18 Z"] },
  // A pile under its cap, pointed.
  pile: { paths: ["M5 3 L19 3 L19 7 L5 7 Z", "M10 7 L10 18 L12 21 L14 18 L14 7"] },
  // A bar with its two hooks.
  rebar: { paths: ["M7 9 L4 6", "M4 6 L4 15 L20 15 L20 6", "M20 6 L17 9"] },
  // A host reinforced: its outline, the bars along inside it (beside Rebar in Structure: not the same icon).
  reinforce: { paths: ["M3 6 L21 6 L21 18 L3 18 Z", "M6 10 L18 10", "M6 14 L18 14"] },
  // A run: a pipe, a tube seen aslant, its open mouth round at one end (Antonio 23-12: «el icono de tubería debería parecerse más a una
  // tubería»; two lines between two bars read as a ladder or a hash).
  run: { paths: ["M5 8 L18 8", "M5 16 L18 16", "M5 8 A2.5 4 0 0 0 5 16", "M18 8 A2.5 4 0 1 1 18 16 A2.5 4 0 1 1 18 8"] },
  // A duct: its rectangular section run along, its flanges either end (beside the pipe in air conditioning, Antonio 21-12: not the same icon).
  duct: { paths: ["M3 7 L21 7 L21 17 L3 17 Z", "M7 5 L7 19", "M17 5 L17 19"] },
  // A valve: the bow tie and its stem.
  valve: { paths: ["M3 7 L3 17 L21 7 L21 17 Z", "M12 12 L12 5", "M9 5 L15 5"] },
  // A run into another: the branch meeting the main.
  "connect-into": { paths: ["M3 16 L21 16", "M12 16 L12 4", "M9 7 L12 4 L15 7"] },
  // A cable tray: its ladder, two rails and the rungs between (beside the conduit in Electrical: no bar has one icon twice, Antonio 21-12).
  tray: { paths: ["M3 8 L21 8", "M3 16 L21 16", "M7 8 L7 16", "M12 8 L12 16", "M17 8 L17 16"] },
  // A conduit: a thin tube round its elbow.
  conduit: { paths: ["M3 13 L9 13 C 12 13, 13 12, 13 9 L13 3", "M3 19 L9 19 C 15 19, 19 15, 19 9 L19 3"] },
  // A circuit: its loop, a switch open in it.
  circuit: { paths: ["M9 5 L4 5 L4 19 L20 19 L20 5 L15 5", "M9 5 L14 2"], circles: [[9, 5, 1], [15, 5, 1]] },
  // A wire between two devices.
  wire: { paths: ["M5 17 C 8 6, 16 6, 19 17"], circles: [[5, 18.5, 1.5], [19, 18.5, 1.5]] },
  // A sprinkler: its drop, the deflector and the spray.
  sprinkler: { paths: ["M12 3 L12 9", "M9 9 L15 9 L13.5 12 L10.5 12 Z", "M12 15 L12 20", "M8.5 14 L6 18", "M15.5 14 L18 18"] },
};

const body = ({ paths, circles = [] }: Drawing) =>
  `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths
    .map((d) => `<path d="${d}"/>`)
    .join("")}${circles.map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`).join("")}</g>`;

/** The names drawn here, each asked for as `drawn:<name>`. */
export const DRAWN = Object.keys(DRAWINGS);

// Registered once, as `drawn:<name>`. Idempotent: iconify merges.
Manager.addIconsCollection(
  Object.fromEntries(DRAWN.map((name) => [name, { body: body(DRAWINGS[name]) }])),
  { prefix: "drawn" },
);
