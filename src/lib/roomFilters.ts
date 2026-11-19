import type { Room } from './rooms';

export type RoomFilters = {
  minCapacity: number;
  equipmentIds: string[];
};

export function parseMinAttendees(value: string): number {
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
}

export function toggleEquipment(selected: string[], id: string): string[] {
  return selected.includes(id)
    ? selected.filter((item) => item !== id)
    : [...selected, id];
}

export function hasActiveFilters(filters: RoomFilters): boolean {
  return filters.minCapacity > 0 || filters.equipmentIds.length > 0;
}

export function filterRooms(rooms: Room[], filters: RoomFilters): Room[] {
  return rooms.filter(
    (room) =>
      room.capacity >= filters.minCapacity &&
      filters.equipmentIds.every((id) => room.equipment.includes(id))
  );
}

export function pickActiveRoom(rooms: Room[], selectedId: string): Room | null {
  return rooms.find((room) => room.id === selectedId) ?? rooms[0] ?? null;
}
