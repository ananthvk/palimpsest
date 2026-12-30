// What a law of a world of fiction shows about itself, in one shape for all of them, so that one page can draw it.
export interface Page {
  name: string;
  says?: string;
  /** Something measured from 0 to 1. */ bar?: { of: number; says: string };
  /** Lines may hold links such as [[p12|Gondor]]. */ rows: [name: string, says: string][];
  log?: [number, string][];
}
