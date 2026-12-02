import { DEFAULT_FILTERS } from '../domain/filters';
import { useBreedStore } from '../store/breedStore';

describe('breedStore filter resets', () => {
  beforeEach(() => {
    useBreedStore.setState({
      filters: DEFAULT_FILTERS,
    });
  });

  it('clearFilterCriteria preserves search query while clearing active filters', () => {
    const store = useBreedStore.getState();
    store.setQuery('affen');
    store.toggleGroup('g-toy');
    store.toggleSize('small');
    store.toggleCoat('wire');
    store.setHypoallergenic('yes');
    store.setTraitMin({ good_with_children: 4 });

    useBreedStore.getState().clearFilterCriteria();

    expect(useBreedStore.getState().filters).toEqual({
      ...DEFAULT_FILTERS,
      query: 'affen',
    });
  });

  it('resetFilters clears both query and filter criteria', () => {
    const store = useBreedStore.getState();
    store.setQuery('poodle');
    store.toggleSize('medium');

    useBreedStore.getState().resetFilters();

    expect(useBreedStore.getState().filters).toEqual(DEFAULT_FILTERS);
  });
});
