// The strokes that the icons are made of. Only the script that bakes the icons uses them, never the game itself.
export type G = CanvasRenderingContext2D;
export const INK = '#16313b';
export const PAPER = 'rgba(247,248,240,.92)';

/** One icon as it is drawn before it is baked. */
export interface Drawing {
  /** What the map asks for. */ name: string;
  /** Pixels in the baked picture for each unit of the drawing. */ scale: number;
  /** How far the drawing may reach from its foot, in units, to every side. Empty edges are cut off afterwards. */ reach: number;
  /** Width of the pale edge that lets it read on any colour of land, in units. */ rim?: number;
  /** Draws it with its foot on 0, 0. The colour is the one the map gives it: of a realm, a faith, a people. */
  draw: (g: G, tint: string) => void;
}

/** A closed shape. */
export const poly = (g: G, p: number[], fill: string, w = 1.7) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (w) {
    g.strokeStyle = INK;
    g.lineWidth = w;
    g.stroke();
  }
};
/** An open line. */
export const line = (g: G, p: number[], c = INK, w = 1.8) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
};
/** A round thing. */
export const disc = (g: G, x: number, y: number, r: number, fill: string, w = 1.5) => {
  g.beginPath();
  g.arc(x, y, r, 0, 6.3);
  g.fillStyle = fill;
  g.fill();
  if (w) {
    g.strokeStyle = INK;
    g.lineWidth = w;
    g.stroke();
  }
};
