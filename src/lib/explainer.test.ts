import { afterEach, describe, it, expect, vi } from 'vitest';
import {
  classifyReason,
  explainWithFallback,
  explainAvailabilitySync,
  MAX_ROOM_LABEL_LENGTH,
  mockLlmAdapter,
  SAFE_EXPLANATION_ERROR,
  type ExplainInput,
  type LlmAdapter,
} from './explainer';

const baseInput = (overrides: Partial<ExplainInput>): ExplainInput => ({
  roomLabel: 'A101',
  startLabel: '10:00',
  endLabel: '11:00',
  result: { available: true },
  ...overrides,
});

describe('classifyReason', () => {
  it('classifies an available result', () => {
    expect(classifyReason({ available: true })).toBe('available');
  });

  it('classifies a blocked room', () => {
    expect(classifyReason({ available: false, reason: 'Room C310 is currently blocked.' })).toBe('blocked');
  });

  it('classifies an invalid interval', () => {
    expect(classifyReason({ available: false, reason: 'Invalid interval: must have 0 ≤ start < end ≤ 1440.' })).toBe('invalid_interval');
  });

  it('classifies a start-in-past failure', () => {
    expect(classifyReason({ available: false, reason: 'Start time must be after the current time.' })).toBe('start_in_past');
  });

  it('classifies a too-long booking', () => {
    expect(classifyReason({ available: false, reason: 'Booking duration cannot exceed 120 minutes. Please choose a shorter time slot.' })).toBe('too_long');
  });

  it('classifies an overlap', () => {
    expect(classifyReason({ available: false, reason: 'Overlaps existing booking "Morning Class" (09:00–10:30).' })).toBe('overlap');
  });

  it('classifies a missing room', () => {
    expect(classifyReason({ available: false, reason: 'Selected room does not exist.' })).toBe('room_missing');
  });

  it('falls back to unknown for an unrecognised reason', () => {
    expect(classifyReason({ available: false, reason: 'Something unexpected happened.' })).toBe('unknown');
  });
});

