export type Room = {
  id: string;
  name: string;
  building: string;
  capacity: number;
  blocked: boolean;
  equipment: string[];
};

export type Booking = {
  id: string;
  roomId: string;
  title: string;
  start: number; // minutes from 00:00
  end: number;   // minutes from 00:00
};

export type Equipment = {
  id: string;
  label: string;
};

export const EQUIPMENT: Equipment[] = [
  { id: 'projector', label: 'Projector' },
  { id: 'whiteboard', label: 'Whiteboard' },
  { id: 'video-conferencing', label: 'Video conferencing' },
  { id: 'lab-benches', label: 'Lab benches' },
];

export const ROOMS: Room[] = [
  { id: 'r1', name: 'A101', building: 'Engineering Block', capacity: 40, blocked: false, equipment: ['projector', 'whiteboard'] },
  { id: 'r2', name: 'B220', building: 'Science Wing', capacity: 25, blocked: false, equipment: ['whiteboard', 'lab-benches'] },
  { id: 'r3', name: 'C310', building: 'Library Tower', capacity: 12, blocked: true, equipment: ['projector', 'video-conferencing'] },
  { id: 'r4', name: 'D105', building: 'Arts Center', capacity: 60, blocked: false, equipment: ['projector', 'whiteboard', 'video-conferencing'] },
  { id: 'r5', name: 'E402', building: 'Business Hub', capacity: 20, blocked: false, equipment: ['video-conferencing'] },
];

export const BOOKINGS: Booking[] = [
  { id: 'b1', roomId: 'r1', title: 'Calculus Lecture', start: 9 * 60, end: 10 * 60 + 30 },
  { id: 'b2', roomId: 'r1', title: 'Office Hours', start: 14 * 60, end: 15 * 60 },
  { id: 'b3', roomId: 'r2', title: 'Physics Lab', start: 11 * 60, end: 12 * 60 + 30 },
  { id: 'b4', roomId: 'r4', title: 'Painting Workshop', start: 13 * 60, end: 15 * 60 },
  { id: 'b5', roomId: 'r5', title: 'Team Sync', start: 16 * 60, end: 17 * 60 },
];
