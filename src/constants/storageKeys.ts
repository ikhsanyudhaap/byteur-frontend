import type { GradientVariantKey } from './theme';

// Shared between ThemeContext/I18nContext (the normal React-tree readers)
// and the widget task handler (a separate headless JS context that reads
// the same AsyncStorage keys directly, with no provider tree available) —
// kept in one file so neither side can drift from the other's key names.
export const COLOR_SCHEME_KEY = 'byteur.colorSchemePreference';
export const GRADIENT_VARIANT_KEY = 'byteur.gradientVariant';
export const DEFAULT_GRADIENT_VARIANT: GradientVariantKey = 'electric';
export const LOCALE_KEY = 'byteur.locale';
