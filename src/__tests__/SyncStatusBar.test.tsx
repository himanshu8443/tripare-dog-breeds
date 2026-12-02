import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { SyncStatusBar } from '../components/SyncStatusBar';

const mockUseNetInfo = jest.fn();

jest.mock('@react-native-community/netinfo', () => ({
  useNetInfo: () => mockUseNetInfo(),
}));

describe('SyncStatusBar', () => {
  beforeEach(() => {
    mockUseNetInfo.mockReset();
  });

  it('renders relative last synced time when online', async () => {
    mockUseNetInfo.mockReturnValue({
      isConnected: true,
      isInternetReachable: true,
    });

    const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
    await render(
      <SyncStatusBar
        isSyncing={false}
        lastSyncedAt={twoHoursAgo}
        lastError={null}
        onRetry={jest.fn()}
      />
    );

    expect(screen.getByText('Last synced 2 hours ago')).toBeTruthy();
    expect(screen.queryByText('Offline — showing cached data')).toBeNull();
  });

  it('renders offline banner and error banner with retry action', async () => {
    mockUseNetInfo.mockReturnValue({
      isConnected: false,
      isInternetReachable: false,
    });
    const onRetry = jest.fn();

    await render(
      <SyncStatusBar
        isSyncing={true}
        lastSyncedAt={null}
        lastError="Partial sync failure on page(s): 3"
        onRetry={onRetry}
      />
    );

    expect(screen.getByText('Not synced yet')).toBeTruthy();
    expect(screen.getByText('Syncing…')).toBeTruthy();
    expect(screen.getByText('Offline — showing cached data')).toBeTruthy();
    expect(
      screen.getByText('Some data failed to load — showing cached data')
    ).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Retry sync' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
