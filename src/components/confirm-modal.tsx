import type { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCallback, useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { PopupTitle } from '@/components/popup-title';
import { PressDim } from '@/components/press-dim';
import { ThemedText } from '@/components/themed-text';
import { CardShadow, Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { darkenForContrast } from '@/utils/color';

const DANGER = '#DC2626';

type ConfirmRequest = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  confirmLabel: string;
  /** Omit for a one-button notice (e.g. "Export Failed"). */
  cancelLabel?: string;
  /** 'danger' (default) for discard/remove, 'accent' for anything non-destructive (Exit, OK). */
  tone?: 'danger' | 'accent';
  onConfirm?: () => void;
  onCancel?: () => void;
};

/**
 * The house confirmation popup (Mumet's ConfirmModal, via Amankeun's hook
 * shape), used instead of the native Alert.alert so every prompt follows the
 * app's own light/dark theme. Call `confirm({...})` where Alert.alert would
 * go and render `modal` once in the same component. The last request is kept
 * after closing so the text doesn't blank out during the fade.
 */
export function useConfirmModal() {
  const { colors, gradientColors } = useAppTheme();
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const [open, setOpen] = useState(false);

  const confirm = useCallback((next: ConfirmRequest) => {
    setRequest(next);
    setOpen(true);
  }, []);

  // Ignores a second tap landing during the fade-out, so an action can't run twice.
  const close = (style: Haptics.ImpactFeedbackStyle, action?: () => void) => {
    if (!open) return;
    Haptics.impactAsync(style);
    setOpen(false);
    action?.();
  };
  const handleConfirm = () => close(Haptics.ImpactFeedbackStyle.Medium, request?.onConfirm);
  const handleCancel = () => close(Haptics.ImpactFeedbackStyle.Light, request?.onCancel);

  const modal = request ? (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={handleCancel}>
      <View style={styles.overlay}>
        <View
          role="alertdialog"
          accessibilityLabel={request.title}
          style={[styles.dialog, { backgroundColor: colors.backgroundElement }]}>
          <PopupTitle icon={request.icon} iconColor={request.tone === 'accent' ? undefined : DANGER}>
            {request.title}
          </PopupTitle>
          <ThemedText type="small" themeColor="textSecondary">
            {request.body}
          </ThemedText>
          <View style={styles.actions}>
            <PressDim
              accessibilityRole="button"
              onPress={handleConfirm}
              style={[
                styles.button,
                { backgroundColor: request.tone === 'accent' ? darkenForContrast(gradientColors[0]) : DANGER },
              ]}>
              <ThemedText type="smallBold" style={styles.confirmText}>
                {request.confirmLabel}
              </ThemedText>
            </PressDim>
            {request.cancelLabel && (
              <PressDim accessibilityRole="button" onPress={handleCancel} style={styles.button}>
                <ThemedText type="smallBold">{request.cancelLabel}</ThemedText>
              </PressDim>
            )}
          </View>
        </View>
      </View>
    </Modal>
  ) : null;

  return { confirm, modal };
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  dialog: {
    borderRadius: 18,
    padding: 20,
    width: '100%',
    maxWidth: 300,
    gap: Spacing.two,
    ...CardShadow,
  },
  actions: {
    gap: Spacing.two,
    marginTop: 10,
  },
  button: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmText: {
    color: '#FFFFFF',
  },
});
