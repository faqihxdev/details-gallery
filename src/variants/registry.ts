import type { VariantMeta } from './types';
import { meta as finalNeon } from './final-neon/meta';
import { meta as finalFable } from './final-fable/meta';

export const VARIANTS: readonly VariantMeta[] = [
  finalNeon,
  finalFable,
];

export function getVariantById(id: string): VariantMeta | undefined {
  return VARIANTS.find((v) => v.id === id);
}
