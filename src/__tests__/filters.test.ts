import { DEFAULT_FILTERS, filterBreeds, groupBreeds } from '../domain/filters';
import type { Breed, BreedGroup } from '../domain/types';

function makeBreed(overrides: Partial<Breed> & { id: string; name: string }): Breed {
  return {
    description: '',
    life: { min: 10, max: 14 },
    maleWeight: { min: 10, max: 20 },
    femaleWeight: { min: 8, max: 18 },
    maleHeight: { min: 35, max: 45 },
    femaleHeight: { min: 30, max: 40 },
    hypoallergenic: false,
    origin: { era: null, region: null, country: null },
    coat: { type: null, colors: [], length: 'short', rawLength: 'short' },
    traits: {
      energy: 3,
      barking: 2,
      drooling: 1,
      grooming: 2,
      shedding: 3,
      temperament: ['Friendly'],
      trainability: 4,
      goodWithDogs: 4,
      exerciseMinutes: 45,
      apartmentFriendly: 3,
      goodWithChildren: 5,
      goodWithStrangers: 4,
    },
    otherNames: [],
    recognizedBy: [],
    sources: [],
    images: [],
    groupId: 'g-sporting',
    sizeBand: 'medium',
    thumbUrl: null,
    searchText: overrides.name.toLowerCase(),
    ...overrides,
  };
}

const sampleBreeds: Breed[] = [
  makeBreed({
    id: '1',
    name: 'Golden Retriever',
    otherNames: ['Yellow Retriever'],
    groupId: 'g-sporting',
    sizeBand: 'large',
    coat: { type: 'Double', colors: ['Gold'], length: 'long', rawLength: 'long' },
    hypoallergenic: false,
    traits: {
      energy: 4,
      barking: 2,
      drooling: 2,
      grooming: 3,
      shedding: 4,
      temperament: ['Gentle'],
      trainability: 5,
      goodWithDogs: 5,
      exerciseMinutes: 60,
      apartmentFriendly: 2,
      goodWithChildren: 5,
      goodWithStrangers: 5,
    },
  }),
  makeBreed({
    id: '2',
    name: 'Poodle',
    otherNames: ['Caniche'],
    groupId: 'g-nonsporting',
    sizeBand: 'medium',
    coat: { type: 'Curly', colors: ['White'], length: 'medium', rawLength: 'medium' },
    hypoallergenic: true,
    traits: {
      energy: 4,
      barking: 3,
      drooling: 1,
      grooming: 5,
      shedding: 1,
      temperament: ['Intelligent'],
      trainability: 5,
      goodWithDogs: 3,
      exerciseMinutes: 45,
      apartmentFriendly: 4,
      goodWithChildren: 4,
      goodWithStrangers: 3,
    },
  }),
  makeBreed({
    id: '3',
    name: 'Chihuahua',
    groupId: null,
    sizeBand: 'small',
    coat: { type: 'Smooth', colors: ['Tan'], length: 'short', rawLength: 'short' },
    hypoallergenic: false,
    traits: {
      energy: 3,
      barking: 5,
      drooling: 1,
      grooming: 1,
      shedding: 2,
      temperament: ['Lively'],
      trainability: 3,
      goodWithDogs: 2,
      exerciseMinutes: 20,
      apartmentFriendly: 5,
      goodWithChildren: 2,
      goodWithStrangers: 2,
    },
  }),
];

describe('filterBreeds', () => {
  it('searches across name and otherNames case-insensitively', () => {
    const byAlias = filterBreeds(sampleBreeds, {
      ...DEFAULT_FILTERS,
      query: 'caniche',
    });
    expect(byAlias.map((b) => b.id)).toEqual(['2']);

    const byName = filterBreeds(sampleBreeds, {
      ...DEFAULT_FILTERS,
      query: 'GOLDEN',
    });
    expect(byName.map((b) => b.id)).toEqual(['1']);
  });

  it('filters by group, size, coat, hypoallergenic, and trait minimums', () => {
    const filtered = filterBreeds(sampleBreeds, {
      ...DEFAULT_FILTERS,
      groups: ['g-sporting', 'g-nonsporting'],
      sizes: ['large', 'medium'],
      coats: ['medium'],
      hypoallergenic: 'yes',
      traitMin: { good_with_children: 4, good_with_dogs: 3 },
    });
    expect(filtered.map((b) => b.id)).toEqual(['2']);

    const nonHypo = filterBreeds(sampleBreeds, {
      ...DEFAULT_FILTERS,
      hypoallergenic: 'no',
      traitMin: { good_with_strangers: 4 },
    });
    expect(nonHypo.map((b) => b.id)).toEqual(['1']);
  });

  it('matches wire coat filter via coat.type even when coat.length is short', () => {
    const wireBreed = makeBreed({
      id: '4',
      name: 'Affenpinscher',
      coat: { type: 'wire', colors: ['black'], length: 'short', rawLength: 'short' },
    });

    const wireMatches = filterBreeds([...sampleBreeds, wireBreed], {
      ...DEFAULT_FILTERS,
      coats: ['wire'],
    });
    expect(wireMatches.map((b) => b.id)).toEqual(['4']);

    const shortMatches = filterBreeds([...sampleBreeds, wireBreed], {
      ...DEFAULT_FILTERS,
      coats: ['short'],
    });
    expect(shortMatches.map((b) => b.id)).toEqual(['3', '4']);
  });
});

describe('groupBreeds', () => {
  it('produces sections ordered alphabetically by group name with ungrouped last', () => {
    const groupsById: Record<string, BreedGroup> = {
      'g-sporting': { id: 'g-sporting', name: 'Sporting', breedIds: ['1'] },
      'g-nonsporting': { id: 'g-nonsporting', name: 'Non-Sporting', breedIds: ['2'] },
    };

    const sections = groupBreeds(sampleBreeds, groupsById);
    expect(sections.map((s) => s.title)).toEqual([
      'Non-Sporting',
      'Sporting',
      'Other',
    ]);
    expect(sections[0]?.data.map((b) => b.name)).toEqual(['Poodle']);
    expect(sections[1]?.data.map((b) => b.name)).toEqual(['Golden Retriever']);
    expect(sections[2]?.data.map((b) => b.name)).toEqual(['Chihuahua']);
  });
});
