import { Image } from 'expo-image';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Linking,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { BreedImage } from '../../domain/types';
import {
  getImageUrlForContext,
  markImageAccessed,
} from '../../images/imageCache';
import { useTheme } from '../../theme';
import { FullScreenImageModal } from './FullScreenImageModal';

export interface GalleryTabProps {
  images: BreedImage[];
  breedName: string;
}

const GALLERY_IMAGE_TRANSITION = {
  duration: 150,
  skipOnCacheHit: 'all',
} as const;

export function formatSourceLabel(source: string | null | undefined): string {
  const trimmed = source?.trim();
  if (!trimmed) return '—';
  return trimmed
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function isSafeHttpUrl(url: string | null | undefined): url is string {
  return Boolean(url && /^https?:\/\//i.test(url.trim()));
}

export function GalleryTab({ images, breedName }: GalleryTabProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const slideWidth = Math.max(280, width - 32);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [fullScreenImage, setFullScreenImage] = useState<BreedImage | null>(
    null
  );

  const safeIndex =
    images.length > 0 ? Math.min(currentIndex, images.length - 1) : 0;

  const activeImage = images[safeIndex];

  useEffect(() => {
    if (!activeImage) return;
    const mediumUrl = getImageUrlForContext(activeImage, 'gallery');
    if (mediumUrl) {
      void markImageAccessed(mediumUrl, 'gallery').catch(() => {});
    }
  }, [activeImage]);

  const handleMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (images.length === 0) return;
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / slideWidth);
      const clamped = Math.max(0, Math.min(images.length - 1, index));
      setCurrentIndex(clamped);
    },
    [images.length, slideWidth]
  );

  const handleOpenUrl = useCallback((url: string | null | undefined) => {
    if (!isSafeHttpUrl(url)) return;
    void Linking.openURL(url).catch((err) => {
      console.warn('[GalleryTab] Failed to open URL:', err);
    });
  }, []);

  const handleOpenFullscreen = useCallback((image: BreedImage) => {
    setFullScreenImage(image);
    const largeUrl = getImageUrlForContext(image, 'fullscreen');
    if (largeUrl) {
      void markImageAccessed(largeUrl, 'fullscreen').catch(() => {});
    }
  }, []);

  const handleCloseFullscreen = useCallback(() => {
    setFullScreenImage(null);
  }, []);

  const keyExtractor = useCallback(
    (item: BreedImage, index: number) => item.id || String(index),
    []
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<BreedImage> | null | undefined, index: number) => ({
      length: slideWidth,
      offset: slideWidth * index,
      index,
    }),
    [slideWidth]
  );

  const renderSlide = useCallback(
    ({ item, index }: { item: BreedImage; index: number }) => {
      const uri = getImageUrlForContext(item, 'gallery');
      return (
        <Pressable
          onPress={() => handleOpenFullscreen(item)}
          style={[
            styles.slide,
            {
              width: slideWidth,
              backgroundColor: theme.colors.surfaceMuted,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={`View ${breedName} photo ${index + 1} of ${images.length} full screen`}
        >
          {uri ? (
            <Image
              source={{ uri }}
              style={styles.slideImage}
              contentFit="cover"
              placeholderContentFit="cover"
              cachePolicy="disk"
              recyclingKey={`${item.id}-medium`}
              transition={GALLERY_IMAGE_TRANSITION}
            />
          ) : (
            <Text
              style={[styles.emptyText, { color: theme.colors.textSecondary }]}
            >
              Image unavailable
            </Text>
          )}
        </Pressable>
      );
    },
    [
      breedName,
      handleOpenFullscreen,
      images.length,
      slideWidth,
      theme.colors.surfaceMuted,
      theme.colors.textSecondary,
    ]
  );

  if (images.length === 0) {
    return (
      <View
        style={[
          styles.emptyCard,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
          No images available for this breed.
        </Text>
      </View>
    );
  }

  const attribution = activeImage?.attribution;

  return (
    <View style={styles.container}>
      <View style={styles.pagerHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Gallery
        </Text>
        <Text
          style={[styles.pageIndicator, { color: theme.colors.textSecondary }]}
          accessibilityLiveRegion="polite"
        >
          {safeIndex + 1} / {images.length}
        </Text>
      </View>

      <FlatList
        data={images}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        snapToInterval={slideWidth}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        keyExtractor={keyExtractor}
        onMomentumScrollEnd={handleMomentumEnd}
        getItemLayout={getItemLayout}
        renderItem={renderSlide}
      />

      <View
        style={[
          styles.attributionCard,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Text style={[styles.attrTitle, { color: theme.colors.text }]}>
          Image Attribution
        </Text>

        <View style={styles.attrRow}>
          <Text style={[styles.attrLabel, { color: theme.colors.textMuted }]}>
            Author
          </Text>
          <Text style={[styles.attrValue, { color: theme.colors.text }]}>
            {attribution?.author?.trim() || '—'}
          </Text>
        </View>

        <View style={styles.attrRow}>
          <Text style={[styles.attrLabel, { color: theme.colors.textMuted }]}>
            License
          </Text>
          {isSafeHttpUrl(attribution?.licenseUrl) ? (
            <Pressable
              onPress={() => handleOpenUrl(attribution.licenseUrl)}
              accessibilityRole="link"
              accessibilityLabel={`Open license ${attribution.license ?? ''}`}
            >
              <Text style={[styles.attrLink, { color: theme.colors.primary }]}>
                {attribution.license?.trim() || 'View license'}
              </Text>
            </Pressable>
          ) : (
            <Text style={[styles.attrValue, { color: theme.colors.text }]}>
              {attribution?.license?.trim() || '—'}
            </Text>
          )}
        </View>

        <View style={styles.attrRow}>
          <Text style={[styles.attrLabel, { color: theme.colors.textMuted }]}>
            Source
          </Text>
          {isSafeHttpUrl(attribution?.sourceUrl) ? (
            <Pressable
              onPress={() => handleOpenUrl(attribution.sourceUrl)}
              accessibilityRole="link"
              accessibilityLabel={`Open source ${formatSourceLabel(attribution.source)}`}
            >
              <Text style={[styles.attrLink, { color: theme.colors.primary }]}>
                {attribution.source?.trim()
                  ? formatSourceLabel(attribution.source)
                  : 'View source'}
              </Text>
            </Pressable>
          ) : (
            <Text style={[styles.attrValue, { color: theme.colors.text }]}>
              {formatSourceLabel(attribution?.source)}
            </Text>
          )}
        </View>
      </View>

      <FullScreenImageModal
        image={fullScreenImage}
        onClose={handleCloseFullscreen}
        onOpenUrl={handleOpenUrl}
        formatSourceLabel={formatSourceLabel}
        isSafeHttpUrl={isSafeHttpUrl}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  pagerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  pageIndicator: {
    fontSize: 13,
    fontWeight: '600',
  },
  slide: {
    height: 240,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideImage: {
    width: '100%',
    height: '100%',
  },
  attributionCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  attrTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  attrRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  attrLabel: {
    fontSize: 13,
  },
  attrValue: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'right',
    flexShrink: 1,
  },
  attrLink: {
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  emptyCard: {
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
});
