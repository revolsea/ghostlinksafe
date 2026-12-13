export type Example = 'claim' | 'refund';

export function parseExample(fragment: string): Example | null {
  if (fragment === '#example=claim') return 'claim';
  if (fragment === '#example=refund') return 'refund';
  return null;
}

export function examplePreset(example: Example) {
  return { amount: example === 'claim' ? 25 : 75, duration: 30 };
}
