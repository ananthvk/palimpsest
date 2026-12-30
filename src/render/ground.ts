// The colour of bare ground in a picture, from how warm and wet a country is.
import { mix } from './figure';

export function earthLook(l: { warm: number; wet: number; trees: number }): number {
  const green = mix(0xb8c078, 0x86a866, Math.min(1, l.trees + l.wet * 0.5));
  if (l.warm < 0.24) return 0xe6ecec;
  if (l.wet < 0.3) return l.warm > 0.55 ? 0xe2c890 : 0xcfc598;
  return mix(green, 0xd8c890, l.warm > 0.62 ? 0.25 : 0.05);
}
