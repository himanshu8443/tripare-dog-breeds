import { act, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

function Probe({ value, delayMs }: { value: string; delayMs: number }) {
  const debounced = useDebouncedValue(value, delayMs);
  return <Text testID="debounced">{debounced}</Text>;
}

describe('useDebouncedValue', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('updates value only after delay elapses', async () => {
    const { rerender } = await render(<Probe value="akita" delayMs={300} />);
    expect(screen.getByTestId('debounced').props.children).toBe('akita');

    await rerender(<Probe value="beagle" delayMs={300} />);
    expect(screen.getByTestId('debounced').props.children).toBe('akita');

    await act(async () => {
      jest.advanceTimersByTime(299);
    });
    expect(screen.getByTestId('debounced').props.children).toBe('akita');

    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.getByTestId('debounced').props.children).toBe('beagle');
  });
});
