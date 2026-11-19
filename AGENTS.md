# Smart Campus Project Instructions

## Project Purpose

Smart Campus is a room availability checker for students. It checks whether a room is available for a requested time interval using fictional booking data.

## Project Structure

- `src/lib/checker.ts` — pure booking and time utility functions.
- `src/lib/rooms.ts` — room and booking fixture data.
- `src/components/RoomAvailabilityChecker.tsx` — main user interface.
- `src/lib/roomFilters.ts` — pure room filter functions.
- `src/components/RoomFilterPanel.tsx` — room filter controls.
- `src/lib/checker.test.ts`, `src/lib/roomFilters.test.ts`, `src/components/RoomAvailabilityChecker.test.tsx` — automated tests.

## Acceptance Criteria

Preserve all existing behavior:

- AC1: Reject invalid intervals and past requests.
- AC2: Reject durations longer than 120 minutes.
- AC3: Reject blocked rooms.
- AC4: Reject overlapping bookings but allow endpoint touching.
- AC5: Do not mutate room or booking fixture data.
- AC6: Preserve clear desktop and mobile feedback.
- AC7: Capacity and equipment filters narrow the room list without hiding blocked rooms or changing availability rules.

## Engineering Rules

- Prefer small, focused refactoring.
- Keep booking rules as pure functions.
- Avoid duplicated logic.
- Do not introduce unnecessary design patterns.
- Do not mutate ROOMS or BOOKINGS.
- Preserve the existing UI and responsive behavior.
- Do not add a backend, database, login, or booking creation.
- Fictional data only: the rooms and bookings in `rooms.ts` are invented; no real rooms, people, or campus systems.
- No database or backend.
- No secrets, API keys, or credentials in source or docs.
- No external deployments or publishing without owner approval.
- Explain changes before implementing them.
- Do not make unrelated changes.

## Verification

- Run `npm test` and report the actual result before proposing acceptance.
- Do not delete or weaken existing tests.
- Add focused regression tests when needed.
- Check desktop and mobile layouts, or state that they were not checked.
- Report exact commands and actual test results.
- List every modified file.