import type { Language } from '@/i18n';

/** Public destinations used by the app menu. */
export const PRODUCT_LINKS = {
  docs: 'https://deducia.com',
  github: 'https://deducia.com',
  feedback: 'https://deducia.com',
} as const;

export function communityChannels(_language: Language): ReadonlyArray<{ id: 'discord' | 'github'; href: string }> {
  return [
    { id: 'github', href: 'https://deducia.com' },
  ];
}

export const CREATOR_HANDLE = 'riverisbuilding';

/** Direct profile URLs. Douyin's account ID was resolved from the creator's share link. */
export const CREATOR_CHANNELS = [
  { id: 'rednote', href: 'https://www.xiaohongshu.com/user/profile/695bfa62000000003700029d' },
  { id: 'bilibili', href: 'https://space.bilibili.com/1229893183' },
  { id: 'douyin', href: 'https://www.douyin.com/user/MS4wLjABAAAALPQoqnSDKNMQsR5GNnnx_nwq-rI1MsAyqcZRNuOzKjs' },
  { id: 'instagram', href: `https://www.instagram.com/${CREATOR_HANDLE}/` },
  { id: 'youtube', href: `https://www.youtube.com/@${CREATOR_HANDLE}` },
] as const;
