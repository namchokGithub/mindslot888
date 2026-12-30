import type { ExperimentConfig, FairnessConfig } from '@/engine';
import { experimentConfigSchema, fairnessConfigSchema } from '@/shared/schemas/domain';

const MAX_ENCODED_LENGTH = 4096;
const FRAGMENT_PREFIX = 'c=';

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) {
    throw new Error('Invalid base64url characters');
  }
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLength));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function extractPayload(hashOrFragment: string): string | null {
  const trimmed = hashOrFragment.startsWith('#') ? hashOrFragment.slice(1) : hashOrFragment;
  if (!trimmed.startsWith(FRAGMENT_PREFIX)) {
    return null;
  }
  return trimmed.slice(FRAGMENT_PREFIX.length);
}

export function encodeExperimentShareConfig(config: ExperimentConfig): string {
  const validated = experimentConfigSchema.parse(config);
  const encoded = toBase64Url(JSON.stringify(validated));
  if (encoded.length > MAX_ENCODED_LENGTH) {
    throw new Error('Encoded share configuration exceeds maximum length');
  }
  return encoded;
}

export function buildExperimentSharePath(config: ExperimentConfig): string {
  const validated = experimentConfigSchema.parse(config);
  const encoded = encodeExperimentShareConfig(validated);
  return `/lab/${validated.game.modelId}#${FRAGMENT_PREFIX}${encoded}`;
}

export function decodeExperimentShareFragment(
  hashOrFragment: string,
): { ok: true; config: ExperimentConfig } | { ok: false; error: string } {
  const payload = extractPayload(hashOrFragment);
  if (!payload) {
    return { ok: false, error: 'Missing share fragment' };
  }
  if (payload.length > MAX_ENCODED_LENGTH) {
    return { ok: false, error: 'Share payload exceeds maximum allowed size' };
  }
  try {
    const parsedJson: unknown = JSON.parse(fromBase64Url(payload));
    const result = experimentConfigSchema.safeParse(parsedJson);
    if (!result.success) {
      return { ok: false, error: 'Invalid experiment configuration' };
    }
    return { ok: true, config: result.data };
  } catch {
    return { ok: false, error: 'Malformed share payload' };
  }
}

export function encodeFairnessShareConfig(config: FairnessConfig): string {
  const validated = fairnessConfigSchema.parse(config);
  const encoded = toBase64Url(JSON.stringify(validated));
  if (encoded.length > MAX_ENCODED_LENGTH) {
    throw new Error('Encoded share configuration exceeds maximum length');
  }
  return encoded;
}

export function buildFairnessSharePath(config: FairnessConfig): string {
  const validated = fairnessConfigSchema.parse(config);
  const encoded = encodeFairnessShareConfig(validated);
  return `/lab/fairness#${FRAGMENT_PREFIX}${encoded}`;
}

export function decodeFairnessShareFragment(
  hashOrFragment: string,
): { ok: true; config: FairnessConfig } | { ok: false; error: string } {
  const payload = extractPayload(hashOrFragment);
  if (!payload) {
    return { ok: false, error: 'Missing share fragment' };
  }
  if (payload.length > MAX_ENCODED_LENGTH) {
    return { ok: false, error: 'Share payload exceeds maximum allowed size' };
  }
  try {
    const parsedJson: unknown = JSON.parse(fromBase64Url(payload));
    const result = fairnessConfigSchema.safeParse(parsedJson);
    if (!result.success) {
      return { ok: false, error: 'Invalid fairness configuration' };
    }
    return { ok: true, config: result.data };
  } catch {
    return { ok: false, error: 'Malformed share payload' };
  }
}
