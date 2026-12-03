import { describe, it, expect } from 'vitest';
import {
  validateInterval,
  checkAvailability,
  toMinutesFromFields,
  parseTime,
  fmt,
} from './checker';
import { ROOMS, BOOKINGS } from './rooms';
import type { Room, Booking } from './rooms';

// ---------------------------------------------------------------------------
// Fresh test data — never mutate the original ROOMS / BOOKINGS arrays.
// Each test that needs data builds its own copies so nothing leaks across
// tests.
// ---------------------------------------------------------------------------

function makeRooms(): Room[] {
  return [
    { id: 'ra', name: 'A101', building: 'Eng', capacity: 40, blocked: false, equipment: [] },
    { id: 'rb', name: 'B220', building: 'Sci', capacity: 25, blocked: false, equipment: [] },
    { id: 'rc', name: 'C310', building: 'Lib', capacity: 12, blocked: true, equipment: [] },
  ];
}

function makeBookings(): Booking[] {
  return [
    { id: 'x1', roomId: 'ra', title: 'Morning Class', start: 9 * 60, end: 10 * 60 + 30 },
    { id: 'x2', roomId: 'ra', title: 'Office Hours', start: 14 * 60, end: 15 * 60 },
    { id: 'x3', roomId: 'rb', title: 'Lab', start: 11 * 60, end: 12 * 60 + 30 },
  ];
}

/** Helper: assert a failure result and return the reason string. */
function expectFail(result: ReturnType<typeof checkAvailability>): string {
  expect(result.available).toBe(false);
  if (!result.available) return result.reason;
  throw new Error('unreachable');
}

// ---------------------------------------------------------------------------
// validateInterval
// ---------------------------------------------------------------------------

describe('validateInterval', () => {
  it('accepts a valid interval within range and after current time', () => {
    const req = { roomId: 'ra', start: 600, end: 660, currentTime: 500 };
    const result = validateInterval(req);
    expect(result).toEqual({ available: true });
  });

  it('accepts start = 0 as the lower boundary (when start > currentTime)', () => {
    const req = { roomId: 'ra', start: 0, end: 30, currentTime: -1 };
    const result = validateInterval(req);
    expect(result).toEqual({ available: true });
  });

  it('accepts end = 1440 as the upper boundary with a valid short duration', () => {
    const req = { roomId: 'ra', start: 1380, end: 1440, currentTime: 500 };
    const result = validateInterval(req);
    expect(result).toEqual({ available: true });
  });

  it('rejects start < 0', () => {
    const req = { roomId: 'ra', start: -10, end: 60, currentTime: 500 };
    const reason = expectFail(validateInterval(req));
    expect(reason).toBe('Invalid interval: must have 0 ≤ start < end ≤ 1440.');
  });

  it('rejects end > 1440', () => {
    const req = { roomId: 'ra', start: 1430, end: 1441, currentTime: 500 };
    const reason = expectFail(validateInterval(req));
    expect(reason).toBe('Invalid interval: must have 0 ≤ start < end ≤ 1440.');
  });

  it('rejects start >= end (zero-length or inverted)', () => {
    const req = { roomId: 'ra', start: 600, end: 600, currentTime: 500 };
    const reason = expectFail(validateInterval(req));
    expect(reason).toBe('Invalid interval: must have 0 ≤ start < end ≤ 1440.');
  });

  it.each([
    ['NaN start', { roomId: 'ra', start: Number.NaN, end: 660, currentTime: 500 }],
    ['infinite start', { roomId: 'ra', start: Number.POSITIVE_INFINITY, end: 660, currentTime: 500 }],
    ['fractional start', { roomId: 'ra', start: 600.5, end: 660, currentTime: 500 }],
    ['NaN end', { roomId: 'ra', start: 600, end: Number.NaN, currentTime: 500 }],
    ['infinite end', { roomId: 'ra', start: 600, end: Number.POSITIVE_INFINITY, currentTime: 500 }],
    ['fractional end', { roomId: 'ra', start: 600, end: 660.5, currentTime: 500 }],
    ['NaN current time', { roomId: 'ra', start: 600, end: 660, currentTime: Number.NaN }],
    ['infinite current time', { roomId: 'ra', start: 600, end: 660, currentTime: Number.POSITIVE_INFINITY }],
    ['fractional current time', { roomId: 'ra', start: 600, end: 660, currentTime: 500.5 }],
  ])('rejects non-finite or fractional values (%s)', (_label, req) => {
    const result = validateInterval(req);
    expect(result).toEqual({
      available: false,
      reason: 'Invalid interval: must have 0 ≤ start < end ≤ 1440.',
    });
  });

  it('rejects start equal to current time', () => {
    const req = { roomId: 'ra', start: 600, end: 660, currentTime: 600 };
    const reason = expectFail(validateInterval(req));
    expect(reason).toBe('Start time must be after the current time.');
  });

  it('rejects start before current time', () => {
    const req = { roomId: 'ra', start: 600, end: 660, currentTime: 700 };
    const reason = expectFail(validateInterval(req));
    expect(reason).toBe('Start time must be after the current time.');
  });

  it('accepts exactly 120-minute duration', () => {
    const req = { roomId: 'ra', start: 600, end: 720, currentTime: 500 };
    const result = validateInterval(req);
    expect(result).toEqual({ available: true });
  });

  it('rejects a 121-minute booking request with a clear validation message', () => {
    const req = { roomId: 'ra', start: 600, end: 721, currentTime: 500 };
    const reason = expectFail(validateInterval(req));
    expect(reason).toBe('Booking duration cannot exceed 120 minutes. Please choose a shorter time slot.');
  });

  it('rejects full-day booking (0–1440) because duration exceeds 120 minutes', () => {
    const req = { roomId: 'ra', start: 0, end: 1440, currentTime: -1 };
    const reason = expectFail(validateInterval(req));
    expect(reason).toBe('Booking duration cannot exceed 120 minutes. Please choose a shorter time slot.');
  });
});

