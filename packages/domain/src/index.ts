export const supportedPlatforms = ['web', 'ios', 'android'] as const;

export type SupportedPlatform = (typeof supportedPlatforms)[number];
