import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { OverviewTab } from '../components/breed/OverviewTab';
import type { Breed } from '../domain/types';

describe('OverviewTab', () => {
  const breed: Breed = {
    id: 'b-affen',
    name: 'Affenpinscher',
    description: 'Small playful German terrier.',
    life: { min: 14, max: 16 },
    maleWeight: { min: 4, max: 6 },
    femaleWeight: { min: 4, max: 6 },
    maleHeight: { min: 23, max: 29 },
    femaleHeight: { min: 23, max: 29 },
    hypoallergenic: true,
    origin: {
      era: '17th century',
      region: 'Central Europe',
      country: 'Germany',
    },
    coat: {
      type: 'wire',
      colors: ['black', 'gray'],
      length: 'short',
      rawLength: 'short',
    },
    traits: {
      energy: 3,
      barking: 3,
      drooling: 1,
      grooming: 3,
      shedding: 2,
      temperament: ['Confident'],
      trainability: 3,
      goodWithDogs: 3,
      exerciseMinutes: 30,
      apartmentFriendly: 5,
      goodWithChildren: 3,
      goodWithStrangers: 2,
    },
    otherNames: ['Monkey Terrier', 'Affen'],
    recognizedBy: ['AKC', 'FCI'],
    sources: [],
    images: [],
    groupId: 'g-toy',
    sizeBand: 'small',
    thumbUrl: null,
    searchText: 'affenpinscher monkey terrier affen',
  };

  it('renders description, vital stats, coat info, origin, aliases, and kennel clubs', async () => {
    await render(<OverviewTab breed={breed} />);

    expect(screen.getByText('Small playful German terrier.')).toBeTruthy();
    expect(screen.getByText('14–16 years')).toBeTruthy();
    expect(screen.getByText('Small')).toBeTruthy();
    expect(screen.getByText('Yes')).toBeTruthy();
    expect(screen.getByText('Coat')).toBeTruthy();
    expect(screen.getByText('Short')).toBeTruthy();
    expect(screen.getByText('Wire')).toBeTruthy();
    expect(screen.getByText('black, gray')).toBeTruthy();
    expect(screen.getByText('Germany')).toBeTruthy();
    expect(screen.getByText('Monkey Terrier, Affen')).toBeTruthy();
    expect(screen.getByText('AKC')).toBeTruthy();
    expect(screen.getByText('FCI')).toBeTruthy();
  });
});
