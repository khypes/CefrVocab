export type Locale = "uz" | "ru" | "en";

export interface Dictionary {
  appName: string;
  tagline: string;
  tabs: {
    home: string;
    study: string;
    stats: string;
    profile: string;
  };
  common: {
    loading: string;
    retry: string;
    errorTitle: string;
    emptyTitle: string;
    save: string;
    cancel: string;
    delete: string;
    close: string;
    saved: string;
    preview: string;
  };
  auth: {
    unauthorized: string;
    forbidden: string;
    devModeBanner: string;
    roleStudent: string;
    roleAdmin: string;
    roleSuperAdmin: string;
  };
  theme: {
    label: string;
    auto: string;
    light: string;
    dark: string;
    hint: string;
  };
  home: {
    greeting: string;
    dailyGoal: string;
    streakLabel: string;
    daysUnit: string;
    wordsUnit: string;
    recommendedTitle: string;
    emptyDecksTitle: string;
    emptyDecksDesc: string;
    startStudyCta: string;
  };
  study: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyDesc: string;
    modesPreviewTitle: string;
  };
  stats: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyDesc: string;
    streakCard: string;
    accuracyCard: string;
  };
  profile: {
    title: string;
    settingsTitle: string;
    dailyGoalLabel: string;
    remindersLabel: string;
    remindersHint: string;
    adminPanelLink: string;
    designSheetCta: string;
    designSheetTitle: string;
    designSheetDesc: string;
  };
  gdpr: {
    title: string;
    description: string;
    confirmButton: string;
    confirmPrompt: string;
    deletedMessage: string;
  };
}
