import { Image } from 'expo-image';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BreedListItem } from '../domain/listViewModel';
import { useTheme } from '../theme';

export interface BreedRowProps {
  item: BreedListItem;
  onPress: (id: string) => void;
}

const THUMB_SIZE = 56;
const PLACEHOLDER_BLURHASH = 'L6PZfSi_.AyE_3t7t7R**0o#DgR4';
const PLACEHOLDER_SOURCE = { blurhash: PLACEHOLDER_BLURHASH };
const IMAGE_TRANSITION = { duration: 150, skipOnCacheHit: 'all' } as const;

export const BreedRow = React.memo(function BreedRow({
  item,
  onPress,
}: BreedRowProps) {
  const theme = useTheme();

  const a11yLabel = [
    item.name,
    item.groupName,
    item.sizeLabel,
    item.temperamentText,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      testID={`breed-row-${item.name}`}
      onPress={() => onPress(item.id)}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed
            ? theme.colors.surfaceMuted
            : theme.colors.surface,
          borderBottomColor: theme.colors.border,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
    >
      <View
        style={[
          styles.thumbContainer,
          { backgroundColor: theme.colors.surfaceMuted },
        ]}
      >
        {item.thumbUrl ? (
          <Image
            source={{ uri: item.thumbUrl }}
            style={styles.thumb}
            contentFit="cover"
            placeholderContentFit="cover"
            cachePolicy="disk"
            recyclingKey={item.id}
            placeholder={PLACEHOLDER_SOURCE}
            transition={IMAGE_TRANSITION}
          />
        ) : (
          <Text
            style={[styles.thumbFallback, { color: theme.colors.textMuted }]}
          >
            {item.name.slice(0, 2).toUpperCase()}
          </Text>
        )}
      </View>

      <View style={styles.content}>
        <Text
          style={[styles.name, { color: theme.colors.text }]}
          numberOfLines={1}
        >
          {item.name}
        </Text>
        <Text
          style={[styles.meta, { color: theme.colors.textSecondary }]}
          numberOfLines={1}
        >
          {item.groupName} • {item.sizeLabel}
        </Text>
        {item.temperamentText ? (
          <Text
            style={[styles.tags, { color: theme.colors.textMuted }]}
            numberOfLines={1}
          >
            {item.temperamentText}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  thumbContainer: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
  },
  thumbFallback: {
    fontSize: 16,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
  },
  meta: {
    fontSize: 13,
    fontWeight: '500',
  },
  tags: {
    fontSize: 12,
  },
});
