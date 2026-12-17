import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Animated, Pressable, Text, View } from 'react-native';
import { useSyncedPeriod } from '../src/hooks/useSyncedPeriod';

function PeriodHarness({
  anchorIso,
  selectedDate,
}: {
  anchorIso: string;
  selectedDate: string | null;
}) {
  const { period, step } = useSyncedPeriod({
    anchorIso,
    selectedDate,
    resolvePeriod: (iso) => Number(iso.slice(0, 4)) * 12 + (Number(iso.slice(5, 7)) - 1),
    comparePeriods: (a, b) => a - b,
    stepPeriod: (p, delta) => p + delta,
  });

  return (
    <View>
      <Text testID="period">{String(period)}</Text>
      <Pressable testID="next" onPress={() => step(1)} />
      <Pressable testID="prev" onPress={() => step(-1)} />
    </View>
  );
}

describe('useSyncedPeriod', () => {
  it('steps periods manually, syncs with selectedDate and anchorIso, and cleans up on unmount', () => {
    const timingSpy = jest.spyOn(Animated, 'timing');
    const { getByTestId, rerender, unmount } = render(
      <PeriodHarness anchorIso="2026-12-17" selectedDate="2026-11-05" />,
    );

    const dec2026 = 2026 * 12 + 11;
    const nov2026 = dec2026 - 1;
    expect(getByTestId('period').props.children).toBe(String(nov2026));

    // Selecting another day in the SAME period (cmp === 0) does not re-trigger transition
    timingSpy.mockClear();
    rerender(<PeriodHarness anchorIso="2026-12-17" selectedDate="2026-11-20" />);
    expect(timingSpy).not.toHaveBeenCalled();

    // Stepping forward triggers transition
    act(() => {
      fireEvent.press(getByTestId('next'));
    });
    expect(getByTestId('period').props.children).toBe(String(dec2026));
    expect(timingSpy).toHaveBeenCalled();

    // Clearing selectedDate preserves current period; changing anchorIso while null syncs to new anchor
    rerender(<PeriodHarness anchorIso="2026-12-17" selectedDate={null} />);
    expect(getByTestId('period').props.children).toBe(String(dec2026));

    rerender(<PeriodHarness anchorIso="2027-01-01" selectedDate={null} />);
    expect(getByTestId('period').props.children).toBe(String(dec2026 + 1));

    unmount();
    timingSpy.mockRestore();
  });
});
