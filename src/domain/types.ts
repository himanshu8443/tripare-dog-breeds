export type SizeBand = 'small' | 'medium' | 'large' | 'giant' | 'unknown';

export type CoatLength = 'short' | 'medium' | 'long' | 'wire' | 'unknown';

export interface NumericRange {
  min: number | null;
  max: number | null;
}

export interface BreedImageAttribution {
  author: string | null;
  license: string | null;
  licenseUrl: string | null;
  source: string | null;
  sourceUrl: string | null;
}

export interface BreedImage {
  id: string;
  url: string | null;
  thumb: string | null;
  medium: string | null;
  large: string | null;
  attribution: BreedImageAttribution | null;
}

export interface BreedTraits {
  energy: number | null;
  barking: number | null;
  drooling: number | null;
  grooming: number | null;
  shedding: number | null;
  temperament: string[];
  trainability: number | null;
  goodWithDogs: number | null;
  exerciseMinutes: number | null;
  apartmentFriendly: number | null;
  goodWithChildren: number | null;
  goodWithStrangers: number | null;
}

export interface BreedOrigin {
  era: string | null;
  region: string | null;
  country: string | null;
}

export interface BreedCoat {
  type: string | null;
  colors: string[];
  length: CoatLength;
  rawLength: string | null;
}

export interface BreedSource {
  url: string | null;
  title: string | null;
}

export interface Breed {
  id: string;
  name: string;
  description: string;
  life: NumericRange;
  maleWeight: NumericRange;
  femaleWeight: NumericRange;
  maleHeight: NumericRange;
  femaleHeight: NumericRange;
  hypoallergenic: boolean;
  origin: BreedOrigin;
  coat: BreedCoat;
  traits: BreedTraits;
  otherNames: string[];
  recognizedBy: string[];
  sources: BreedSource[];
  images: BreedImage[];
  groupId: string | null;
  sizeBand: SizeBand;
  thumbUrl: string | null;
  searchText: string;
}

export interface BreedGroup {
  id: string;
  name: string;
  breedIds: string[];
}
