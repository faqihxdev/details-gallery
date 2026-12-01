import type { VariantMeta } from './types';
import { meta as neon1 } from './neon-1/meta';
import { meta as neon2 } from './neon-2/meta';
import { meta as neon3 } from './neon-3/meta';
import { meta as fable1 } from './fable-1/meta';
import { meta as fable2 } from './fable-2/meta';
import { meta as fable3 } from './fable-3/meta';

export const VARIANTS: readonly VariantMeta[] = [
  neon1,
  neon2,
  neon3,
  fable1,
  fable2,
  fable3,
];

export function getVariantById(id: string): VariantMeta | undefined {
  return VARIANTS.find((v) => v.id === id);
}
