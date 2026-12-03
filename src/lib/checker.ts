import type { Booking, Room } from './rooms';

export type CheckRequest = {
  roomId: string;
  start: number;
  end: number;
  currentTime: number; // minutes from 00:00
};

export type CheckResult =
  | { available: true }
  | { available: false; reason: string };

export function validateInterval(req: CheckRequest): CheckResult {
  const values = [req.start, req.end, req.currentTime];
  if (!values.every((value) => Number.isFinite(value) && Number.isInteger(value))) {
    return { available: false, reason: 'Invalid interval: must have 0 ≤ start < end ≤ 1440.' };
  }
  // AC1: 0 ≤ start < end ≤ 1440 and start is after current time
  if (req.start < 0 || req.end > 1440 || req.start >= req.end) {
    return { available: false, reason: 'Invalid interval: must have 0 ≤ start < end ≤ 1440.' };
  }
  if (req.start <= req.currentTime) {
    return { available: false, reason: 'Start time must be after the current time.' };
  }
  // AC2: no booking longer than 120 minutes
  if (req.end - req.start > 120) {
    return { available: false, reason: 'Booking duration cannot exceed 120 minutes. Please choose a shorter time slot.' };
  }
  return { available: true };
}

export function checkAvailability(
  req: CheckRequest,
  rooms: Room[],
  bookings: Booking[]
): CheckResult {
  // AC3: reject when room is blocked
  const room = rooms.find((r) => r.id === req.roomId);
  if (!room) {
    return { available: false, reason: 'Selected room does not exist.' };
  }
  if (room.blocked) {
    return { available: false, reason: `Room ${room.name} is currently blocked.` };
  }

  // AC1 + AC2 interval checks
  const intervalCheck = validateInterval(req);
  if (!intervalCheck.available) {
    return intervalCheck;
  }

  // AC4: reject overlap with existing bookings (touching endpoints allowed)
  for (const b of bookings.filter((b) => b.roomId === req.roomId)) {
    const overlaps = req.start < b.end && b.start < req.end;
    if (overlaps) {
      return {
        available: false,
        reason: `Overlaps existing booking "${b.title}" (${fmt(b.start)}–${fmt(b.end)}).`,
      };
    }
  }

  return { available: true };
}

export function fmt(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function toMinutesFromFields(
  hours: string,
  minutes: string
): number | null {
  const hourText = hours.trim();
  const minuteText = minutes.trim();
  if (!/^\d+$/.test(hourText) || !/^\d+$/.test(minuteText)) return null;
  const h = Number(hourText);
  const m = Number(minuteText);
  if (h < 0 || m < 0 || m > 59) return null;
  if (h === 24) {
    if (m !== 0) return null;
    return 1440;
  }
  if (h > 24) return null;
  return h * 60 + m;
}

export function parseTime(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (h === 24 && m === 0) return 1440;
  if (h > 23 || m > 59) return null;
  return h * 60 + m;
}
