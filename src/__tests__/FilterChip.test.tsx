import { fireEvent, render, screen } from '@testing-library/react-native';
import React, { useState } from 'react';
import { FilterChip } from '../components/FilterChip';

function ToggleableChip() {
  const [selected, setSelected] = useState(false);
  return (
    <FilterChip
      label="Sporting"
      selected={selected}
      onPress={() => setSelected((prev) => !prev)}
    />
  );
}

describe('FilterChip', () => {
  it('toggles selected accessibility state on press', async () => {
    await render(<ToggleableChip />);

    const chip = screen.getByRole('button', { name: 'Sporting' });
    expect(chip.props.accessibilityState).toEqual({ selected: false });

    await fireEvent.press(chip);
    expect(
      screen.getByRole('button', { name: 'Sporting' }).props.accessibilityState
    ).toEqual({ selected: true });
  });
});
