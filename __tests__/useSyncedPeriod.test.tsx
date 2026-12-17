import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Pressable, Text, View } from 'react-native';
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
  it('steps periods manually and syncs automatically when selectedDate changes', () => {
    const { getByTestId, rerender } = render(
      <PeriodHarness anchorIso="2026-12-17" selectedDate={null} />,
    );

    const dec2026 = 2026 * 12 + 11;
    expect(getByTestId('period').props.children).toBe(String(dec2026));

    act(() => {
      fireEvent.press(getByTestId('next'));
    });
    expect(getByTestId('period').props.children).toBe(String(dec2026 + 1));

    // Selecting a date in November 2026 syncs period back
    rerender(<PeriodHarness anchorIso="2026-12-17" selectedDate="2026-11-05" />);
    expect(getByTestId('period').props.children).toBe(String(dec2026 - 1));

    // Clearing selectedDate preserves current period
    rerender(<PeriodHarness anchorIso="2026-12-17" selectedDate={null} />);
    expect(getByTestId('period').props.children).toBe(String(dec2026 - 1));
  });
});
