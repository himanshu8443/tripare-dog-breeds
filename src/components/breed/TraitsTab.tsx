import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { BreedTraits } from '../../domain/types';
import { useTheme } from '../../theme';

export interface TraitsTabProps {
  traits: BreedTraits;
}

interface ScaleTraitConfig {
  key: Exclude<keyof BreedTraits, 'temperament' | 'exerciseMinutes'>;
  label: string;
}

const SCALE_TRAITS: ScaleTraitConfig[] = [
  { key: 'energy', label: 'Energy' },
  { key: 'barking', label: 'Barking' },
  { key: 'drooling', label: 'Drooling' },
  { key: 'grooming', label: 'Grooming' },
  { key: 'shedding', label: 'Shedding' },
  { key: 'trainability', label: 'Trainability' },
  { key: 'goodWithDogs', label: 'Good with Dogs' },
  { key: 'apartmentFriendly', label: 'Apartment Friendly' },
  { key: 'goodWithChildren', label: 'Good with Children' },
  { key: 'goodWithStrangers', label: 'Good with Strangers' },
];

const SEGMENTS = [1, 2, 3, 4, 5] as const;
const MAX_EXERCISE_MINUTES = 120;

export function TraitsTab({ traits }: TraitsTabProps) {
  const theme = useTheme();

  const exerciseValue = traits.exerciseMinutes;
  const exerciseRatio =
    exerciseValue !== null
      ? Math.min(1, Math.max(0, exerciseValue / MAX_EXERCISE_MINUTES))
      : 0;
  const exerciseA11y =
    exerciseValue !== null
      ? `Exercise ${exerciseValue} minutes per day`
      : 'Exercise not available';

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Breed Traits
        </Text>

        {SCALE_TRAITS.map((item) => {
          const rawValue = traits[item.key];
          const clamped =
            rawValue !== null ? Math.min(5, Math.max(0, Math.round(rawValue))) : null;
          const a11yLabel =
            clamped !== null
              ? `${item.label} ${clamped} out of 5`
              : `${item.label} not available`;

          return (
            <View
              key={item.key}
              style={styles.traitRow}
              accessible
              accessibilityLabel={a11yLabel}
            >
              <View style={styles.traitHeader}>
                <Text style={[styles.traitLabel, { color: theme.colors.text }]}>
                  {item.label}
                </Text>
                <Text
                  style={[
                    styles.traitScore,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {clamped !== null ? `${clamped}/5` : '—'}
                </Text>
              </View>
              <View style={styles.segmentTrack}>
                {SEGMENTS.map((segment) => {
                  const filled = clamped !== null && segment <= clamped;
                  return (
                    <View
                      key={segment}
                      style={[
                        styles.segment,
                        {
                          backgroundColor: filled
                            ? theme.colors.barFilled
                            : theme.colors.barEmpty,
                        },
                      ]}
                    />
                  );
                })}
              </View>
            </View>
          );
        })}

        <View
          style={styles.traitRow}
          accessible
          accessibilityLabel={exerciseA11y}
        >
          <View style={styles.traitHeader}>
            <Text style={[styles.traitLabel, { color: theme.colors.text }]}>
              Exercise
            </Text>
            <Text
              style={[
                styles.traitScore,
                { color: theme.colors.textSecondary },
              ]}
            >
              {exerciseValue !== null ? `${exerciseValue} min/day` : '—'}
            </Text>
          </View>
          <View
            style={[
              styles.progressTrack,
              { backgroundColor: theme.colors.barEmpty },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.round(exerciseRatio * 100)}%`,
                  backgroundColor: theme.colors.barFilled,
                },
              ]}
            />
          </View>
        </View>
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Temperament
        </Text>
        {traits.temperament.length > 0 ? (
          <View style={styles.chipWrap}>
            {traits.temperament.map((tag, index) => (
              <View
                key={`${tag}-${index}`}
                style={[
                  styles.chip,
                  {
                    backgroundColor: theme.colors.chipBg,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: theme.colors.text }]}>
                  {tag}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            —
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  traitRow: {
    gap: 6,
  },
  traitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  traitLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  traitScore: {
    fontSize: 13,
    fontWeight: '600',
  },
  segmentTrack: {
    flexDirection: 'row',
    gap: 6,
  },
  segment: {
    flex: 1,
    height: 8,
    borderRadius: 4,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
  },
  emptyText: {
    fontSize: 14,
  },
});
