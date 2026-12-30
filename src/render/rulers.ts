// Colours for who decides, on the Rule map and in its key.
import type { Who } from '../sim/axes';
export const RULERS: Record<Who | 'none', { name: string; color: number }> = {
  none: { name: 'No one', color: 0xd6d6cc },
  one: { name: 'One person', color: 0xb8505a },
  few: { name: 'A few families', color: 0xd98a4e },
  many: { name: 'The people', color: 0x4f8fb8 },
  priests: { name: 'Priests', color: 0xe3c65a },
  soldiers: { name: 'Soldiers', color: 0x5f6b4a },
  guilds: { name: 'Merchants', color: 0x3f9a86 },
  scholars: { name: 'Scholars', color: 0x7a78b8 },
  machines: { name: 'Machines', color: 0x59656e },
  god: { name: 'A god', color: 0xf0e2a0 },
  dead: { name: 'The dead', color: 0x8d7f92 },
  eldest: { name: 'The oldest', color: 0xa99a7a },
  mages: { name: 'Mages', color: 0x8a56b8 },
  beast: { name: 'A sacred animal', color: 0x8fae4e },
  dreamers: { name: 'Dreamers', color: 0xc792b8 },
};
