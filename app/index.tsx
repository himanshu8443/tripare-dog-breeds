import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BreedListControls } from '../src/components/BreedListControls';
import { BreedListEmptyState } from '../src/components/BreedListEmptyState';
import { BreedRow } from '../src/components/BreedRow';
import { BreedSectionHeader } from '../src/components/BreedSectionHeader';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { FilterModal } from '../src/components/FilterModal';
import { SyncStatusBar } from '../src/components/SyncStatusBar';
import {
  buildSectionedBreedRows,
  countActiveFilters,
  type SectionedListRow,
} from '../src/domain/listViewModel';
import { useDebouncedValue } from '../src/hooks/useDebouncedValue';
import { useBreedStore } from '../src/store/breedStore';
import { useBreedsSync } from '../src/sync/syncEngine';
import { useTheme } from '../src/theme';

function BreedListContent() {
  const theme = useTheme();
  const { isHydrated, isSyncing, lastSyncedAt, lastError, syncNow } =
    useBreedsSync();

  const breedsById = useBreedStore((s) => s.breedsById);
  const breedIds = useBreedStore((s) => s.breedIds);
  const groupsById = useBreedStore((s) => s.groupsById);
  const groupIds = useBreedStore((s) => s.groupIds);
  const filters = useBreedStore((s) => s.filters);

  const setQuery = useBreedStore((s) => s.setQuery);
  const toggleGroup = useBreedStore((s) => s.toggleGroup);
  const toggleSize = useBreedStore((s) => s.toggleSize);
  const toggleCoat = useBreedStore((s) => s.toggleCoat);
  const setHypoallergenic = useBreedStore((s) => s.setHypoallergenic);
  const setTraitMin = useBreedStore((s) => s.setTraitMin);
  const clearFilterCriteria = useBreedStore((s) => s.clearFilterCriteria);
  const resetFilters = useBreedStore((s) => s.resetFilters);

  const [searchInput, setSearchInput] = useState(filters.query);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  const debouncedSearch = useDebouncedValue(searchInput, 300);

  useEffect(() => {
    setQuery(debouncedSearch);
  }, [debouncedSearch, setQuery]);

  const allBreeds = useMemo(
    () => breedIds.map((id) => breedsById[id]).filter((b) => b !== undefined),
    [breedIds, breedsById]
  );

  const allGroups = useMemo(
    () => groupIds.map((id) => groupsById[id]).filter((g) => g !== undefined),
    [groupIds, groupsById]
  );

  const { rows, totalCount } = useMemo(
    () => buildSectionedBreedRows(allBreeds, groupsById, filters),
    [allBreeds, groupsById, filters]
  );

  const activeFilterCount = useMemo(
    () => countActiveFilters(filters),
    [filters]
  );

  const handleOpenBreed = useCallback((id: string) => {
    router.push({ pathname: '/breed/[id]', params: { id } });
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchInput('');
    setQuery('');
  }, [setQuery]);

  const handleClearAll = useCallback(() => {
    setSearchInput('');
    setQuery('');
    resetFilters();
  }, [resetFilters, setQuery]);

  const handleRetrySync = useCallback(() => {
    void syncNow();
  }, [syncNow]);

  const handleManualRefresh = useCallback(async () => {
    setIsManualRefreshing(true);
    try {
      await syncNow();
    } finally {
      setIsManualRefreshing(false);
    }
  }, [syncNow]);

  const renderItem = useCallback(
    ({ item: row }: { item: SectionedListRow }) => {
      if (row.type === 'header') {
        return <BreedSectionHeader title={row.title} count={row.count} />;
      }
      return <BreedRow item={row.item} onPress={handleOpenBreed} />;
    },
    [handleOpenBreed]
  );

  const keyExtractor = useCallback((row: SectionedListRow) => row.key, []);
  const getItemType = useCallback((row: SectionedListRow) => row.type, []);

  return (
    <View
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <SyncStatusBar
        isSyncing={isSyncing}
        lastSyncedAt={lastSyncedAt}
        lastError={lastError}
        onRetry={handleRetrySync}
      />

      <BreedListControls
        searchInput={searchInput}
        onChangeSearch={setSearchInput}
        onClearSearch={handleClearSearch}
        onOpenFilters={() => setFilterModalOpen(true)}
        activeFilterCount={activeFilterCount}
        totalCount={totalCount}
        onClearAll={handleClearAll}
      />

      {!isHydrated && allBreeds.length === 0 ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text
            style={[styles.loadingText, { color: theme.colors.textSecondary }]}
          >
            Loading cached breeds…
          </Text>
        </View>
      ) : (
        <FlashList
          data={rows}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          getItemType={getItemType}
          extraData={theme.isDark}
          refreshControl={
            <RefreshControl
              refreshing={isManualRefreshing}
              onRefresh={handleManualRefresh}
              tintColor={theme.colors.primary}
            />
          }
          ListEmptyComponent={
            <BreedListEmptyState
              hasCatalog={allBreeds.length > 0}
              onClearAll={handleClearAll}
              onRefresh={handleRetrySync}
            />
          }
        />
      )}

      <ErrorBoundary
        title="Filters unavailable"
        onRetry={() => setFilterModalOpen(false)}
      >
        <FilterModal
          visible={filterModalOpen}
          filters={filters}
          groups={allGroups}
          activeCount={activeFilterCount}
          onClose={() => setFilterModalOpen(false)}
          onToggleGroup={toggleGroup}
          onToggleSize={toggleSize}
          onToggleCoat={toggleCoat}
          onSetHypoallergenic={setHypoallergenic}
          onSetTraitMin={setTraitMin}
          onReset={clearFilterCriteria}
        />
      </ErrorBoundary>
    </View>
  );
}

export default function IndexScreen() {
  return (
    <ErrorBoundary title="Unable to load breed list" fullScreen>
      <BreedListContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerState: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    textAlign: 'center',
  },
});
