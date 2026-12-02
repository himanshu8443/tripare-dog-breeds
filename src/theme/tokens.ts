export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  primarySoft: string;
  accent: string;
  warningBg: string;
  warningBorder: string;
  warningText: string;
  errorBg: string;
  errorBorder: string;
  errorText: string;
  success: string;
  chipBg: string;
  chipSelectedBg: string;
  chipSelectedText: string;
  barEmpty: string;
  barFilled: string;
  overlay: string;
}

export interface ThemeTokens {
  isDark: boolean;
  colors: ThemeColors;
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
    pill: number;
  };
}

const SHARED_SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

const SHARED_RADIUS = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
};

export const LIGHT_THEME: ThemeTokens = {
  isDark: false,
  colors: {
    background: '#F6F7F9',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#ECEFF4',
    border: '#DDE2EA',
    text: '#111827',
    textSecondary: '#4B5563',
    textMuted: '#6B7280',
    primary: '#2563EB',
    primaryText: '#FFFFFF',
    primarySoft: '#DBEAFE',
    accent: '#0EA5E9',
    warningBg: '#FEF3C7',
    warningBorder: '#F59E0B',
    warningText: '#92400E',
    errorBg: '#FEE2E2',
    errorBorder: '#EF4444',
    errorText: '#991B1B',
    success: '#16A34A',
    chipBg: '#EEF2F6',
    chipSelectedBg: '#2563EB',
    chipSelectedText: '#FFFFFF',
    barEmpty: '#E5E7EB',
    barFilled: '#2563EB',
    overlay: 'rgba(0, 0, 0, 0.85)',
  },
  spacing: SHARED_SPACING,
  radius: SHARED_RADIUS,
};

export const DARK_THEME: ThemeTokens = {
  isDark: true,
  colors: {
    background: '#0F141B',
    surface: '#171E28',
    surfaceElevated: '#1F2937',
    surfaceMuted: '#243040',
    border: '#2D3A4B',
    text: '#F9FAFB',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    primary: '#60A5FA',
    primaryText: '#0B1220',
    primarySoft: '#1E3A5F',
    accent: '#38BDF8',
    warningBg: '#422006',
    warningBorder: '#D97706',
    warningText: '#FDE68A',
    errorBg: '#450A0A',
    errorBorder: '#DC2626',
    errorText: '#FECACA',
    success: '#4ADE80',
    chipBg: '#222C3A',
    chipSelectedBg: '#60A5FA',
    chipSelectedText: '#0B1220',
    barEmpty: '#334155',
    barFilled: '#60A5FA',
    overlay: 'rgba(0, 0, 0, 0.92)',
  },
  spacing: SHARED_SPACING,
  radius: SHARED_RADIUS,
};
