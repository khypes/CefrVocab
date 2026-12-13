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
    comingSoon: string;
    todayPlanTitle: string;
    startTodayCta: string;
    decksTitle: string;
    startCta: string;
    doneToday: string;
    dueLabel: string;
    newLabel: string;
    learnedLabel: string;
    tapToFlip: string;
    showAnswer: string;
    swipeHint: string;
    gradeAgain: string;
    gradeHard: string;
    gradeGood: string;
    pronounce: string;
    recommendedBadge: string;
    newBadge: string;
    reviewBadge: string;
    leechBadge: string;
    relearnBadge: string;
    exit: string;
    emptySessionTitle: string;
    emptySessionDesc: string;
    summaryTitle: string;
    summarySubtitle: string;
    accuracyLabel: string;
    strugglingTitle: string;
    freezeEarned: string;
    freezeUsed: string;
    syncing: string;
    syncDone: string;
    syncFailed: string;
    syncRetry: string;
    practiceAgain: string;
    backToDecks: string;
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
    levelLabel: string;
    levelUnknown: string;
    retakePlacement: string;
  };
  placement: {
    introTitle: string;
    introDesc: string;
    startCta: string;
    questionOf: string;
    prompt: string;
    dontKnow: string;
    loadError: string;
    notEnoughWords: string;
    submitting: string;
    resultTitle: string;
    resultScore: string;
    resultHint: string;
    continueCta: string;
    levelNames: { A1: string; A2: string; B1: string; B2: string };
  };
  gdpr: {
    title: string;
    description: string;
    confirmButton: string;
    confirmPrompt: string;
    deletedMessage: string;
  };
}
