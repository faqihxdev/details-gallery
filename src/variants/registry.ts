import type { VariantMeta } from './types';
import { meta as instNeon1 } from './inst-neon-1/meta';
import { meta as instNeon2 } from './inst-neon-2/meta';
import { meta as instFable1 } from './inst-fable-1/meta';
import { meta as instFable2 } from './inst-fable-2/meta';

export const VARIANTS: readonly VariantMeta[] = [
  instNeon1,
  instNeon2,
  instFable1,
  instFable2,
];

export function getVariantById(id: string): VariantMeta | undefined {
  return VARIANTS.find((v) => v.id === id);
}
