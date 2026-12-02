import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, type ThemeTokens } from '../theme';

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  title?: string;
  onRetry?: () => void;
  fullScreen?: boolean;
}

interface InnerProps extends ErrorBoundaryProps {
  theme: ThemeTokens;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string | null;
}

class ErrorBoundaryInner extends React.Component<InnerProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.warn('[ErrorBoundary]', error.message, info.componentStack);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, message: null });
    this.props.onRetry?.();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { theme, title, fullScreen } = this.props;

    return (
      <View
        style={[
          styles.container,
          fullScreen
            ? [
                styles.fullScreenContainer,
                { backgroundColor: theme.colors.background },
              ]
            : [
                styles.cardContainer,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ],
        ]}
        accessibilityRole="alert"
      >
        <Text style={[styles.title, { color: theme.colors.errorText }]}>
          {title ?? 'Something went wrong'}
        </Text>
        <Text style={[styles.message, { color: theme.colors.textSecondary }]}>
          {this.state.message ?? 'Please try again.'}
        </Text>
        <Pressable
          onPress={this.handleRetry}
          style={[styles.button, { backgroundColor: theme.colors.primary }]}
          accessibilityRole="button"
          accessibilityLabel="Retry"
        >
          <Text style={[styles.buttonText, { color: theme.colors.primaryText }]}>
            Retry
          </Text>
        </Pressable>
      </View>
    );
  }
}

export function ErrorBoundary(props: ErrorBoundaryProps) {
  const theme = useTheme();
  return <ErrorBoundaryInner {...props} theme={theme} />;
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fullScreenContainer: {
    flex: 1,
  },
  cardContainer: {
    borderRadius: 12,
    borderWidth: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
  },
  button: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