// ---------------------------------------------------------------------------
// checkAvailability
// ---------------------------------------------------------------------------

describe('checkAvailability', () => {
  it('returns available for a free room and open time slot', () => {
    const rooms = makeRooms();
    const bookings = makeBookings();
    const result = checkAvailability(
      { roomId: 'ra', start: 11 * 60, end: 12 * 60, currentTime: 8 * 60 },
      rooms,
      bookings,
    );
    expect(result).toEqual({ available: true });
  });

  it('rejects a missing room', () => {
    const rooms = makeRooms();
    const bookings = makeBookings();
    const reason = expectFail(
      checkAvailability(
        { roomId: 'zz', start: 600, end: 660, currentTime: 500 },
        rooms,
        bookings,
      ),
    );
    expect(reason).toBe('Selected room does not exist.');
  });

  it('rejects a blocked room even with a valid interval', () => {
    const rooms = makeRooms();
    const bookings = makeBookings();
    const reason = expectFail(
      checkAvailability(
        { roomId: 'rc', start: 600, end: 660, currentTime: 500 },
        rooms,
        bookings,
      ),
    );
    expect(reason).toBe('Room C310 is currently blocked.');
  });

  it('rejects overlap with existing booking in same room (partial overlap)', () => {
    const rooms = makeRooms();
    const bookings = makeBookings();
    // Booking x1 on ra is 09:00–10:30. Request 10:00–11:00 overlaps.
    const reason = expectFail(
      checkAvailability(
        { roomId: 'ra', start: 10 * 60, end: 11 * 60, currentTime: 8 * 60 },
        rooms,
        bookings,
      ),
    );
    expect(reason).toBe('Overlaps existing booking "Morning Class" (09:00–10:30).');
  });

  it('rejects when request is entirely contained within an existing booking', () => {
    const rooms = makeRooms();
    const bookings = makeBookings();
    // Booking x1 on ra is 09:00–10:30. Request 09:30–10:00 is inside it.
    const reason = expectFail(
      checkAvailability(
        { roomId: 'ra', start: 9 * 60 + 30, end: 10 * 60, currentTime: 8 * 60 },
        rooms,
        bookings,
      ),
    );
    expect(reason).toBe('Overlaps existing booking "Morning Class" (09:00–10:30).');
  });

  it('rejects when request entirely envelops an existing booking', () => {
    const rooms = makeRooms();
    const bookings = makeBookings();
    // Booking x2 on ra is 14:00–15:00. Request 13:30–15:30 (120 min) wraps it.
    const reason = expectFail(
      checkAvailability(
        { roomId: 'ra', start: 13 * 60 + 30, end: 15 * 60 + 30, currentTime: 8 * 60 },
        rooms,
        bookings,
      ),
    );
    expect(reason).toBe('Overlaps existing booking "Office Hours" (14:00–15:00).');
  });

  it('allows touching endpoint — end of request equals start of existing booking', () => {
    const rooms = makeRooms();
    const bookings = makeBookings();
    // Booking x1 on ra is 09:00–10:30. Request 08:00–09:00 touches at start.
    const result = checkAvailability(
      { roomId: 'ra', start: 8 * 60, end: 9 * 60, currentTime: 7 * 60 },
      rooms,
      bookings,
    );
    expect(result).toEqual({ available: true });
  });

  it('allows touching endpoint — start of request equals end of existing booking', () => {
    const rooms = makeRooms();
    const bookings = makeBookings();
    // Booking x1 on ra is 09:00–10:30. Request 10:30–11:30 touches at end.
    const result = checkAvailability(
      { roomId: 'ra', start: 10 * 60 + 30, end: 11 * 60 + 30, currentTime: 10 * 60 },
      rooms,
      bookings,
    );
    expect(result).toEqual({ available: true });
  });

  it('does not flag overlap for bookings in a different room', () => {
    const rooms = makeRooms();
    const bookings = makeBookings();
    // Booking x3 on rb is 11:00–12:30. Request same time on ra should be fine.
    const result = checkAvailability(
      { roomId: 'ra', start: 11 * 60, end: 12 * 60 + 30, currentTime: 8 * 60 },
      rooms,
      bookings,
    );
    expect(result).toEqual({ available: true });
  });

  it('rejects interval before checking overlap when room is valid but interval invalid', () => {
    const rooms = makeRooms();
    const bookings = makeBookings();
    // Duration 130 min (> 120)
    const reason = expectFail(
      checkAvailability(
        { roomId: 'ra', start: 15 * 60, end: 17 * 60 + 10, currentTime: 8 * 60 },
        rooms,
        bookings,
      ),
    );
    expect(reason).toBe('Booking duration cannot exceed 120 minutes. Please choose a shorter time slot.');
  });

  it('prioritises blocked room check over invalid interval', () => {
    const rooms = makeRooms();
    const bookings = makeBookings();
    // rc is blocked AND interval is invalid (start before currentTime)
    const reason = expectFail(
      checkAvailability(
        { roomId: 'rc', start: 300, end: 400, currentTime: 500 },
        rooms,
        bookings,
      ),
    );
    expect(reason).toBe('Room C310 is currently blocked.');
  });

  it('works with an empty bookings array (no overlaps)', () => {
    const rooms = makeRooms();
    const result = checkAvailability(
      { roomId: 'ra', start: 600, end: 660, currentTime: 500 },
      rooms,
      [],
    );
    expect(result).toEqual({ available: true });
  });
});

