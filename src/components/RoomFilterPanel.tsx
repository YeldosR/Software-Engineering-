import { SlidersHorizontal, Users, X } from 'lucide-react';
import { EQUIPMENT } from '@/lib/rooms';

type RoomFilterPanelProps = {
  minAttendees: string;
  selectedEquipment: string[];
  matchCount: number;
  totalCount: number;
  hasActiveFilters: boolean;
  onMinAttendeesChange: (value: string) => void;
  onToggleEquipment: (id: string) => void;
  onClearFilters: () => void;
};

const inputClass =
  'w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200';

export default function RoomFilterPanel({
  minAttendees,
  selectedEquipment,
  matchCount,
  totalCount,
  hasActiveFilters,
  onMinAttendeesChange,
  onToggleEquipment,
  onClearFilters,
}: RoomFilterPanelProps) {
  return (
    <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <SlidersHorizontal className="h-4 w-4 text-sky-600" />
          Find a room
        </h2>
        <p className="text-xs font-medium text-slate-500">
          {matchCount} of {totalCount} rooms match
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div>
          <label htmlFor="min-attendees" className="mb-1.5 block text-sm font-medium text-slate-700">
            Minimum attendees
          </label>
          <div className="relative">
            <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="min-attendees"
              type="number"
              min={0}
              placeholder="Any"
              value={minAttendees}
              onChange={(e) => onMinAttendeesChange(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-700">
            Equipment (room must have all selected)
          </legend>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT.map((item) => {
              const isSelected = selectedEquipment.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onToggleEquipment(item.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition active:scale-[0.98] ${
                    isSelected
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-300 bg-white text-slate-600 hover:border-sky-400 hover:text-sky-700'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={onClearFilters}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 hover:text-sky-700"
        >
          <X className="h-3.5 w-3.5" />
          Clear filters
        </button>
      )}
    </section>
  );
}
