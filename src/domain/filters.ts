import type { Breed, BreedGroup, CoatLength, SizeBand } from './types';

export type HypoallergenicFilter = 'any' | 'yes' | 'no';

export interface TraitMinFilter {
  good_with_children?: number;
  good_with_dogs?: number;
  good_with_strangers?: number;
}

export interface BreedFilters {
  query: string;
  groups: string[];
  sizes: SizeBand[];
  coats: CoatLength[];
  hypoallergenic: HypoallergenicFilter;
  traitMin: TraitMinFilter;
}

export const DEFAULT_FILTERS: BreedFilters = {
  query: '',
  groups: [],
  sizes: [],
  coats: [],
  hypoallergenic: 'any',
  traitMin: {},
};

export interface BreedSection {
  groupId: string | null;
  title: string;
  data: Breed[];
}

function matchesQuery(breed: Breed, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  if (breed.name.toLowerCase().includes(normalizedQuery)) return true;
  return breed.otherNames.some((alias) =>
    alias.toLowerCase().includes(normalizedQuery)
  );
}

function meetsTraitMin(value: number | null, min: number | undefined): boolean {
  if (min === undefined) return true;
  return value !== null && value >= min;
}

function matchesCoatFilter(
  breed: Breed,
  coatSet: ReadonlySet<CoatLength>
): boolean {
  if (coatSet.has(breed.coat.length)) return true;
  if (
    coatSet.has('wire') &&
    breed.coat.type?.trim().toLowerCase() === 'wire'
  ) {
    return true;
  }
  return false;
}

export function filterBreeds(breeds: Breed[], filters: BreedFilters): Breed[] {
  const normalizedQuery = filters.query.trim().toLowerCase();
  const groupSet = filters.groups.length > 0 ? new Set(filters.groups) : null;
  const sizeSet = filters.sizes.length > 0 ? new Set(filters.sizes) : null;
  const coatSet = filters.coats.length > 0 ? new Set(filters.coats) : null;

  return breeds.filter((breed) => {
    if (!matchesQuery(breed, normalizedQuery)) return false;
    if (groupSet && (!breed.groupId || !groupSet.has(breed.groupId))) return false;
    if (sizeSet && !sizeSet.has(breed.sizeBand)) return false;
    if (coatSet && !matchesCoatFilter(breed, coatSet)) return false;

    if (filters.hypoallergenic === 'yes' && !breed.hypoallergenic) return false;
    if (filters.hypoallergenic === 'no' && breed.hypoallergenic) return false;

    if (!meetsTraitMin(breed.traits.goodWithChildren, filters.traitMin.good_with_children)) {
      return false;
    }
    if (!meetsTraitMin(breed.traits.goodWithDogs, filters.traitMin.good_with_dogs)) {
      return false;
    }
    if (!meetsTraitMin(breed.traits.goodWithStrangers, filters.traitMin.good_with_strangers)) {
      return false;
    }

    return true;
  });
}

export function groupBreeds(
  breeds: Breed[],
  groupsById: Record<string, BreedGroup>
): BreedSection[] {
  const buckets = new Map<string, { groupId: string | null; title: string; data: Breed[] }>();

  for (const breed of breeds) {
    const group = breed.groupId ? groupsById[breed.groupId] : undefined;
    const key = group ? group.id : '__ungrouped__';
    const title = group ? group.name : 'Other';

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { groupId: group ? group.id : null, title, data: [] };
      buckets.set(key, bucket);
    }
    bucket.data.push(breed);
  }

  const sections = Array.from(buckets.values());
  sections.sort((a, b) => {
    if (a.groupId === null && b.groupId !== null) return 1;
    if (a.groupId !== null && b.groupId === null) return -1;
    return a.title.localeCompare(b.title);
  });

  for (const section of sections) {
    section.data.sort((a, b) => a.name.localeCompare(b.name));
  }

  return sections;
}
