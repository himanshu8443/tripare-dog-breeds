import { deriveSizeBand } from '../domain/sizeBand';
import type {
  Breed,
  BreedGroup,
  BreedImage,
  CoatLength,
  NumericRange,
} from '../domain/types';
import { RawBreedSchema, RawGroupSchema } from './schemas';

const VALID_COAT_LENGTHS: ReadonlySet<string> = new Set([
  'short',
  'medium',
  'long',
  'wire',
]);

export function normalizeCoatLength(raw: string | null | undefined): CoatLength {
  if (!raw) return 'unknown';
  const normalized = raw.trim().toLowerCase();
  if (VALID_COAT_LENGTHS.has(normalized)) {
    return normalized as CoatLength;
  }
  return 'unknown';
}

function normalizeRange(
  raw: { min: number | null; max: number | null } | null | undefined
): NumericRange {
  const min = raw?.min ?? null;
  const max = raw?.max ?? null;
  if (min !== null && max !== null && min > max) {
    return { min: max, max: min };
  }
  return { min, max };
}

function pickThumbUrl(images: BreedImage[]): string | null {
  for (const img of images) {
    const candidate = img.thumb ?? img.medium ?? img.url ?? img.large;
    if (candidate) return candidate;
  }
  return null;
}

export function normalizeBreed(raw: unknown): Breed | null {
  const parsed = RawBreedSchema.safeParse(raw);
  if (!parsed.success) {
    console.warn('[normalizeBreed] Dropping malformed breed record:', parsed.error.issues[0]?.message);
    return null;
  }

  const { id, attributes, relationships } = parsed.data;
  const life = normalizeRange(attributes.life);
  const maleWeight = normalizeRange(attributes.male_weight);
  const femaleWeight = normalizeRange(attributes.female_weight);
  const maleHeight = normalizeRange(attributes.male_height);
  const femaleHeight = normalizeRange(attributes.female_height);

  const images: BreedImage[] = attributes.images
    .filter((img) => Boolean(img.thumb || img.medium || img.large || img.url))
    .map((img, index) => ({
      id: img.id || `${id}-img-${index}`,
      url: img.url,
      thumb: img.thumb,
      medium: img.medium,
      large: img.large,
      attribution: img.attribution
        ? {
            author: img.attribution.author,
            license: img.attribution.license,
            licenseUrl: img.attribution.license_url,
            source: img.attribution.source,
            sourceUrl: img.attribution.source_url,
          }
        : null,
    }));

  const traitsRaw = attributes.traits;
  const coatRaw = attributes.coat;
  const originRaw = attributes.origin;

  const searchText = [attributes.name, ...attributes.other_names]
    .join(' ')
    .toLowerCase();

  return {
    id,
    name: attributes.name,
    description: attributes.description ?? '',
    life,
    maleWeight,
    femaleWeight,
    maleHeight,
    femaleHeight,
    hypoallergenic: attributes.hypoallergenic ?? false,
    origin: {
      era: originRaw?.era ?? null,
      region: originRaw?.region ?? null,
      country: originRaw?.country ?? null,
    },
    coat: {
      type: coatRaw?.type ?? null,
      colors: coatRaw?.colors ?? [],
      length: normalizeCoatLength(coatRaw?.length),
      rawLength: coatRaw?.length ?? null,
    },
    traits: {
      energy: traitsRaw?.energy ?? null,
      barking: traitsRaw?.barking ?? null,
      drooling: traitsRaw?.drooling ?? null,
      grooming: traitsRaw?.grooming ?? null,
      shedding: traitsRaw?.shedding ?? null,
      temperament: traitsRaw?.temperament ?? [],
      trainability: traitsRaw?.trainability ?? null,
      goodWithDogs: traitsRaw?.good_with_dogs ?? null,
      exerciseMinutes: traitsRaw?.exercise_minutes ?? null,
      apartmentFriendly: traitsRaw?.apartment_friendly ?? null,
      goodWithChildren: traitsRaw?.good_with_children ?? null,
      goodWithStrangers: traitsRaw?.good_with_strangers ?? null,
    },
    otherNames: attributes.other_names,
    recognizedBy: attributes.recognized_by,
    sources: attributes.sources,
    images,
    groupId: relationships?.group?.data?.id ?? null,
    sizeBand: deriveSizeBand({
      maleWeight,
      femaleWeight,
      maleHeight,
      femaleHeight,
    }),
    thumbUrl: pickThumbUrl(images),
    searchText,
  };
}

export function normalizeBreeds(rawItems: unknown[]): Breed[] {
  const result: Breed[] = [];
  for (const item of rawItems) {
    const breed = normalizeBreed(item);
    if (breed) result.push(breed);
  }
  return result;
}

export function normalizeGroup(raw: unknown): BreedGroup | null {
  const parsed = RawGroupSchema.safeParse(raw);
  if (!parsed.success) {
    console.warn('[normalizeGroup] Dropping malformed group record:', parsed.error.issues[0]?.message);
    return null;
  }

  const { id, attributes, relationships } = parsed.data;
  const breedIds = relationships?.breeds?.data.map((b) => b.id) ?? [];

  return {
    id,
    name: attributes.name,
    breedIds,
  };
}

export function normalizeGroups(rawItems: unknown[]): BreedGroup[] {
  const result: BreedGroup[] = [];
  for (const item of rawItems) {
    const group = normalizeGroup(item);
    if (group) result.push(group);
  }
  return result;
}
