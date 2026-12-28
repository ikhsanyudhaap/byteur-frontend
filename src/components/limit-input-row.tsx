import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { useConfirmModal } from '@/components/confirm-modal';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useI18n } from '@/i18n/I18nContext';
import type { Locale } from '@/i18n/translations';
import { localizeDecimal } from '@/utils/formatBytes';

// Decimal, matching formatBytes' own 1000-based convention.
const GB_BYTES = 1_000_000_000;

// A blank/zero input means "no limit," not an error — avoids needing a
// separate on/off switch component just for this one feature. Saves on
// blur/submit, not on every keystroke, so typing "5" then "0" for "50"
// doesn't briefly save a 5GB limit mid-type.
function limitText(bytes: number, locale: Locale): string {
  return localizeDecimal(String(bytes / GB_BYTES), locale);
}

export function LimitInputRow({
  label,
  valueBytes,
  onSave,
  onDirtyChange,
}: {
  label: string;
  valueBytes: number | null;
  onSave: (bytes: number | null) => void;
  /** Tells a screen that can be left while typing whether the text still has to be saved. */
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const { t, locale } = useI18n();
  const { colors } = useAppTheme();
  const savedText = valueBytes !== null ? limitText(valueBytes, locale) : '';
  const [text, setText] = useState(savedText);

  const { confirm, modal: confirmModal } = useConfirmModal();

  const restore = () => {
    setText(savedText);
    onDirtyChange?.(false);
  };

  const commit = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      // Blank is the only case that clears a configured limit, so ask first;
      // Cancel puts the saved value back. Nothing saved means nothing to clear.
      if (valueBytes === null) {
        restore();
        return;
      }
      confirm({
        icon: 'trash-outline',
        title: t('limits.removeTitle'),
        body: t('limits.removeBody'),
        confirmLabel: t('limits.remove'),
        cancelLabel: t('common.cancel'),
        onConfirm: () => onSave(null),
        onCancel: restore,
      });
      return;
    }
    // Indonesian keyboards type decimals with a comma ("5,5").
    const parsed = Number(trimmed.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      // Malformed, not blank — e.g. a stray second decimal separator left
      // mid-edit. Revert the display back to the last real stored value
      // instead of silently deleting a configured limit (confirmed real
      // bug: this used to treat any unparseable text the same as an
      // intentional clear).
      restore();
      return;
    }
    onSave(Math.round(parsed * GB_BYTES));
  };

  return (
    <View style={styles.limitRow}>
      <ThemedText type="default" style={styles.limitLabel}>
        {label}
      </ThemedText>
      <View style={[styles.limitInputBox, { borderColor: colors.border, backgroundColor: colors.backgroundElement }]}>
        <TextInput
          value={text}
          onChangeText={(next) => {
            setText(next);
            onDirtyChange?.(next.trim() !== savedText);
          }}
          onEndEditing={commit}
          placeholder={t('limits.limitPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
          accessibilityLabel={label}
          style={[styles.limitInput, { color: colors.text }]}
        />
        <ThemedText type="small" themeColor="textSecondary">
          GB
        </ThemedText>
      </View>
      {confirmModal}
    </View>
  );
}

const styles = StyleSheet.create({
  limitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  limitLabel: {
    flex: 1,
  },
  limitInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    height: 36,
    paddingHorizontal: Spacing.two,
    borderRadius: Spacing.two,
    borderWidth: 1,
    width: 110,
  },
  limitInput: {
    flex: 1,
    padding: 0,
    fontSize: 14,
    textAlign: 'right',
  },
});
