import { E } from '../engine';

/**
 * Maps of the living world, with everything that moves on it. Every other map answers one question and shows nothing else
 * but the great cities, so that the answer can be read.
 */
export const busy = () => E.screen === 'title' || E.mode === 'live' || E.mode === 'land';