// ---------------------------------------------------------------------------
// Data immutability — verify the real ROOMS / BOOKINGS are never mutated
// ---------------------------------------------------------------------------

describe('data immutability', () => {
  it('does not mutate ROOMS or BOOKINGS after a successful availability check', () => {
    const roomsSnapshot = ROOMS.map((r) => ({ ...r }));
    const bookingsSnapshot = BOOKINGS.map((b) => ({ ...b }));

    checkAvailability(
      { roomId: 'r1', start: 11 * 60, end: 12 * 60, currentTime: 8 * 60 },
      ROOMS,
      BOOKINGS,
    );

    expect(ROOMS).toEqual(roomsSnapshot);
    expect(BOOKINGS).toEqual(bookingsSnapshot);
  });

  it('does not mutate ROOMS or BOOKINGS after a failed availability check', () => {
    const roomsSnapshot = ROOMS.map((r) => ({ ...r }));
    const bookingsSnapshot = BOOKINGS.map((b) => ({ ...b }));

    checkAvailability(
      { roomId: 'r3', start: 600, end: 660, currentTime: 500 },
      ROOMS,
      BOOKINGS,
    );

    expect(ROOMS).toEqual(roomsSnapshot);
    expect(BOOKINGS).toEqual(bookingsSnapshot);
  });
});

