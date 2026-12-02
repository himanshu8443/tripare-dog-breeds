import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { GalleryTab } from '../components/breed/GalleryTab';
import type { BreedImage } from '../domain/types';
import { markImageAccessed } from '../images/imageCache';

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual<typeof import('react-native')>(
    'react-native'
  );
  return {
    SafeAreaView: View,
  };
});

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

jest.mock('../images/imageCache', () => ({
  getImageUrlForContext: jest.fn(
    (img: BreedImage, ctx: 'list' | 'gallery' | 'fullscreen') => {
      if (ctx === 'list') return img.thumb ?? img.medium ?? img.url ?? img.large;
      if (ctx === 'gallery') return img.medium ?? img.url ?? img.thumb ?? img.large;
      return img.large ?? img.url ?? img.medium ?? img.thumb;
    }
  ),
  markImageAccessed: jest.fn(async () => {}),
}));

describe('GalleryTab', () => {
  const images: BreedImage[] = [
    {
      id: 'img-1',
      url: 'https://img.test/orig1.jpg',
      thumb: 'https://img.test/thumb1.jpg',
      medium: 'https://img.test/med1.jpg',
      large: 'https://img.test/large1.jpg',
      attribution: {
        author: 'Futurebreak',
        license: 'CC0',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        source: 'wikimedia_commons',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Affenpinscher.jpg',
      },
    },
    {
      id: 'img-2',
      url: 'https://img.test/orig2.jpg',
      thumb: 'https://img.test/thumb2.jpg',
      medium: 'https://img.test/med2.jpg',
      large: 'https://img.test/large2.jpg',
      attribution: {
        author: 'Photographer Two',
        license: 'CC-BY-4.0',
        licenseUrl: null,
        source: 'flickr',
        sourceUrl: null,
      },
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it(
    'renders formatted attribution, tracks slide 0 cache access, and shows attribution in full-screen modal',
    async () => {
      await render(<GalleryTab images={images} breedName="Affenpinscher" />);

    expect(screen.getByText('1 / 2')).toBeTruthy();
    expect(screen.getByText('Futurebreak')).toBeTruthy();
    expect(screen.getByText('CC0')).toBeTruthy();
    expect(screen.getByText('Wikimedia Commons')).toBeTruthy();
    expect(markImageAccessed).toHaveBeenCalledWith(
      'https://img.test/med1.jpg',
      'gallery'
    );

    const slideButton = screen.getByRole('button', {
      name: 'View Affenpinscher photo 1 of 2 full screen',
    });
    await fireEvent.press(slideButton);

    expect(markImageAccessed).toHaveBeenCalledWith(
      'https://img.test/large1.jpg',
      'fullscreen'
    );
    expect(screen.getByText('Author: Futurebreak')).toBeTruthy();
    expect(screen.getByText('License: CC0')).toBeTruthy();
    expect(screen.getByText('Source: Wikimedia Commons')).toBeTruthy();
    },
    15_000
  );
});
