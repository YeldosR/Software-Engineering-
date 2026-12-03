import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  DoorClosed,
  Users,
  Building2,
  CalendarClock,
  Lock,
  Info,
  SearchX,
  Sparkles,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { BOOKINGS, EQUIPMENT, ROOMS, type Booking, type Room } from '@/lib/rooms';
import { checkAvailability, fmt, toMinutesFromFields, type CheckResult } from '@/lib/checker';
import { explainWithFallback, mockLlmAdapter, type ExplainResult, type LlmAdapter } from '@/lib/explainer';
import {
  filterRooms,
  hasActiveFilters,
  parseMinAttendees,
  pickActiveRoom,
  toggleEquipment,
  type RoomFilters,
} from '@/lib/roomFilters';
import RoomFilterPanel from '@/components/RoomFilterPanel';

type TimeInput = { hours: string; minutes: string };

function nowTimeInput(): TimeInput {
  const now = new Date();
  return {
    hours: String(now.getHours()).padStart(2, '0'),
    minutes: String(now.getMinutes()).padStart(2, '0'),
  };
}

function timeToHHMM(t: TimeInput): string {
  const h = t.hours || '00';
  const m = t.minutes || '00';
  return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
}

function equipmentLabels(room: Room): string {
  if (room.equipment.length === 0) return 'None';
  return room.equipment
    .map((id) => EQUIPMENT.find((item) => item.id === id)?.label ?? id)
    .join(', ');
}

const numInputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-center text-sm font-medium tabular-nums text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200';