// ---------------------------------------------------------------------------
// toMinutesFromFields
// ---------------------------------------------------------------------------

describe('toMinutesFromFields', () => {
  it('returns 540 for ("9", "00")', () => {
    expect(toMinutesFromFields('9', '00')).toBe(540);
  });

  it('returns 870 for ("14", "30")', () => {
    expect(toMinutesFromFields('14', '30')).toBe(870);
  });

  it('returns 1440 for ("24", "00") (end-of-day boundary)', () => {
    expect(toMinutesFromFields('24', '00')).toBe(1440);
  });

  it('returns null for ("24", "01") (hour 24 with non-zero minutes)', () => {
    expect(toMinutesFromFields('24', '01')).toBeNull();
  });

  it('returns null for ("25", "00") (hour beyond 24)', () => {
    expect(toMinutesFromFields('25', '00')).toBeNull();
  });

  it('returns null for ("10", "60") (minutes out of range)', () => {
    expect(toMinutesFromFields('10', '60')).toBeNull();
  });

  it('returns null for ("-1", "00") (negative hour)', () => {
    expect(toMinutesFromFields('-1', '00')).toBeNull();
  });

  it('returns null for ("", "00") (empty hour string)', () => {
    expect(toMinutesFromFields('', '00')).toBeNull();
  });

  it.each([
    ['9abc', '00'],
    ['1e2', '00'],
    ['9.5', '00'],
    ['9', '3abc'],
    ['9', '1e2'],
    ['9', '3.5'],
  ])('returns null for malformed complete fields (%j, %j)', (hours, minutes) => {
    expect(toMinutesFromFields(hours, minutes)).toBeNull();
  });

  it('trims surrounding whitespace while requiring the full field to contain digits', () => {
    expect(toMinutesFromFields(' 9 ', ' 05 ')).toBe(9 * 60 + 5);
    expect(toMinutesFromFields(' 9abc ', '05')).toBeNull();
  });

  it('preserves valid boundary values 00:00 and 24:00', () => {
    expect(toMinutesFromFields('00', '00')).toBe(0);
    expect(toMinutesFromFields('24', '00')).toBe(1440);
  });
});

// ---------------------------------------------------------------------------
// parseTime
// ---------------------------------------------------------------------------

describe('parseTime', () => {
  it('parses a valid HH:MM string into minutes', () => {
    expect(parseTime('09:30')).toBe(9 * 60 + 30);
  });

  it('parses 00:00 as 0', () => {
    expect(parseTime('00:00')).toBe(0);
  });

  it('parses 24:00 as 1440 (end-of-day boundary)', () => {
    expect(parseTime('24:00')).toBe(1440);
  });

  it('rejects 24:01 (hour 24 with non-zero minutes)', () => {
    expect(parseTime('24:01')).toBeNull();
  });

  it('rejects hour > 24', () => {
    expect(parseTime('25:00')).toBeNull();
  });

  it('rejects minutes > 59', () => {
    expect(parseTime('10:60')).toBeNull();
  });

  it('rejects non-numeric input', () => {
    expect(parseTime('abc')).toBeNull();
  });

  it('rejects malformed input without colon', () => {
    expect(parseTime('1230')).toBeNull();
  });

  it('rejects empty string', () => {
    expect(parseTime('')).toBeNull();
  });

  it('trims whitespace around the input', () => {
    expect(parseTime('  08:45  ')).toBe(8 * 60 + 45);
  });
});

// ---------------------------------------------------------------------------
// fmt
// ---------------------------------------------------------------------------

describe('fmt', () => {
  it('formats zero minutes as 00:00', () => {
    expect(fmt(0)).toBe('00:00');
  });

  it('formats 1440 as 24:00', () => {
    expect(fmt(1440)).toBe('24:00');
  });

  it('formats 9 * 60 + 30 as 09:30', () => {
    expect(fmt(570)).toBe('09:30');
  });

  it('formats 15 * 60 as 15:00', () => {
    expect(fmt(900)).toBe('15:00');
  });

  it('formats 8 * 60 + 5 as 08:05 (zero-pads minutes)', () => {
    expect(fmt(485)).toBe('08:05');
  });

  it('formats 23:59 (highest valid minute value)', () => {
    expect(fmt(23 * 60 + 59)).toBe('23:59');
  });
});
