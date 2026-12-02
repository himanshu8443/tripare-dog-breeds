import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

export interface BreedListEmptyStateProps {
  hasCatalog: boolean;
  onClearAll: () => void;
  onRefresh: () => void;
}

export function BreedListEmptyState({
  hasCatalog,
  onClearAll,
  onRefresh,
}: BreedListEmptyStateProps) {
  const theme = useTheme();

  return (
    <View style={styles.centerState}>
      <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
        {hasCatalog ? 'No matching breeds' : 'No breeds cached yet'}
      </Text>
      <Text
        style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}
      >
        {hasCatalog
          ? 'Try adjusting your search or filter selections.'
          : 'Pull down or tap Sync now to load dog breeds.'}
      </Text>
      <Pressable
        onPress={hasCatalog ? onClearAll : onRefresh}
        style={[styles.emptyButton, { backgroundColor: theme.colors.primary }]}
        accessibilityRole="button"
        accessibilityLabel={hasCatalog ? 'Clear all filters' : 'Sync breeds now'}
      >
        <Text
          style={[styles.emptyButtonText, { color: theme.colors.primaryText }]}
        >
          {hasCatalog ? 'Clear filters' : 'Sync now'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  centerState: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  emptyButton: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
