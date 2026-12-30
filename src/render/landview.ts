// Chooses how the land is drawn, and changes its mind when the graphics card lets it down.
// Browsers stop giving WebGL to a page after the card has reset a few times, so there must always be another way.
import { MapGL, type Paint } from './gl';
import { MapSoft, type LandPainter } from './soft';
import type { StaticMap } from '../sim/terrain';

/** Waits before asking for the graphics card again, in milliseconds. */
const RETRY = [1500, 6000, 25000];

export class LandView implements LandPainter {
  w = 0;
  /** The canvas that holds the picture at the moment. */
  face: HTMLCanvasElement;
  private painter: LandPainter | null = null;
  private lost = 0;
  private asked = 0;
  private timer = 0;
  private dead = false;

  /**
   * @param card canvas for the graphics card
   * @param plain canvas for drawing without it
   * @param light a phone, or anything else that should not be pushed
   * @param again called when the painter changed and needs the map once more
   * @param giveUp called when the card failed so often that it should not be tried on the next visit
   */
  constructor(
    private card: HTMLCanvasElement,
    private plain: HTMLCanvasElement,
    private light: boolean,
    private again: () => void,
    private giveUp: () => void,
    without: boolean,
  ) {
    this.face = card;
    card.addEventListener('webglcontextlost', this.onLost);
    card.addEventListener('webglcontextrestored', this.onBack);
    if (without) this.useSoft();
    else this.useCard();
  }
  get soft() {
    return this.painter instanceof MapSoft;
  }
  close() {
    this.dead = true;
    clearTimeout(this.timer);
    this.card.removeEventListener('webglcontextlost', this.onLost);
    this.card.removeEventListener('webglcontextrestored', this.onBack);
  }
  /** Follows the player's choice in the settings. */
  prefer(without: boolean) {
    clearTimeout(this.timer);
    if (without) this.useSoft();
    else {
      this.lost = 0;
      this.asked = 0;
      this.useCard();
    }
  }
  private onLost = (e: Event) => {
    e.preventDefault();
    this.lost++;
    if (this.lost > 1) this.giveUp();
    this.useSoft();
  };
  private onBack = () => {
    if (this.lost < 2) this.useCard();
  };
  private useCard() {
    if (this.dead) return;
    try {
      this.show(new MapGL(this.card, this.light), this.card);
    } catch (e) {
      console.info(`The map is drawn without the graphics card: ${(e as Error).message}`);
      this.useSoft();
      if (this.asked < RETRY.length) {
        this.timer = window.setTimeout(() => this.useCard(), RETRY[this.asked++]);
      }
    }
  }
  private useSoft() {
    if (!this.soft) this.show(new MapSoft(this.plain, this.light), this.plain);
  }
  private show(p: LandPainter, face: HTMLCanvasElement) {
    this.painter = p;
    this.face = face;
    this.card.hidden = face !== this.card;
    this.plain.hidden = face !== this.plain;
    this.again();
  }
  setMap(m: StaticMap) {
    this.w = m.w;
    this.painter!.setMap(m);
  }
  setPaint(p: Paint) {
    this.painter!.setPaint(p);
  }
  draw(...a: Parameters<LandPainter['draw']>) {
    this.painter!.draw(...a);
  }
}
