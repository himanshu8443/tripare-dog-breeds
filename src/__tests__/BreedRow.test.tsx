import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { BreedRow } from '../components/BreedRow';
import type { BreedListItem } from '../domain/listViewModel';

jest.mock('expo-image', () => {
  const { View } = jest.requireActual<typeof import('react-native')>(
    'react-native'
  );
  return {
    Image: (props: Record<string, unknown>) => (
      <View testID="expo-image" {...props} />
    ),
  };
});

describe('BreedRow', () => {
  const item: BreedListItem = {
    id: 'breed-1',
    name: 'Golden Retriever',
    groupName: 'Sporting',
    sizeLabel: 'Large',
    thumbUrl: 'https://example.com/golden-thumb.jpg',
    temperamentText: 'Friendly • Intelligent • Devoted',
  };

  it('renders breed details and handles press', async () => {
    const onPress = jest.fn();
    await render(<BreedRow item={item} onPress={onPress} />);

    expect(screen.getByText('Golden Retriever')).toBeTruthy();
    expect(screen.getByText('Sporting • Large')).toBeTruthy();
    expect(screen.getByText('Friendly • Intelligent • Devoted')).toBeTruthy();

    const button = screen.getByRole('button');
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledWith('breed-1');
  });
});