export default function RoomAvailabilityChecker({
  explanationAdapter = mockLlmAdapter,
}: {
  explanationAdapter?: LlmAdapter;
}) {
  const [bookings] = useState<Booking[]>(() => BOOKINGS.map((b) => ({ ...b })));
  const [minAttendees, setMinAttendees] = useState<string>('');
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);
  const [roomId, setRoomId] = useState<string>(ROOMS[0].id);
  const [startTime, setStartTime] = useState<TimeInput>({ hours: '10', minutes: '00' });
  const [endTime, setEndTime] = useState<TimeInput>({ hours: '11', minutes: '00' });
  const [currentTime, setCurrentTime] = useState<TimeInput>(nowTimeInput());
  const [result, setResult] = useState<
    { available: boolean; reason: string } | null
  >(null);
  const [explanation, setExplanation] = useState<ExplainResult | null>(null);
  const [explaining, setExplaining] = useState(false);

  const filters: RoomFilters = {
    minCapacity: parseMinAttendees(minAttendees),
    equipmentIds: selectedEquipment,
  };
  const visibleRooms = filterRooms(ROOMS, filters);
  const activeRoom = pickActiveRoom(visibleRooms, roomId);
  const activeRoomId = activeRoom?.id ?? null;

  const roomBookings = useMemo(
    () =>
      bookings
        .filter((b) => b.roomId === activeRoomId)
        .sort((a, b) => a.start - b.start),
    [bookings, activeRoomId]
  );

  const currentMin = toMinutesFromFields(currentTime.hours, currentTime.minutes);

  const handleCheck = () => {
    if (!activeRoom) return;
    const start = toMinutesFromFields(startTime.hours, startTime.minutes);
    const end = toMinutesFromFields(endTime.hours, endTime.minutes);
    const now = currentMin;

    if (now === null) {
      setResult({ available: false, reason: 'Current time is invalid. Hours 0–24, minutes 0–59. Only 24:00 is allowed for hour 24.' });
      return;
    }
    if (start === null) {
      setResult({ available: false, reason: 'Start time is invalid. Hours 0–23, minutes 0–59.' });
      return;
    }
    if (end === null) {
      setResult({ available: false, reason: 'End time is invalid. Hours 0–24, minutes 0–59. Only 24:00 is allowed for hour 24.' });
      return;
    }

    const res = checkAvailability({ roomId: activeRoom.id, start, end, currentTime: now }, ROOMS, bookings);
    setResult(res.available ? { available: true, reason: '' } : { available: false, reason: res.reason });
  };

  const handleResetCurrentTime = () => { setCurrentTime(nowTimeInput()); setResult(null); setExplanation(null); };

  const handleRoomChange = (value: string) => {
    setRoomId(value);
    setResult(null);
    setExplanation(null);
  };

  const handleMinAttendeesChange = (value: string) => {
    setMinAttendees(value);
    setResult(null);
    setExplanation(null);
  };

  const handleToggleEquipment = (id: string) => {
    setSelectedEquipment((prev) => toggleEquipment(prev, id));
    setResult(null);
    setExplanation(null);
  };

  const handleClearFilters = () => {
    setMinAttendees('');
    setSelectedEquipment([]);
    setResult(null);
    setExplanation(null);
  };

  const updateField = (
    setter: React.Dispatch<React.SetStateAction<TimeInput>>,
    field: 'hours' | 'minutes',
    value: string
  ) => {
    setter((prev) => ({ ...prev, [field]: value }));
    setResult(null);
    setExplanation(null);
  };

  const handleExplain = async () => {
    if (!result || !activeRoom) return;
    const checkResult: CheckResult = result.available
      ? { available: true }
      : { available: false, reason: result.reason };
    setExplaining(true);
    setExplanation(null);
    try {
      const res = await explainWithFallback({
        roomLabel: activeRoom.name,
        startLabel: timeToHHMM(startTime),
        endLabel: timeToHHMM(endTime),
        result: checkResult,
      }, explanationAdapter);
      setExplanation(res);
    } catch {
      setExplanation({ ok: false, error: 'The explanation service is unavailable. Please try again.' });
    } finally {
      setExplaining(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-600 text-white">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Smart Campus Room Availability
              </h1>
              <p className="text-sm text-slate-500">
                Check whether a room is free for your desired time slot.
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <RoomFilterPanel
          minAttendees={minAttendees}
          selectedEquipment={selectedEquipment}
          matchCount={visibleRooms.length}
          totalCount={ROOMS.length}
          hasActiveFilters={hasActiveFilters(filters)}
          onMinAttendeesChange={handleMinAttendeesChange}
          onToggleEquipment={handleToggleEquipment}
          onClearFilters={handleClearFilters}
        />

        {activeRoom ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            {/* Form card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
                <Clock className="h-4 w-4 text-sky-600" />
                Check a time slot
              </h2>

              {/* Current time — Hours : Minutes number inputs */}
              <div className="mb-4 rounded-lg bg-slate-50 px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">
                    Current time (24-hour)
                  </span>
                  <button
                    onClick={handleResetCurrentTime}
                    className="text-xs font-medium text-sky-600 hover:text-sky-700"
                  >
                    Set to now
                  </button>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={24}
                    placeholder="HH"
                    aria-label="Current time hours"
                    value={currentTime.hours}
                    onChange={(e) => updateField(setCurrentTime, 'hours', e.target.value)}
                    className={numInputClass}
                  />
                  <span className="text-sm font-bold text-slate-400">:</span>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    placeholder="MM"
                    aria-label="Current time minutes"
                    value={currentTime.minutes}
                    onChange={(e) => updateField(setCurrentTime, 'minutes', e.target.value)}
                    className={numInputClass}
                  />
                </div>
              </div>

              {/* Room select */}
              <label htmlFor="room-select" className="mb-1.5 block text-sm font-medium text-slate-700">Room</label>
              <div className="relative mb-4">
                <select
                  id="room-select"
                  value={activeRoom.id}
                  onChange={(e) => handleRoomChange(e.target.value)}
                  className="w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 py-2.5 pr-10 text-sm font-medium text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
                >
                  {visibleRooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} — {r.building}{r.blocked ? ' (Blocked)' : ''}
                    </option>
                  ))}
                </select>
                <DoorClosed className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>

              {/* Room meta */}
              <div className="mb-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-slate-200 px-2 py-2">
                  <Building2 className="mx-auto mb-1 h-4 w-4 text-slate-400" />
                  <p className="text-[11px] text-slate-500">Building</p>
                  <p className="truncate text-xs font-semibold text-slate-700">{activeRoom.building}</p>
                </div>
                <div className="rounded-lg border border-slate-200 px-2 py-2">
                  <Users className="mx-auto mb-1 h-4 w-4 text-slate-400" />
                  <p className="text-[11px] text-slate-500">Capacity</p>
                  <p className="text-xs font-semibold text-slate-700">{activeRoom.capacity}</p>
                </div>
                <div className="rounded-lg border border-slate-200 px-2 py-2">
                  <Lock className="mx-auto mb-1 h-4 w-4 text-slate-400" />
                  <p className="text-[11px] text-slate-500">Status</p>
                  <p className={`text-xs font-semibold ${activeRoom.blocked ? 'text-red-600' : 'text-emerald-600'}`}>
                    {activeRoom.blocked ? 'Blocked' : 'Open'}
                  </p>
                </div>
              </div>
              <p className="mb-4 text-xs text-slate-500">
                Equipment: <span className="font-medium text-slate-700">{equipmentLabels(activeRoom)}</span>
              </p>

              {/* Start / End — Hours : Minutes number inputs */}
              <div className="mb-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Start time</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={23}
                      placeholder="HH"
                      aria-label="Start time hours"
                      value={startTime.hours}
                      onChange={(e) => updateField(setStartTime, 'hours', e.target.value)}
                      className={numInputClass}
                    />
                    <span className="text-sm font-bold text-slate-400">:</span>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      placeholder="MM"
                      aria-label="Start time minutes"
                      value={startTime.minutes}
                      onChange={(e) => updateField(setStartTime, 'minutes', e.target.value)}
                      className={numInputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">End time</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={24}
                      placeholder="HH"
                      aria-label="End time hours"
                      value={endTime.hours}
                      onChange={(e) => updateField(setEndTime, 'hours', e.target.value)}
                      className={numInputClass}
                    />
                    <span className="text-sm font-bold text-slate-400">:</span>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      placeholder="MM"
                      aria-label="End time minutes"
                      value={endTime.minutes}
                      onChange={(e) => updateField(setEndTime, 'minutes', e.target.value)}
                      className={numInputClass}
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={handleCheck}
                className="w-full rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 active:scale-[0.99]"
              >
                Check availability
              </button>

              {result && (
                <button
                  onClick={handleExplain}
                  disabled={explaining}
                  className="mt-2 w-full rounded-lg border border-sky-200 bg-white px-4 py-2.5 text-sm font-semibold text-sky-700 shadow-sm transition hover:bg-sky-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {explaining ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Explaining…
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <Sparkles className="h-4 w-4" />
                      Explain availability
                    </span>
                  )}
                </button>
              )}

              {/* Result */}
              {result && (
                <div
                  className={`mt-4 flex items-start gap-3 rounded-lg border p-3.5 transition ${
                    result.available
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-red-200 bg-red-50'
                  }`}
                >
                  {result.available ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-bold ${
                        result.available ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {result.available ? 'Available' : 'Unavailable'}
                    </p>
                    {!result.available && (
                      <p className="mt-0.5 text-sm text-red-600">{result.reason}</p>
                    )}
                    {result.available && (
                      <p className="mt-0.5 text-sm text-emerald-600">
                        Room {activeRoom.name} is free from {timeToHHMM(startTime)} to {timeToHHMM(endTime)}.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Explanation (separate from confirmed availability status) */}
              {explanation && (
                <div
                  className="mt-4 rounded-lg border border-sky-200 bg-sky-50 p-3.5"
                  role="status"
                  aria-label="Availability explanation"
                >
                  <div className="flex items-start gap-2.5">
                    {explanation.ok ? (
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    )}
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">
                        {explanation.ok ? 'AI explanation' : 'Explanation unavailable'}
                      </p>
                      {explanation.ok ? (
                        <p className="mt-0.5 text-sm text-slate-700">
                          {explanation.explanation}
                        </p>
                      ) : (
                        <p className="mt-0.5 text-sm text-amber-700">
                          {explanation.error}
                        </p>
                      )}
                      {explanation.ok && (
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          Generated from the confirmed availability result. This explanation is advisory only.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Hint */}
              <p className="mt-4 flex items-start gap-1.5 text-xs text-slate-400">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Max booking length is 120 minutes. End may be 24:00 (= midnight). Touching endpoints (e.g. 10:00–11:00 next to 11:00–12:00) are allowed.
              </p>
            </section>

            {/* Schedule card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
                <DoorClosed className="h-4 w-4 text-sky-600" />
                {activeRoom.name} schedule today
              </h2>

              {roomBookings.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center">
                  <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-500" />
                  <p className="text-sm font-medium text-slate-600">No bookings today</p>
                  <p className="text-xs text-slate-400">This room is completely free.</p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {roomBookings.map((b) => (
                    <li
                      key={b.id}
                      className="flex items-center gap-3 rounded-lg border border-slate-200 px-3.5 py-3 transition hover:border-slate-300"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                        <Clock className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">{b.title}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {fmt(b.start)} – {fmt(b.end)} ({b.end - b.start} min)
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {/* Timeline visual */}
              <div className="mt-5">
                <p className="mb-1.5 text-xs font-medium text-slate-500">Daily timeline (00:00 → 24:00)</p>
                <Timeline bookings={roomBookings} blocked={activeRoom.blocked} currentTime={currentMin ?? 0} />
                <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                  <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span>
                </div>
              </div>
            </section>
          </div>
        ) : (
          <NoRoomsMatch onClearFilters={handleClearFilters} />
        )}
      </main>
    </div>
  );
}

function NoRoomsMatch({ onClearFilters }: { onClearFilters: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
      <SearchX className="mx-auto mb-3 h-10 w-10 text-slate-400" />
      <p className="text-base font-semibold text-slate-800">No rooms match your filters</p>
      <p className="mt-1 text-sm text-slate-500">
        Try a lower attendee count or fewer equipment items.
      </p>
      <button
        type="button"
        onClick={onClearFilters}
        className="mt-5 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
      >
        Clear filters
      </button>
    </div>
  );
}

function Timeline({
  bookings,
  blocked,
  currentTime,
}: {
  bookings: Booking[];
  blocked: boolean;
  currentTime: number;
}) {
  return (
    <div className="relative h-7 w-full overflow-hidden rounded-md bg-slate-100">
      {/* current time marker */}
      {currentTime >= 0 && currentTime <= 1440 && (
        <div
          className="absolute top-0 z-20 h-full w-0.5 bg-amber-500"
          style={{ left: `${(currentTime / 1440) * 100}%` }}
          title={`Now: ${fmt(currentTime)}`}
        />
      )}
      {blocked && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-red-100/70 text-[11px] font-semibold text-red-600">
          Room blocked
        </div>
      )}
      {!blocked &&
        bookings.map((b) => (
          <div
            key={b.id}
            className="absolute top-0 z-10 flex h-full items-center justify-center overflow-hidden bg-sky-500 px-1 text-[10px] font-medium text-white"
            style={{
              left: `${(b.start / 1440) * 100}%`,
              width: `${((b.end - b.start) / 1440) * 100}%`,
            }}
            title={`${b.title} ${fmt(b.start)}–${fmt(b.end)}`}
          >
            <span className="truncate">{b.title}</span>
          </div>
        ))}
    </div>
  );
}
