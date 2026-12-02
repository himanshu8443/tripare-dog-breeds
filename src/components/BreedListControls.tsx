import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../theme';

export interface BreedListControlsProps {
  searchInput: string;
  onChangeSearch: (text: string) => void;
  onClearSearch: () => void;
  onOpenFilters: () => void;
  activeFilterCount: number;
  totalCount: number;
  onClearAll: () => void;
}

export function BreedListControls({
  searchInput,
  onChangeSearch,
  onClearSearch,
  onOpenFilters,
  activeFilterCount,
  totalCount,
  onClearAll,
}: BreedListControlsProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.controls,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.searchRow}>
        <View
          style={[
            styles.searchInputWrap,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <TextInput
            testID="search-input"
            value={searchInput}
            onChangeText={onChangeSearch}
            placeholder="Search breeds or other names…"
            placeholderTextColor={theme.colors.textMuted}
            style={[styles.searchInput, { color: theme.colors.text }]}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Search breeds"
          />
          {searchInput.length > 0 ? (
            <Pressable
              onPress={onClearSearch}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={styles.clearSearchBtn}
            >
              <Text
                style={[styles.clearSearchText, { color: theme.colors.textMuted }]}
              >
                ✕
              </Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable
          onPress={onOpenFilters}
          style={[
            styles.filterButton,
            {
              backgroundColor:
                activeFilterCount > 0
                  ? theme.colors.primary
                  : theme.colors.chipBg,
              borderColor:
                activeFilterCount > 0
                  ? theme.colors.primary
                  : theme.colors.border,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Open filters, ${activeFilterCount} active`}
        >
          <Text
            style={[
              styles.filterButtonText,
              {
                color:
                  activeFilterCount > 0
                    ? theme.colors.primaryText
                    : theme.colors.text,
              },
            ]}
          >
            Filters
          </Text>
          {activeFilterCount > 0 ? (
            <View
              style={[styles.badge, { backgroundColor: theme.colors.surface }]}
            >
              <Text style={[styles.badgeText, { color: theme.colors.primary }]}>
                {activeFilterCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <View style={styles.summaryRow}>
        <Text
          style={[styles.resultCount, { color: theme.colors.textSecondary }]}
          accessibilityLiveRegion="polite"
        >
          {totalCount} {totalCount === 1 ? 'breed' : 'breeds'}
        </Text>

        {activeFilterCount > 0 || searchInput.length > 0 ? (
          <Pressable
            onPress={onClearAll}
            accessibilityRole="button"
            accessibilityLabel="Clear all filters and search"
          >
            <Text style={[styles.clearAllText, { color: theme.colors.primary }]}>
              Clear all
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 6,
  },
  clearSearchBtn: {
    paddingLeft: 8,
    paddingVertical: 4,
  },
  clearSearchText: {
    fontSize: 14,
    fontWeight: '600',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultCount: {
    fontSize: 12,
    fontWeight: '500',
  },
  clearAllText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
