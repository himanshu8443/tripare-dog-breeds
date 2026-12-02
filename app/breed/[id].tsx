import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { fetchBreed } from '../../src/api/breeds';
import { ErrorBoundary } from '../../src/components/ErrorBoundary';
import { GalleryTab } from '../../src/components/breed/GalleryTab';
import { OverviewTab } from '../../src/components/breed/OverviewTab';
import { TraitsTab } from '../../src/components/breed/TraitsTab';
import { getAllGroups, getBreed, upsertBreeds } from '../../src/db/repository';
import type { Breed, BreedGroup } from '../../src/domain/types';
import {
  getImageUrlForContext,
  markImageAccessed,
} from '../../src/images/imageCache';
import { useBreedStore } from '../../src/store/breedStore';
import { useTheme } from '../../src/theme';

type DetailTab = 'overview' | 'traits' | 'gallery';

const TABS: { key: DetailTab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'traits', label: 'Traits' },
  { key: 'gallery', label: 'Gallery' },
];

const HERO_IMAGE_TRANSITION = { duration: 150, skipOnCacheHit: 'all' } as const;

function BreedDetailContent() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const breedId = typeof id === 'string' ? id : '';
  const theme = useTheme();

  const cachedBreed = useBreedStore((s) =>
    breedId ? s.breedsById[breedId] : undefined
  );
  const groupsById = useBreedStore((s) => s.groupsById);
  const groupIds = useBreedStore((s) => s.groupIds);
  const upsertBreed = useBreedStore((s) => s.upsertBreed);

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [sqliteResult, setSqliteResult] = useState<{
    id: string;
    breed?: Breed;
    groupsById: Record<string, BreedGroup>;
  } | null>(null);

  const sqliteLoaded =
    Boolean(cachedBreed) || !breedId || sqliteResult?.id === breedId;
  const sqliteBreed =
    sqliteResult?.id === breedId ? sqliteResult.breed : undefined;
  const sqliteGroupsById =
    sqliteResult?.id === breedId ? sqliteResult.groupsById : {};

  useEffect(() => {
    let cancelled = false;
    if (!breedId || cachedBreed) return;

    void (async () => {
      let localBreed: Breed | undefined;
      const groupsMap: Record<string, BreedGroup> = {};
      try {
        const [foundBreed, localGroups] = await Promise.all([
          getBreed(breedId),
          groupIds.length === 0 ? getAllGroups() : Promise.resolve(null),
        ]);
        if (cancelled) return;
        if (foundBreed) {
          localBreed = foundBreed;
          upsertBreed(foundBreed);
        }
        if (localGroups) {
          for (const g of localGroups) {
            groupsMap[g.id] = g;
          }
        }
      } catch (error) {
        console.warn('[BreedDetailScreen] SQLite fallback failed:', error);
      } finally {
        if (!cancelled) {
          setSqliteResult({
            id: breedId,
            breed: localBreed,
            groupsById: groupsMap,
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [breedId, cachedBreed, groupIds.length, upsertBreed]);

  const query = useQuery({
    queryKey: ['breed', breedId],
    enabled: breedId.length > 0,
    queryFn: async () => {
      const fresh = await fetchBreed(breedId);
      if (fresh) {
        await upsertBreeds([fresh]);
        upsertBreed(fresh);
      }
      return fresh;
    },
    retry: false,
  });

  const breed = cachedBreed ?? sqliteBreed ?? query.data ?? undefined;
  const groupName = breed?.groupId
    ? (groupsById[breed.groupId]?.name ?? sqliteGroupsById[breed.groupId]?.name)
    : undefined;

  const firstImage = breed?.images[0];
  const headerImageUrl = firstImage
    ? getImageUrlForContext(firstImage, 'gallery')
    : breed?.thumbUrl ?? null;

  useEffect(() => {
    if (firstImage && headerImageUrl) {
      void markImageAccessed(headerImageUrl, 'gallery').catch(() => {});
    }
  }, [firstImage, headerImageUrl]);

  if (!breed) {
    return (
      <View
        style={[styles.centerState, { backgroundColor: theme.colors.background }]}
      >
        <Stack.Screen options={{ title: 'Breed Details' }} />
        {!sqliteLoaded || query.isLoading ? (
          <>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={[styles.stateText, { color: theme.colors.textSecondary }]}>
              Loading breed details…
            </Text>
          </>
        ) : (
          <>
            <Text style={[styles.stateTitle, { color: theme.colors.text }]}>
              Unable to load breed
            </Text>
            <Text style={[styles.stateText, { color: theme.colors.textSecondary }]}>
              {query.error instanceof Error
                ? query.error.message
                : 'Breed not found in cache.'}
            </Text>
            <Pressable
              onPress={() => void query.refetch()}
              style={[
                styles.retryButton,
                { backgroundColor: theme.colors.primary },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Retry loading breed"
            >
              <Text
                style={[styles.retryText, { color: theme.colors.primaryText }]}
              >
                Retry
              </Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      <Stack.Screen options={{ title: breed.name }} />

      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.heroImageWrap,
            { backgroundColor: theme.colors.surfaceMuted },
          ]}
        >
          {headerImageUrl ? (
            <Image
              source={{ uri: headerImageUrl }}
              style={styles.heroImage}
              contentFit="cover"
              placeholderContentFit="cover"
              cachePolicy="disk"
              recyclingKey={`${breed.id}-hero`}
              transition={HERO_IMAGE_TRANSITION}
            />
          ) : (
            <Text
              style={[styles.heroFallback, { color: theme.colors.textMuted }]}
            >
              No image available
            </Text>
          )}
        </View>

        <View style={styles.heroMeta}>
          <Text style={[styles.breedTitle, { color: theme.colors.text }]}>
            {breed.name}
          </Text>
          {groupName ? (
            <Text
              style={[
                styles.groupSubtitle,
                { color: theme.colors.textSecondary },
              ]}
            >
              {groupName}
            </Text>
          ) : null}
        </View>
      </View>

      <View
        style={[
          styles.tabBar,
          {
            backgroundColor: theme.colors.surfaceMuted,
            borderColor: theme.colors.border,
          },
        ]}
        accessibilityRole="tablist"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              testID={`tab-${tab.key}`}
              onPress={() => setActiveTab(tab.key)}
              style={[
                styles.tabButton,
                selected && {
                  backgroundColor: theme.colors.surface,
                },
              ]}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={tab.label}
            >
              <Text
                style={[
                  styles.tabText,
                  {
                    color: selected
                      ? theme.colors.primary
                      : theme.colors.textSecondary,
                  },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {activeTab === 'overview' ? (
        <ErrorBoundary title="Unable to display overview">
          <OverviewTab breed={breed} />
        </ErrorBoundary>
      ) : null}

      {activeTab === 'traits' ? (
        <ErrorBoundary title="Unable to display traits">
          <TraitsTab traits={breed.traits} />
        </ErrorBoundary>
      ) : null}

      {activeTab === 'gallery' ? (
        <ErrorBoundary title="Unable to display gallery">
          <GalleryTab images={breed.images} breedName={breed.name} />
        </ErrorBoundary>
      ) : null}
    </ScrollView>
  );
}

export default function BreedDetailScreen() {
  return (
    <ErrorBoundary title="Unable to load breed details" fullScreen>
      <BreedDetailContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  heroCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroImageWrap: {
    width: '100%',
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroFallback: {
    fontSize: 14,
  },
  heroMeta: {
    padding: 16,
    gap: 4,
  },
  breedTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  groupSubtitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  tabBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  centerState: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  stateTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  stateText: {
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
