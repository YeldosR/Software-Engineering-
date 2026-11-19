import { describe, it, expect } from 'vitest';
import { checkAvailability } from './checker';
import { ROOMS } from './rooms';
import type { Room } from './rooms';
import {
  filterRooms,
  hasActiveFilters,
  parseMinAttendees,
  pickActiveRoom,
  toggleEquipment,
} from './roomFilters';

const NO_FILTERS = { minCapacity: 0, equipmentIds: [] };

function roomIds(rooms: Room[]): string[] {
  return rooms.map((r) => r.id);
}

describe('filterRooms', () => {
  it('returns every room when no filters are applied', () => {
    expect(roomIds(filterRooms(ROOMS, NO_FILTERS))).toEqual(['r1', 'r2', 'r3', 'r4', 'r5']);
  });

  it('includes a room whose capacity equals the requested attendee count', () => {
    const result = filterRooms(ROOMS, { minCapacity: 40, equipmentIds: [] });
    expect(roomIds(result)).toEqual(['r1', 'r4']);
  });

  it('excludes rooms with capacity below the requested attendee count', () => {
    const result = filterRooms(ROOMS, { minCapacity: 21, equipmentIds: [] });
    expect(roomIds(result)).toEqual(['r1', 'r2', 'r4']);
  });

  it('requires a room to contain every selected equipment item', () => {
    const result = filterRooms(ROOMS, { minCapacity: 0, equipmentIds: ['projector', 'whiteboard'] });
    expect(roomIds(result)).toEqual(['r1', 'r4']);
  });

  it('matches rooms that have a single selected equipment item', () => {
    const result = filterRooms(ROOMS, { minCapacity: 0, equipmentIds: ['lab-benches'] });
    expect(roomIds(result)).toEqual(['r2']);
  });

  it('combines capacity and equipment filters', () => {
    const result = filterRooms(ROOMS, { minCapacity: 30, equipmentIds: ['video-conferencing'] });
    expect(roomIds(result)).toEqual(['r4']);
  });

  it('returns an empty list when no room matches', () => {
    const result = filterRooms(ROOMS, { minCapacity: 100, equipmentIds: [] });
    expect(result).toEqual([]);
  });

  it('keeps blocked rooms in the results so they stay visible', () => {
    const result = filterRooms(ROOMS, { minCapacity: 0, equipmentIds: ['projector'] });
    expect(result.find((r) => r.id === 'r3')?.blocked).toBe(true);
  });

  it('does not mutate the input rooms array or room objects', () => {
    const before = ROOMS.map((r) => ({ ...r, equipment: [...r.equipment] }));
    filterRooms(ROOMS, { minCapacity: 30, equipmentIds: ['projector'] });
    expect(ROOMS).toEqual(before);
  });
});

describe('parseMinAttendees', () => {
  it('parses a numeric string into a count', () => {
    expect(parseMinAttendees('25')).toBe(25);
  });

  it('treats blank, non-numeric and negative input as no minimum', () => {
    expect(parseMinAttendees('')).toBe(0);
    expect(parseMinAttendees('abc')).toBe(0);
    expect(parseMinAttendees('-5')).toBe(0);
  });
});

describe('toggleEquipment', () => {
  it('adds an item that is not selected without mutating the input', () => {
    const selected = ['projector'];
    expect(toggleEquipment(selected, 'whiteboard')).toEqual(['projector', 'whiteboard']);
    expect(selected).toEqual(['projector']);
  });

  it('removes an item that is already selected', () => {
    expect(toggleEquipment(['projector', 'whiteboard'], 'projector')).toEqual(['whiteboard']);
  });
});

describe('hasActiveFilters', () => {
  it('is false when no capacity or equipment filter is set', () => {
    expect(hasActiveFilters(NO_FILTERS)).toBe(false);
  });

  it('is true when either a capacity or an equipment filter is set', () => {
    expect(hasActiveFilters({ minCapacity: 10, equipmentIds: [] })).toBe(true);
    expect(hasActiveFilters({ minCapacity: 0, equipmentIds: ['projector'] })).toBe(true);
  });
});

describe('pickActiveRoom', () => {
  it('keeps the selected room when it is still visible', () => {
    const visible = filterRooms(ROOMS, { minCapacity: 0, equipmentIds: ['projector'] });
    expect(pickActiveRoom(visible, 'r4')?.id).toBe('r4');
  });

  it('falls back to the first visible room when the selected room is filtered out', () => {
    const visible = filterRooms(ROOMS, { minCapacity: 0, equipmentIds: ['lab-benches'] });
    expect(pickActiveRoom(visible, 'r1')?.id).toBe('r2');
  });

  it('returns null when no rooms are visible', () => {
    expect(pickActiveRoom([], 'r1')).toBeNull();
  });
});

describe('filters combined with availability checks', () => {
  it('still rejects a blocked room that matches the filters', () => {
    const visible = filterRooms(ROOMS, { minCapacity: 0, equipmentIds: ['projector'] });
    const blockedRoom = visible.find((r) => r.id === 'r3');
    expect(blockedRoom).toBeDefined();
    const result = checkAvailability(
      { roomId: 'r3', start: 15 * 60, end: 16 * 60, currentTime: 8 * 60 },
      ROOMS,
      [],
    );
    expect(result).toEqual({ available: false, reason: 'Room C310 is currently blocked.' });
  });

  it('accepts a filtered room that is free in the requested slot', () => {
    const visible = filterRooms(ROOMS, { minCapacity: 30, equipmentIds: ['video-conferencing'] });
    const room = pickActiveRoom(visible, 'r4');
    expect(room?.id).toBe('r4');
    const result = checkAvailability(
      { roomId: 'r4', start: 15 * 60, end: 16 * 60, currentTime: 8 * 60 },
      ROOMS,
      [],
    );
    expect(result).toEqual({ available: true });
  });
});
