import { normalizeBreed, normalizeBreeds, normalizeCoatLength } from '../api/normalize';

describe('normalizeCoatLength', () => {
  it('maps valid coat lengths case-insensitively and falls back to unknown', () => {
    expect(normalizeCoatLength('Short')).toBe('short');
    expect(normalizeCoatLength('  WIRE ')).toBe('wire');
    expect(normalizeCoatLength('double-layered')).toBe('unknown');
    expect(normalizeCoatLength(null)).toBe('unknown');
  });
});

describe('normalizeBreed with messy data', () => {
  it('repairs nullable fields, missing images, null group, and unusual coat length', () => {
    const raw = {
      id: 'breed-1',
      type: 'breed',
      attributes: {
        name: 'Poodle',
        description: null,
        life: { min: 12, max: 15 },
        male_weight: { min: 20, max: 32 },
        female_weight: null,
        male_height: null,
        female_height: null,
        hypoallergenic: null,
        origin: null,
        coat: {
          type: 'Curly',
          colors: ['Black', '', 'White'],
          length: 'curly-dense',
        },
        traits: null,
        other_names: ['Caniche', '  '],
        recognized_by: null,
        sources: [{ url: 'https://example.com', title: null }],
        images: [],
      },
      relationships: {
        group: { data: null },
      },
    };

    const breed = normalizeBreed(raw);
    expect(breed).not.toBeNull();
    expect(breed?.id).toBe('breed-1');
    expect(breed?.name).toBe('Poodle');
    expect(breed?.description).toBe('');
    expect(breed?.hypoallergenic).toBe(false);
    expect(breed?.groupId).toBeNull();
    expect(breed?.coat.length).toBe('unknown');
    expect(breed?.coat.rawLength).toBe('curly-dense');
    expect(breed?.coat.colors).toEqual(['Black', 'White']);
    expect(breed?.otherNames).toEqual(['Caniche']);
    expect(breed?.sizeBand).toBe('large');
    expect(breed?.thumbUrl).toBeNull();
    expect(breed?.traits.temperament).toEqual([]);
  });

  it('drops malformed records without crashing the batch', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const batch = normalizeBreeds([
      { id: '', attributes: { name: 'Broken' } },
      { bad: 'object' },
      {
        id: 'valid-1',
        attributes: {
          name: 'Beagle',
          images: [
            {
              id: 10,
              thumb: 'https://img.test/thumb.jpg',
              medium: 'https://img.test/med.jpg',
              large: 'https://img.test/large.jpg',
              attribution: {
                author: 'Jane',
                license: 'CC-BY',
                license_url: null,
                source: 'Wiki',
                source_url: null,
              },
            },
          ],
        },
      },
    ]);

    expect(batch).toHaveLength(1);
    expect(batch[0]?.id).toBe('valid-1');
    expect(batch[0]?.thumbUrl).toBe('https://img.test/thumb.jpg');
    expect(batch[0]?.images[0]?.attribution?.author).toBe('Jane');

    warnSpy.mockRestore();
  });

  it('handles null images/sources, swaps inverted ranges, and deduplicates string arrays', () => {
    const breed = normalizeBreed({
      id: 'messy-1',
      attributes: {
        name: 'Terrier Mix',
        life: { min: 15, max: 11 },
        male_weight: { min: 20, max: 12 },
        traits: {
          temperament: ['Alert', 'Bold', 'Alert', '  Bold  '],
        },
        recognized_by: ['AKC', 'FCI', 'AKC'],
        sources: null,
        images: null,
      },
    });

    expect(breed).not.toBeNull();
    expect(breed?.life).toEqual({ min: 11, max: 15 });
    expect(breed?.maleWeight).toEqual({ min: 12, max: 20 });
    expect(breed?.traits.temperament).toEqual(['Alert', 'Bold']);
    expect(breed?.recognizedBy).toEqual(['AKC', 'FCI']);
    expect(breed?.sources).toEqual([]);
    expect(breed?.images).toEqual([]);
  });
});
