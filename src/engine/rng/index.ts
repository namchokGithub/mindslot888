import alea from 'seedrandom/lib/alea';

export type Rng = () => number;

export function createRng(seed: string, streamIndex = 0): Rng {
  return alea(`${seed}/${streamIndex}`);
}

export function nextInt(rng: Rng, n: number): number {
  return Math.floor(rng() * n);
}
