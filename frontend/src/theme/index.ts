export const Colors = {
  background: '#0B0F19',     // Slate Dark Background
  cardBg: '#1A2235',         // Dark Navy Card background
  border: '#2C3A57',         // Subtle card border
  text: '#FFFFFF',           // Primary text
  textMuted: '#94A3B8',      // Muted gray text
  
  primary: '#10B981',        // Emerald Green (Finance/Wealth)
  secondary: '#3B82F6',      // Cobalt Blue (Actions/Goals)
  accent: '#8B5CF6',         // AI Purple Accent
  
  success: '#10B981',
  warning: '#F59E0B',        // Yellow warning
  error: '#EF4444',          // Coral Red for alert/anomalies
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const Typography = {
  h1: {
    fontSize: 28,
    fontWeight: 'bold' as const,
    color: Colors.text,
  },
  h2: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  h3: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  body: {
    fontSize: 14,
    fontWeight: 'normal' as const,
    color: Colors.text,
  },
  bodyMuted: {
    fontSize: 14,
    fontWeight: 'normal' as const,
    color: Colors.textMuted,
  },
  caption: {
    fontSize: 12,
    fontWeight: 'normal' as const,
    color: Colors.textMuted,
  },
};
