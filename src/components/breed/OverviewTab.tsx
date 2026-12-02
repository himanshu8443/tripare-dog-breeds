import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Breed, NumericRange } from '../../domain/types';
import { useTheme } from '../../theme';

export interface OverviewTabProps {
  breed: Breed;
}

function formatRange(range: NumericRange, unit: string): string {
  const { min, max } = range;
  if (min !== null && max !== null) {
    return min === max ? `${min} ${unit}` : `${min}–${max} ${unit}`;
  }
  if (min !== null) return `${min}+ ${unit}`;
  if (max !== null) return `Up to ${max} ${unit}`;
  return '—';
}

function displayOrDash(value: string | null | undefined): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : '—';
}

function capitalizeWord(value: string | null | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) return '—';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function OverviewTab({ breed }: OverviewTabProps) {
  const theme = useTheme();
  const coatLengthValue =
    breed.coat.rawLength ??
    (breed.coat.length !== 'unknown' ? breed.coat.length : null);
  const sizeBandLabel =
    breed.sizeBand !== 'unknown' ? capitalizeWord(breed.sizeBand) : '—';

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
          Description
        </Text>
        <Text
          style={[styles.bodyText, { color: theme.colors.textSecondary }]}
        >
          {displayOrDash(breed.description)}
        </Text>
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
          Vital Stats
        </Text>
        <InfoRow
          label="Life Span"
          value={formatRange(breed.life, 'years')}
        />
        <InfoRow
          label="Male Weight"
          value={formatRange(breed.maleWeight, 'kg')}
        />
        <InfoRow
          label="Female Weight"
          value={formatRange(breed.femaleWeight, 'kg')}
        />
        <InfoRow
          label="Male Height"
          value={formatRange(breed.maleHeight, 'cm')}
        />
        <InfoRow
          label="Female Height"
          value={formatRange(breed.femaleHeight, 'cm')}
        />
        <InfoRow label="Size Band" value={sizeBandLabel} />
        <InfoRow
          label="Hypoallergenic"
          value={breed.hypoallergenic ? 'Yes' : 'No'}
        />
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
          Coat
        </Text>
        <InfoRow label="Length" value={capitalizeWord(coatLengthValue)} />
        <InfoRow label="Type" value={capitalizeWord(breed.coat.type)} />
        <InfoRow
          label="Colors"
          value={
            breed.coat.colors.length > 0 ? breed.coat.colors.join(', ') : '—'
          }
        />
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
          Origin
        </Text>
        <InfoRow label="Country" value={displayOrDash(breed.origin.country)} />
        <InfoRow label="Region" value={displayOrDash(breed.origin.region)} />
        <InfoRow label="Era" value={displayOrDash(breed.origin.era)} />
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
          Other Names
        </Text>
        <Text
          style={[styles.bodyText, { color: theme.colors.textSecondary }]}
        >
          {breed.otherNames.length > 0 ? breed.otherNames.join(', ') : '—'}
        </Text>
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
          Recognized Kennel Clubs
        </Text>
        {breed.recognizedBy.length > 0 ? (
          <View style={styles.chipWrap}>
            {breed.recognizedBy.map((club, index) => (
              <View
                key={`${club}-${index}`}
                style={[
                  styles.chip,
                  {
                    backgroundColor: theme.colors.chipBg,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: theme.colors.text }]}>
                  {club}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text
            style={[styles.bodyText, { color: theme.colors.textSecondary }]}
          >
            —
          </Text>
        )}
      </View>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoLabel, { color: theme.colors.textMuted }]}>
        {label}
      </Text>
      <Text style={[styles.infoValue, { color: theme.colors.text }]}>
        {value}
      </Text>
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
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 21,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  infoLabel: {
    fontSize: 14,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 1,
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
    fontSize: 12,
    fontWeight: '600',
  },
});
