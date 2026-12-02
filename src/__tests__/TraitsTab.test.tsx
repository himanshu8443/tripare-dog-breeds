import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { TraitsTab } from '../components/breed/TraitsTab';
import type { BreedTraits } from '../domain/types';

describe('TraitsTab', () => {
  const traits: BreedTraits = {
    energy: 3,
    barking: 2,
    drooling: 1,
    grooming: 4,
    shedding: 4,
    trainability: 5,
    goodWithDogs: 5,
    exerciseMinutes: 60,
    apartmentFriendly: 3,
    goodWithChildren: 5,
    goodWithStrangers: 4,
    temperament: ['Friendly', 'Alert', 'Playful'],
  };

  it('renders numeric trait scale labels, exercise minutes, and temperament tags', async () => {
    await render(<TraitsTab traits={traits} />);

    expect(screen.getByLabelText('Energy 3 out of 5')).toBeTruthy();
    expect(screen.getByLabelText('Trainability 5 out of 5')).toBeTruthy();
    expect(screen.getByLabelText('Exercise 60 minutes per day')).toBeTruthy();
    expect(screen.getByText('60 min/day')).toBeTruthy();
    expect(screen.getByText('Friendly')).toBeTruthy();
    expect(screen.getByText('Alert')).toBeTruthy();
    expect(screen.getByText('Playful')).toBeTruthy();
  });
});
