import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type {
  BreedFilters,
  HypoallergenicFilter,
  TraitMinFilter,
} from '../domain/filters';
import type { BreedGroup, CoatLength, SizeBand } from '../domain/types';
import { useTheme } from '../theme';
import { FilterChip } from './FilterChip';

export interface FilterModalProps {
  visible: boolean;
  filters: BreedFilters;
  groups: BreedGroup[];
  activeCount: number;
  onClose: () => void;
  onToggleGroup: (groupId: string) => void;
  onToggleSize: (size: SizeBand) => void;
  onToggleCoat: (coat: CoatLength) => void;
  onSetHypoallergenic: (value: HypoallergenicFilter) => void;
  onSetTraitMin: (traitMin: TraitMinFilter) => void;
  onReset: () => void;
}

const SIZE_OPTIONS: { value: SizeBand; label: string }[] = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
  { value: 'giant', label: 'Giant' },
];

const COAT_OPTIONS: { value: CoatLength; label: string }[] = [
  { value: 'short', label: 'Short' },
  { value: 'medium', label: 'Medium' },
  { value: 'long', label: 'Long' },
  { value: 'wire', label: 'Wire' },
];

const HYPO_OPTIONS: { value: HypoallergenicFilter; label: string }[] = [
  { value: 'any', label: 'Any' },
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

const TRAIT_OPTIONS: { key: keyof TraitMinFilter; label: string }[] = [
  { key: 'good_with_children', label: 'Good with children' },
  { key: 'good_with_dogs', label: 'Good with dogs' },
  { key: 'good_with_strangers', label: 'Good with strangers' },
];

const SCORE_OPTIONS = [1, 2, 3, 4, 5] as const;

export function FilterModal({
  visible,
  filters,
  groups,
  activeCount,
  onClose,
  onToggleGroup,
  onToggleSize,
  onToggleCoat,
  onSetHypoallergenic,
  onSetTraitMin,
  onReset,
}: FilterModalProps) {
  const theme = useTheme();

  const handleTraitScore = (key: keyof TraitMinFilter, score: number) => {
    const current = filters.traitMin[key];
    onSetTraitMin({
      ...filters.traitMin,
      [key]: current === score ? undefined : score,
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.container, { backgroundColor: theme.colors.background }]}
      >
        <View
          style={[
            styles.header,
            {
              backgroundColor: theme.colors.surface,
              borderBottomColor: theme.colors.border,
            },
          ]}
        >
          <Pressable
            onPress={onReset}
            accessibilityRole="button"
            accessibilityLabel="Clear all filters"
          >
            <Text style={[styles.headerAction, { color: theme.colors.primary }]}>
              Clear all
            </Text>
          </Pressable>

          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Filters{activeCount > 0 ? ` (${activeCount})` : ''}
          </Text>

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Done filtering"
          >
            <Text style={[styles.headerDone, { color: theme.colors.primary }]}>
              Done
            </Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Breed Group
            </Text>
            {groups.length > 0 ? (
              <View style={styles.chipRow}>
                {groups.map((group) => (
                  <FilterChip
                    key={group.id}
                    label={group.name}
                    selected={filters.groups.includes(group.id)}
                    onPress={() => onToggleGroup(group.id)}
                  />
                ))}
              </View>
            ) : (
              <Text
                style={[styles.traitLabel, { color: theme.colors.textMuted }]}
              >
                No breed groups loaded yet
              </Text>
            )}
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Size Band
            </Text>
            <View style={styles.chipRow}>
              {SIZE_OPTIONS.map((opt) => (
                <FilterChip
                  key={opt.value}
                  label={opt.label}
                  selected={filters.sizes.includes(opt.value)}
                  onPress={() => onToggleSize(opt.value)}
                />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Coat Length
            </Text>
            <View style={styles.chipRow}>
              {COAT_OPTIONS.map((opt) => (
                <FilterChip
                  key={opt.value}
                  label={opt.label}
                  selected={filters.coats.includes(opt.value)}
                  onPress={() => onToggleCoat(opt.value)}
                />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Hypoallergenic
            </Text>
            <View style={styles.chipRow}>
              {HYPO_OPTIONS.map((opt) => (
                <FilterChip
                  key={opt.value}
                  label={opt.label}
                  selected={filters.hypoallergenic === opt.value}
                  onPress={() => onSetHypoallergenic(opt.value)}
                />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Minimum Trait Score
            </Text>
            {TRAIT_OPTIONS.map((trait) => {
              const selectedScore = filters.traitMin[trait.key];
              return (
                <View key={trait.key} style={styles.traitGroup}>
                  <Text
                    style={[
                      styles.traitLabel,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    {trait.label}
                  </Text>
                  <View style={styles.chipRow}>
                    {SCORE_OPTIONS.map((score) => (
                      <FilterChip
                        key={score}
                        label={`${score}+`}
                        selected={selectedScore === score}
                        onPress={() => handleTraitScore(trait.key, score)}
                        accessibilityLabel={`${trait.label} minimum ${score} out of 5`}
                      />
                    ))}
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  headerAction: {
    fontSize: 15,
    fontWeight: '500',
  },
  headerDone: {
    fontSize: 15,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
    gap: 20,
    paddingBottom: 40,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  traitGroup: {
    gap: 6,
    marginTop: 4,
  },
  traitLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
});
