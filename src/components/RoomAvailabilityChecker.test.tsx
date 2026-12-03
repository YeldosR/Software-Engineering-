import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RoomAvailabilityChecker from '@/components/RoomAvailabilityChecker';
import { SAFE_EXPLANATION_ERROR, type LlmAdapter } from '@/lib/explainer';

function roomSelect() {
  return screen.getByRole('combobox', { name: 'Room' });
}

function visibleRoomNames(): string[] {
  return within(roomSelect())
    .getAllByRole('option')
    .map((option) => option.textContent?.split(' — ')[0] ?? '');
}

function equipmentButton(name: string) {
  return screen.getByRole('button', { name });
}

describe('RoomAvailabilityChecker UI', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 10, 8, 0));
    render(<RoomAvailabilityChecker />);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders the room filter panel with all filter controls', () => {
    expect(screen.getByRole('heading', { name: 'Find a room' })).toBeTruthy();
    expect(screen.getByText('5 of 5 rooms match')).toBeTruthy();
    expect(screen.getByLabelText('Minimum attendees')).toBeTruthy();
    expect(screen.getByRole('group', { name: /Equipment/ })).toBeTruthy();
    expect(equipmentButton('Projector').getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();
  });

  it('hides rooms below the minimum capacity', async () => {
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Minimum attendees'), '30');

    expect(visibleRoomNames()).toEqual(['A101', 'D105']);
    expect(screen.getByText('2 of 5 rooms match')).toBeTruthy();
  });

  it('shows only rooms that contain a single selected equipment item', async () => {
    const user = userEvent.setup();

    await user.click(equipmentButton('Whiteboard'));

    expect(equipmentButton('Whiteboard').getAttribute('aria-pressed')).toBe('true');
    expect(visibleRoomNames()).toEqual(['A101', 'B220', 'D105']);
  });

  it('requires a room to contain all selected equipment items', async () => {
    const user = userEvent.setup();

    await user.click(equipmentButton('Projector'));
    await user.click(equipmentButton('Whiteboard'));

    expect(visibleRoomNames()).toEqual(['A101', 'D105']);
    expect(screen.queryByRole('option', { name: /C310/ })).toBeNull();
  });

  it('shows an empty state when no rooms match the filters', async () => {
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Minimum attendees'), '100');

    expect(screen.getByText('No rooms match your filters')).toBeTruthy();
    expect(screen.queryByRole('combobox', { name: 'Room' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Clear filters' })).toHaveLength(2);
  });

  it('restores all rooms when Clear filters is clicked after an empty result', async () => {
    const user = userEvent.setup();
    const attendeesInput = screen.getByLabelText('Minimum attendees') as HTMLInputElement;

    await user.type(attendeesInput, '100');
    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]);

    expect(attendeesInput.value).toBe('');
    expect(screen.getByText('5 of 5 rooms match')).toBeTruthy();
    expect(visibleRoomNames()).toEqual(['A101', 'B220', 'C310', 'D105', 'E402']);
  });

  it('clears equipment selections when Clear filters is clicked', async () => {
    const user = userEvent.setup();

    await user.click(equipmentButton('Projector'));
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(equipmentButton('Projector').getAttribute('aria-pressed')).toBe('false');
    expect(visibleRoomNames()).toHaveLength(5);
  });

  it('never reports a blocked room as available', async () => {
    const user = userEvent.setup();

    await user.selectOptions(roomSelect(), 'r3');
    await user.click(screen.getByRole('button', { name: 'Check availability' }));

    expect(screen.getByText('Unavailable')).toBeTruthy();
    expect(screen.getByText('Room C310 is currently blocked.')).toBeTruthy();
    expect(screen.queryByText('Available')).toBeNull();
  });

  it('updates room details and schedule when another room is selected', async () => {
    const user = userEvent.setup();

    await user.selectOptions(roomSelect(), 'r4');

    expect(screen.getByRole('heading', { name: 'D105 schedule today' })).toBeTruthy();
    expect(screen.getByText('Arts Center')).toBeTruthy();
    expect(screen.getByText('Projector, Whiteboard, Video conferencing')).toBeTruthy();
    expect(within(screen.getByRole('list')).getByText('Painting Workshop')).toBeTruthy();
    expect(screen.queryByText('Calculus Lecture')).toBeNull();
  });

  it('clears the previous availability result when the selected room changes', async () => {
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Check availability' }));
    expect(screen.getByText('Unavailable')).toBeTruthy();

    await user.selectOptions(roomSelect(), 'r4');

    expect(screen.queryByText('Unavailable')).toBeNull();
    expect(screen.queryByText('Available')).toBeNull();
  });

  it('does not show the Explain button before a check is run', () => {
    expect(screen.queryByRole('button', { name: /Explain availability/ })).toBeNull();
  });

  it('shows the Explain button after a check is run', async () => {
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Check availability' }));

    expect(screen.getByRole('button', { name: /Explain availability/ })).toBeTruthy();
  });

  it('displays an explanation after clicking Explain availability', async () => {
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Check availability' }));
    await user.click(screen.getByRole('button', { name: /Explain availability/ }));

    const region = await screen.findByRole('status', { name: 'Availability explanation' });
    expect(region).toBeTruthy();
    expect(screen.getByText('AI explanation')).toBeTruthy();
  });

  it('clears the explanation when the selected room changes', async () => {
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Check availability' }));
    await user.click(screen.getByRole('button', { name: /Explain availability/ }));
    await screen.findByRole('status', { name: 'Availability explanation' });

    await user.selectOptions(roomSelect(), 'r4');

    expect(screen.queryByRole('status', { name: 'Availability explanation' })).toBeNull();
  });

  it('shows the explanation separately from the confirmed availability status', async () => {
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Check availability' }));
    await user.click(screen.getByRole('button', { name: /Explain availability/ }));

    await screen.findByRole('status', { name: 'Availability explanation' });
    // Confirmed status and explanation coexist independently
    expect(screen.getByText('Unavailable')).toBeTruthy();
    expect(screen.getByText('AI explanation')).toBeTruthy();
  });

  it('keeps the confirmed availability status when the simulated mock adapter fails', async () => {
    cleanup();
    const simulatedMockFailure: LlmAdapter = async () => {
      throw new Error('simulated mock adapter failure');
    };
    render(<RoomAvailabilityChecker explanationAdapter={simulatedMockFailure} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Check availability' }));
    expect(screen.getByText('Unavailable')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Explain availability/ }));

    const explanation = await screen.findByRole('status', { name: 'Availability explanation' });
    expect(screen.getByText('Unavailable')).toBeTruthy();
    expect(screen.queryByText('Available')).toBeNull();
    expect(within(explanation).getByText('Explanation unavailable')).toBeTruthy();
    expect(within(explanation).getByText(SAFE_EXPLANATION_ERROR)).toBeTruthy();
  });
});
