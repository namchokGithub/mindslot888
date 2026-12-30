import { describe, test } from 'vitest';
import { runBatch, runFairness, runPopulation } from '@/engine';

describe('Engine benchmarks', () => {
  test('slot 1M trials, population 10k x 1k, and fairness 100k', async ({ bench }) => {
    await bench.compare(
      bench('slot-standard 1,000,000 trials', () => {
        runBatch({
          schemaVersion: 1,
          game: { modelId: 'slot', scenarioId: 'slot-standard' },
          initialBalance: 100_000,
          wager: 1_000,
          trials: 1_000_000,
          seed: 'mindslot-demo',
          stop: { stopWhenDepleted: false },
        });
      }),
      bench('population 10,000 players x 1,000 trials', () => {
        runPopulation(
          {
            schemaVersion: 1,
            game: { modelId: 'slot', scenarioId: 'slot-standard' },
            initialBalance: 100_000,
            wager: 1_000,
            trials: 1_000,
            seed: 'mindslot-demo',
            stop: { stopWhenDepleted: true },
          },
          10_000,
        );
      }),
      bench('fairness altered-odds 100,000 trials', () => {
        runFairness({
          schemaVersion: 1,
          fairnessId: 'altered-odds',
          initialBalance: 100_000,
          wager: 1_000,
          trials: 100_000,
          seed: 'mindslot-demo',
        });
      }),
      { iterations: 3, warmupIterations: 1 },
    );
  });
});
