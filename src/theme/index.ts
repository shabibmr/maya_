export const theme = {
  colors: {
    bg: '#0e0d10',
    surface: '#1a181e',
    surface2: '#222027',
    surface3: '#2c2a31',
    border: '#2e2c36',
    textLight: '#f0ece5',
    textMuted: '#7d7a83',
    gold: '#c9a96e',
    goldSoft: 'rgba(201, 169, 110, 0.09)',
    goldGlow: 'rgba(201, 169, 110, 0.25)',
    cream: '#f0ece5',
    // Category colors
    calendar: '#7a9bb5',
    calendarBg: 'rgba(122, 155, 181, 0.12)',
    email: '#9b8ab8',
    emailBg: 'rgba(155, 138, 184, 0.12)',
    research: '#7da88a',
    researchBg: 'rgba(125, 168, 138, 0.12)',
    shopping: '#c48a7a',
    shoppingBg: 'rgba(196, 138, 122, 0.12)',
    reminder: '#c4899a',
    reminderBg: 'rgba(196, 137, 154, 0.12)',
    personal: '#c9a96e',
    personalBg: 'rgba(201, 169, 110, 0.12)',
  },
  fonts: {
    serif: 'Cormorant',
    serifItalic: 'CormorantItalic',
    body: 'Outfit',
    bodyMedium: 'OutfitMedium',
    bodySemiBold: 'OutfitSemiBold',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 9999,
  },
} as const;

export type CategoryType = 'calendar' | 'email' | 'research' | 'shopping' | 'reminder' | 'personal';

export const categoryConfig: Record<CategoryType, { label: string; icon: string; color: string; bg: string }> = {
  calendar: { label: 'Calendar', icon: '📅', color: theme.colors.calendar, bg: theme.colors.calendarBg },
  email: { label: 'Email', icon: '✉️', color: theme.colors.email, bg: theme.colors.emailBg },
  research: { label: 'Research', icon: '🔍', color: theme.colors.research, bg: theme.colors.researchBg },
  shopping: { label: 'Shopping', icon: '🎁', color: theme.colors.shopping, bg: theme.colors.shoppingBg },
  reminder: { label: 'Reminder', icon: '💭', color: theme.colors.reminder, bg: theme.colors.reminderBg },
  personal: { label: 'Personal', icon: '🤍', color: theme.colors.personal, bg: theme.colors.personalBg },
};
