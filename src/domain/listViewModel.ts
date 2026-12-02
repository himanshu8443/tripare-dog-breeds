import { filterBreeds, groupBreeds, type BreedFilters } from './filters';
import type { Breed, BreedGroup, SizeBand } from './types';

export interface BreedListItem {
  id: string;
  name: string;
  groupName: string;
  sizeLabel: string;
  thumbUrl: string | null;
  temperamentText: string;
}

export type SectionedListRow =
  | {
      type: 'header';
      key: string;
      title: string;
      count: number;
    }
  | {
      type: 'item';
      key: string;
      item: BreedListItem;
    };

const SIZE_LABELS: Record<SizeBand, string> = {
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
  giant: 'Giant',
  unknown: 'Unknown size',
};

export function toBreedListItem(
  breed: Breed,
  groupName: string
): BreedListItem {
  const tags = breed.traits.temperament.slice(0, 3);
  return {
    id: breed.id,
    name: breed.name,
    groupName,
    sizeLabel: SIZE_LABELS[breed.sizeBand],
    thumbUrl: breed.thumbUrl,
    temperamentText: tags.join(' • '),
  };
}

export function buildSectionedBreedRows(
  breeds: Breed[],
  groupsById: Record<string, BreedGroup>,
  filters: BreedFilters
): { rows: SectionedListRow[]; totalCount: number } {
  const filtered = filterBreeds(breeds, filters);
  const sections = groupBreeds(filtered, groupsById);
  const rows: SectionedListRow[] = [];

  for (const section of sections) {
    rows.push({
      type: 'header',
      key: `header:${section.groupId ?? 'ungrouped'}`,
      title: section.title,
      count: section.data.length,
    });

    for (const breed of section.data) {
      rows.push({
        type: 'item',
        key: `breed:${breed.id}`,
        item: toBreedListItem(breed, section.title),
      });
    }
  }

  return { rows, totalCount: filtered.length };
}

export function countActiveFilters(filters: BreedFilters): number {
  let count =
    filters.groups.length + filters.sizes.length + filters.coats.length;

  if (filters.hypoallergenic !== 'any') {
    count += 1;
  }

  if (filters.traitMin.good_with_children !== undefined) count += 1;
  if (filters.traitMin.good_with_dogs !== undefined) count += 1;
  if (filters.traitMin.good_with_strangers !== undefined) count += 1;

  return count;
}
