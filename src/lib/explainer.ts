import type { CheckResult } from './checker';

export type ReasonCode =
  | 'available'
  | 'blocked'
  | 'invalid_interval'
  | 'start_in_past'
  | 'too_long'
  | 'overlap'
  | 'room_missing'
  | 'unknown';

export type ExplainInput = {
  roomLabel: string;
  startLabel: string;
  endLabel: string;
  result: CheckResult;
};

export type ExplainResult =
  | { ok: true; explanation: string; reasonCode: ReasonCode }
  | { ok: false; error: string };

const REASON_PATTERNS: { code: ReasonCode; pattern: RegExp }[] = [
  { code: 'blocked', pattern: /blocked/i },
  { code: 'invalid_interval', pattern: /Invalid interval/i },
  { code: 'start_in_past', pattern: /Start time must be after the current time/i },
  { code: 'too_long', pattern: /cannot be longer than 120 minutes/i },
  { code: 'overlap', pattern: /Overlaps existing booking/i },
  { code: 'room_missing', pattern: /does not exist/i },
];

export function classifyReason(result: CheckResult): ReasonCode {
  if (result.available) return 'available';
  for (const { code, pattern } of REASON_PATTERNS) {
    if (pattern.test(result.reason)) return code;
  }
  return 'unknown';
}

export type LlmAdapter = (input: ExplainInput) => Promise<ExplainResult>;

// Each explanation is at most two sentences, uses only the supplied structured
// facts (room label, start/end time, availability status, reason code), and
// never invents booking details or alters the status. The deterministic
// checker remains the only source of truth.
const EXPLANATIONS: Record<ReasonCode, (input: ExplainInput) => string> = {
  available: ({ roomLabel, startLabel, endLabel }) =>
    `Room ${roomLabel} is available from ${startLabel} to ${endLabel}. You may proceed with your booking request.`,
  blocked: ({ roomLabel }) =>
    `Room ${roomLabel} is currently blocked and cannot be booked. Please consider a different room.`,
  invalid_interval: ({ roomLabel, startLabel, endLabel }) =>
    `The requested slot for ${roomLabel} (${startLabel}–${endLabel}) is not a valid interval. Please ensure the start is before the end and both fall within the same day.`,
  start_in_past: ({ roomLabel, startLabel }) =>
    `The requested start time of ${startLabel} for ${roomLabel} is not after the current time. Please choose a later start time.`,
  too_long: ({ roomLabel, startLabel, endLabel }) =>
    `The requested booking for ${roomLabel} (${startLabel}–${endLabel}) exceeds the 120-minute maximum. Please shorten your requested slot.`,
  overlap: ({ roomLabel, startLabel, endLabel }) =>
    `Room ${roomLabel} is unavailable from ${startLabel} to ${endLabel} due to an overlapping booking. Please select a different time.`,
  room_missing: ({ roomLabel }) =>
    `The selected room "${roomLabel}" does not exist. Please select a valid room and try again.`,
  unknown: ({ roomLabel, startLabel, endLabel }) =>
    `Room ${roomLabel} (${startLabel}–${endLabel}) is unavailable for an unspecified reason. Please review your request and try again.`,
};

export function explainAvailabilitySync(input: ExplainInput): ExplainResult {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Missing input data.' };
  }
  if (!input.roomLabel || !input.startLabel || !input.endLabel) {
    return { ok: false, error: 'Room label, start time, and end time are required.' };
  }
  if (!input.result || typeof input.result.available !== 'boolean') {
    return { ok: false, error: 'A valid availability result is required.' };
  }
  const reasonCode = classifyReason(input.result);
  const explanation = EXPLANATIONS[reasonCode](input);
  return { ok: true, explanation, reasonCode };
}

// The mock adapter simulates an LLM that returns a JSON object with a single
// "explanation" string field, per the assistant contract. It parses that
// simulated JSON so the rest of the app already handles the real shape.
export const mockLlmAdapter: LlmAdapter = async (input) => {
  const sync = explainAvailabilitySync(input);
  if (!sync.ok) return sync;
  const json = JSON.stringify({ explanation: sync.explanation });
  try {
    const parsed = JSON.parse(json) as { explanation: unknown };
    if (typeof parsed.explanation !== 'string') {
      return { ok: false, error: 'Adapter returned an invalid response.' };
    }
    return { ok: true, explanation: parsed.explanation, reasonCode: sync.reasonCode };
  } catch {
    return { ok: false, error: 'Adapter returned malformed JSON.' };
  }
};
