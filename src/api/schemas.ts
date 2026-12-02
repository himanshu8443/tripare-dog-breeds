import { z } from 'zod';

const nullableNumber = z.preprocess((val) => {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const num = Number(val);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}, z.number().nullable());

const nullableString = z.preprocess((val) => {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}, z.string().nullable());

const stringArray = z.preprocess((val) => {
  if (!Array.isArray(val)) return [];
  const cleaned = val
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  return Array.from(new Set(cleaned));
}, z.array(z.string()));

export const RawRangeSchema = z
  .object({
    min: nullableNumber.optional().default(null),
    max: nullableNumber.optional().default(null),
  })
  .nullable()
  .optional()
  .catch(null);

export const RawAttributionSchema = z
  .object({
    author: nullableString.optional().default(null),
    license: nullableString.optional().default(null),
    license_url: nullableString.optional().default(null),
    source: nullableString.optional().default(null),
    source_url: nullableString.optional().default(null),
  })
  .nullable()
  .optional()
  .catch(null);

export const RawImageSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String).optional().default(''),
  url: nullableString.optional().default(null),
  thumb: nullableString.optional().default(null),
  medium: nullableString.optional().default(null),
  large: nullableString.optional().default(null),
  attribution: RawAttributionSchema,
});

export const RawOriginSchema = z
  .object({
    era: nullableString.optional().default(null),
    region: nullableString.optional().default(null),
    country: nullableString.optional().default(null),
  })
  .nullable()
  .optional()
  .catch(null);

export const RawCoatSchema = z
  .object({
    type: nullableString.optional().default(null),
    colors: stringArray.optional().default([]),
    length: nullableString.optional().default(null),
  })
  .nullable()
  .optional()
  .catch(null);

export const RawTraitsSchema = z
  .object({
    energy: nullableNumber.optional().default(null),
    barking: nullableNumber.optional().default(null),
    drooling: nullableNumber.optional().default(null),
    grooming: nullableNumber.optional().default(null),
    shedding: nullableNumber.optional().default(null),
    temperament: stringArray.optional().default([]),
    trainability: nullableNumber.optional().default(null),
    good_with_dogs: nullableNumber.optional().default(null),
    exercise_minutes: nullableNumber.optional().default(null),
    apartment_friendly: nullableNumber.optional().default(null),
    good_with_children: nullableNumber.optional().default(null),
    good_with_strangers: nullableNumber.optional().default(null),
  })
  .nullable()
  .optional()
  .catch(null);

export const RawSourceSchema = z.object({
  url: nullableString.optional().default(null),
  title: nullableString.optional().default(null),
});

export const RawBreedSchema = z.object({
  id: z.string().min(1),
  type: z.string().optional(),
  attributes: z.object({
    name: z.string().trim().min(1),
    description: nullableString.optional().default(null),
    life: RawRangeSchema,
    male_weight: RawRangeSchema,
    female_weight: RawRangeSchema,
    male_height: RawRangeSchema,
    female_height: RawRangeSchema,
    hypoallergenic: z.boolean().nullable().optional().catch(false).default(false),
    origin: RawOriginSchema,
    coat: RawCoatSchema,
    traits: RawTraitsSchema,
    other_names: stringArray.optional().default([]),
    recognized_by: stringArray.optional().default([]),
    sources: z
      .preprocess((val) => (Array.isArray(val) ? val : []), z.array(z.unknown()))
      .optional()
      .default([])
      .transform((items) =>
        items
          .map((item) => RawSourceSchema.safeParse(item))
          .filter((res) => res.success)
          .map((res) => res.data)
      ),
    images: z
      .preprocess((val) => (Array.isArray(val) ? val : []), z.array(z.unknown()))
      .optional()
      .default([])
      .transform((items) =>
        items
          .map((item) => RawImageSchema.safeParse(item))
          .filter((res) => res.success)
          .map((res) => res.data)
      ),
  }),
  relationships: z
    .object({
      group: z
        .object({
          data: z
            .object({
              id: z.string().min(1),
              type: z.string().optional(),
            })
            .nullable()
            .optional(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional()
    .catch(null),
});

export const RawGroupSchema = z.object({
  id: z.string().min(1),
  type: z.string().optional(),
  attributes: z.object({
    name: z.string().trim().min(1),
  }),
  relationships: z
    .object({
      breeds: z
        .object({
          data: z
            .array(
              z.object({
                id: z.string().min(1),
              })
            )
            .optional()
            .default([]),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional()
    .catch(null),
});

export const PaginationMetaSchema = z.object({
  current: z.number().int().positive().optional().default(1),
  next: z.number().int().positive().nullable().optional(),
  prev: z.number().int().positive().nullable().optional(),
  last: z.number().int().positive().nullable().optional(),
  records: z.number().int().nonnegative().nullable().optional(),
});

export const BreedListResponseSchema = z.object({
  data: z.array(z.unknown()).default([]),
  meta: z
    .object({
      pagination: PaginationMetaSchema.optional(),
    })
    .optional(),
});

export const SingleBreedResponseSchema = z.object({
  data: z.unknown(),
});

export const GroupListResponseSchema = z.object({
  data: z.array(z.unknown()).default([]),
});
