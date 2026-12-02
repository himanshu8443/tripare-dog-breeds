import { useNetInfo } from '@react-native-community/netinfo';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../theme';
import { formatRelativeTime } from '../utils/time';

export interface SyncStatusBarProps {
  isSyncing: boolean;
  lastSyncedAt: number | null;
  lastError: string | null;
  onRetry: () => void;
}

export function SyncStatusBar({
  isSyncing,
  lastSyncedAt,
  lastError,
  onRetry,
}: SyncStatusBarProps) {
  const theme = useTheme();
  const netInfo = useNetInfo();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (lastSyncedAt === null) return;

    const intervalId = setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);

    const appStateSub = AppState.addEventListener('change', (status) => {
      if (status === 'active') {
        setNowMs(Date.now());
      }
    });

    return () => {
      clearInterval(intervalId);
      appStateSub.remove();
    };
  }, [lastSyncedAt]);

  const isOffline =
    netInfo.isConnected === false || netInfo.isInternetReachable === false;

  const syncedLabel =
    lastSyncedAt !== null
      ? `Last synced ${formatRelativeTime(lastSyncedAt, nowMs)}`
      : 'Not synced yet';

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.statusRow,
          {
            backgroundColor: theme.colors.surface,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        <Text
          style={[styles.statusText, { color: theme.colors.textSecondary }]}
          accessibilityLiveRegion="polite"
        >
          {syncedLabel}
        </Text>
        {isSyncing && (
          <View style={styles.syncingRow} accessibilityLiveRegion="polite">
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={[styles.syncingText, { color: theme.colors.primary }]}>
              Syncing…
            </Text>
          </View>
        )}
      </View>

      {isOffline && (
        <View
          style={[
            styles.banner,
            {
              backgroundColor: theme.colors.warningBg,
              borderColor: theme.colors.warningBorder,
            },
          ]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Text style={[styles.bannerText, { color: theme.colors.warningText }]}>
            Offline — showing cached data
          </Text>
        </View>
      )}

      {lastError !== null && (
        <View
          style={[
            styles.banner,
            styles.errorBanner,
            {
              backgroundColor: theme.colors.errorBg,
              borderColor: theme.colors.errorBorder,
            },
          ]}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Text
            style={[
              styles.bannerText,
              styles.errorText,
              { color: theme.colors.errorText },
            ]}
          >
            Some data failed to load — showing cached data
          </Text>
          <Pressable
            onPress={onRetry}
            style={[
              styles.retryButton,
              { backgroundColor: theme.colors.errorBorder },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Retry sync"
          >
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  syncingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  syncingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  banner: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '500',
  },
  errorText: {
    flex: 1,
  },
  retryButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
