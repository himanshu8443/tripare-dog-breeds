import { Image } from 'expo-image';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BreedImage, BreedImageAttribution } from '../../domain/types';
import { getImageUrlForContext } from '../../images/imageCache';
import { useTheme } from '../../theme';

export interface FullScreenImageModalProps {
  image: BreedImage | null;
  onClose: () => void;
  onOpenUrl: (url: string | null | undefined) => void;
  formatSourceLabel: (source: string | null | undefined) => string;
  isSafeHttpUrl: (url: string | null | undefined) => url is string;
}

export function FullScreenImageModal({
  image,
  onClose,
  onOpenUrl,
  formatSourceLabel,
  isSafeHttpUrl,
}: FullScreenImageModalProps) {
  const theme = useTheme();
  const fullScreenUrl = image
    ? getImageUrlForContext(image, 'fullscreen')
    : null;
  const fullScreenAttr: BreedImageAttribution | null | undefined =
    image?.attribution;

  return (
    <Modal
      visible={image !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[
          styles.modalBackdrop,
          { backgroundColor: theme.colors.overlay },
        ]}
      >
        <View style={styles.modalHeader}>
          <Pressable
            onPress={onClose}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel="Close full screen image"
          >
            <Text style={styles.closeButtonText}>Close</Text>
          </Pressable>
        </View>
        <View style={styles.modalImageWrap}>
          {fullScreenUrl ? (
            <Image
              source={{ uri: fullScreenUrl }}
              style={styles.fullImage}
              contentFit="contain"
              cachePolicy="disk"
            />
          ) : null}
        </View>
        {fullScreenAttr ? (
          <View style={styles.modalFooter}>
            <Text style={styles.modalAttrText}>
              Author: {fullScreenAttr.author?.trim() || '—'}
            </Text>
            <View style={styles.modalAttrLinks}>
              {isSafeHttpUrl(fullScreenAttr.licenseUrl) ? (
                <Pressable
                  onPress={() => onOpenUrl(fullScreenAttr.licenseUrl)}
                  accessibilityRole="link"
                  accessibilityLabel={`Open license ${fullScreenAttr.license ?? ''}`}
                >
                  <Text style={styles.modalAttrLink}>
                    License: {fullScreenAttr.license?.trim() || 'View'}
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.modalAttrText}>
                  License: {fullScreenAttr.license?.trim() || '—'}
                </Text>
              )}
              {isSafeHttpUrl(fullScreenAttr.sourceUrl) ? (
                <Pressable
                  onPress={() => onOpenUrl(fullScreenAttr.sourceUrl)}
                  accessibilityRole="link"
                  accessibilityLabel={`Open source ${formatSourceLabel(fullScreenAttr.source)}`}
                >
                  <Text style={styles.modalAttrLink}>
                    Source: {formatSourceLabel(fullScreenAttr.source)}
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.modalAttrText}>
                  Source: {formatSourceLabel(fullScreenAttr.source)}
                </Text>
              )}
            </View>
          </View>
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
  },
  modalHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'flex-end',
  },
  closeButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  closeButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  modalImageWrap: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  modalFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalAttrLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  modalAttrText: {
    color: '#E5E7EB',
    fontSize: 13,
  },
  modalAttrLink: {
    color: '#93C5FD',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