describe('explainAvailabilitySync', () => {
  afterEach(() => vi.useRealTimers());

  it('returns an explanation for an available room', () => {
    const res = explainAvailabilitySync(baseInput({}));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.reasonCode).toBe('available');
      expect(res.explanation).toContain('A101');
      expect(res.explanation).toContain('10:00');
      expect(res.explanation).toContain('11:00');
    }
  });

  it('returns an explanation for a blocked room', () => {
    const res = explainAvailabilitySync(
      baseInput({ result: { available: false, reason: 'Room C310 is currently blocked.' } }),
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.reasonCode).toBe('blocked');
      expect(res.explanation).toContain('blocked');
    }
  });

  it('returns an explanation for an overlap that does not invent booking details', () => {
    const res = explainAvailabilitySync(
      baseInput({ result: { available: false, reason: 'Overlaps existing booking "Morning Class" (09:00–10:30).' } }),
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.reasonCode).toBe('overlap');
      expect(res.explanation).toContain('A101');
      expect(res.explanation).not.toContain('Morning Class');
    }
  });

  it('produces at most two sentences in every explanation', () => {
    const cases: ExplainInput[] = [
      baseInput({}),
      baseInput({ result: { available: false, reason: 'Room C310 is currently blocked.' } }),
      baseInput({ result: { available: false, reason: 'Invalid interval: must have 0 ≤ start < end ≤ 1440.' } }),
      baseInput({ result: { available: false, reason: 'Start time must be after the current time.' } }),
      baseInput({ result: { available: false, reason: 'Booking duration cannot exceed 120 minutes. Please choose a shorter time slot.' } }),
      baseInput({ result: { available: false, reason: 'Overlaps existing booking "Morning Class" (09:00–10:30).' } }),
      baseInput({ result: { available: false, reason: 'Selected room does not exist.' } }),
      baseInput({ result: { available: false, reason: 'Something unexpected happened.' } }),
    ];
    for (const c of cases) {
      const res = explainAvailabilitySync(c);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const sentenceCount = res.explanation.split('.').filter((s) => s.trim().length > 0).length;
        expect(sentenceCount).toBeLessThanOrEqual(2);
      }
    }
  });

  it('returns an error when input is null/undefined', () => {
    expect(explainAvailabilitySync(null as unknown as ExplainInput).ok).toBe(false);
    expect(explainAvailabilitySync(undefined as unknown as ExplainInput).ok).toBe(false);
  });

  it('returns an error when room label is missing', () => {
    const res = explainAvailabilitySync(baseInput({ roomLabel: '' }));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('required');
  });

  it('accepts a room label at the maximum boundary length', () => {
    const res = explainAvailabilitySync(baseInput({ roomLabel: 'R'.repeat(MAX_ROOM_LABEL_LENGTH) }));
    expect(res.ok).toBe(true);
  });

  it('rejects a room label over the maximum length', () => {
    const res = explainAvailabilitySync(baseInput({ roomLabel: 'R'.repeat(MAX_ROOM_LABEL_LENGTH + 1) }));
    expect(res).toEqual({ ok: false, error: `Room label must be ${MAX_ROOM_LABEL_LENGTH} characters or fewer.` });
  });

  it.each([
    ['whitespace-only room label', { roomLabel: '   ' }],
    ['malformed start time', { startLabel: '9:00' }],
    ['malformed end time', { endLabel: '24:01' }],
    ['control character in room label', { roomLabel: 'A101\n' }],
  ])('rejects %s', (_case, fields) => {
    expect(explainAvailabilitySync(baseInput(fields)).ok).toBe(false);
  });

  it('returns an error when start label is missing', () => {
    const res = explainAvailabilitySync(baseInput({ startLabel: '' }));
    expect(res.ok).toBe(false);
  });

  it('returns an error when end label is missing', () => {
    const res = explainAvailabilitySync(baseInput({ endLabel: '' }));
    expect(res.ok).toBe(false);
  });

  it('returns an error when result is missing', () => {
    const res = explainAvailabilitySync(
      baseInput({ result: undefined as unknown as ExplainInput['result'] }),
    );
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('availability result');
  });

  it('returns an error when result.available is not a boolean', () => {
    const res = explainAvailabilitySync(
      baseInput({ result: { available: 'yes' } as unknown as ExplainInput['result'] }),
    );
    expect(res.ok).toBe(false);
  });
});

describe('mockLlmAdapter', () => {
  it('resolves with the same result as the sync explainer', async () => {
    const input = baseInput({});
    const res = await mockLlmAdapter(input);
    expect(res).toEqual(explainAvailabilitySync(input));
  });

  it('resolves with an error result for empty input', async () => {
    const res = await mockLlmAdapter(null as unknown as ExplainInput);
    expect(res.ok).toBe(false);
  });
});

describe('explainWithFallback', () => {
  afterEach(() => vi.useRealTimers());

  it('returns a safe fallback when the simulated mock adapter rejects', async () => {
    const simulatedMockFailure: LlmAdapter = async () => {
      throw new Error('simulated mock adapter failure');
    };
    await expect(explainWithFallback(baseInput({}), simulatedMockFailure)).resolves.toEqual({
      ok: false,
      error: SAFE_EXPLANATION_ERROR,
    });
  });

  it('returns a safe fallback when the simulated mock adapter exceeds the timeout', async () => {
    vi.useFakeTimers();
    const simulatedSlowMock: LlmAdapter = () => new Promise(() => {});
    const pending = explainWithFallback(baseInput({}), simulatedSlowMock, 25);
    await vi.advanceTimersByTimeAsync(25);
    await expect(pending).resolves.toEqual({ ok: false, error: SAFE_EXPLANATION_ERROR });
  });

  it('normalizes an adapter error result to the safe fallback', async () => {
    const simulatedMockError: LlmAdapter = async () => ({ ok: false, error: 'internal details' });
    await expect(explainWithFallback(baseInput({}), simulatedMockError)).resolves.toEqual({
      ok: false,
      error: SAFE_EXPLANATION_ERROR,
    });
  });
});
