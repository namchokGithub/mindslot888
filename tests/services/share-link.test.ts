import { describe, expect, it } from 'vitest';
import type { ExperimentConfig, FairnessConfig } from '@/engine';
import {
  buildExperimentSharePath,
  buildFairnessSharePath,
  decodeExperimentShareFragment,
  decodeFairnessShareFragment,
} from '@/services/share-link';

describe('Share link encoding and validation', () => {
  const experimentConfig: ExperimentConfig = {
    schemaVersion: 1,
    game: { modelId: 'slot', scenarioId: 'slot-standard' },
    initialBalance: 100_000,
    wager: 1_000,
    trials: 1_000,
    seed: 'share-seed',
    stop: { stopWhenDepleted: true },
  };

  const fairnessConfig: FairnessConfig = {
    schemaVersion: 1,
    fairnessId: 'altered-odds',
    initialBalance: 100_000,
    wager: 1_000,
    trials: 100_000,
    seed: 'fair-share-seed',
  };

  it('encodes and decodes ExperimentConfig in URL fragment', () => {
    const path = buildExperimentSharePath(experimentConfig);
    expect(path.startsWith('/lab/slot#c=')).toBe(true);

    const fragment = path.slice(path.indexOf('#'));
    const decoded = decodeExperimentShareFragment(fragment);
    expect(decoded).toEqual({ ok: true, config: experimentConfig });
  });

  it('encodes and decodes FairnessConfig in URL fragment', () => {
    const path = buildFairnessSharePath(fairnessConfig);
    expect(path.startsWith('/lab/fairness#c=')).toBe(true);

    const fragment = path.slice(path.indexOf('#'));
    const decoded = decodeFairnessShareFragment(fragment);
    expect(decoded).toEqual({ ok: true, config: fairnessConfig });
  });

  it('rejects tampered, oversized, and unfair-scenario input', () => {
    // Tampered base64url
    expect(decodeExperimentShareFragment('#c=not_valid_json!!!').ok).toBe(false);

    // Oversized payload
    const oversized = `#c=${'a'.repeat(5000)}`;
    expect(decodeExperimentShareFragment(oversized).ok).toBe(false);

    // Unfair scenario injected into ExperimentConfig fragment
    const unfairPayload = btoa(
      JSON.stringify({
        schemaVersion: 1,
        game: { modelId: 'slot', scenarioId: 'altered-odds' },
        initialBalance: 100_000,
        wager: 1_000,
        trials: 1_000,
        seed: 'tampered',
        stop: { stopWhenDepleted: false },
      }),
    )
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    expect(decodeExperimentShareFragment(`#c=${unfairPayload}`).ok).toBe(false);
  });
});
