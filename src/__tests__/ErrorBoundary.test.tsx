import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';
import { ErrorBoundary } from '../components/ErrorBoundary';

function ExplodingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Boom in child');
  }
  return <Text>Recovered content</Text>;
}

describe('ErrorBoundary', () => {
  it('catches render errors and recovers when Retry is pressed', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const onRetry = jest.fn();

    const { rerender } = await render(
      <ErrorBoundary title="Section crashed" onRetry={onRetry}>
        <ExplodingChild shouldThrow />
      </ErrorBoundary>
    );

    expect(screen.getByText('Section crashed')).toBeTruthy();
    expect(screen.getByText('Boom in child')).toBeTruthy();

    await rerender(
      <ErrorBoundary title="Section crashed" onRetry={onRetry}>
        <ExplodingChild shouldThrow={false} />
      </ErrorBoundary>
    );
    expect(screen.getByText('Section crashed')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Recovered content')).toBeTruthy();

    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });
});
