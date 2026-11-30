// Centralized AdSense configuration. No ad units render unless the site
// owner sets these environment variables — placeholders stay honest
// ("not yet configured") instead of faking advertisements.

export const AD_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";

const slotEnv = (name: string) => process.env[name] ?? "";

export const AD_SLOTS = {
  afterIntro: slotEnv("NEXT_PUBLIC_AD_SLOT_AFTER_INTRO"),
  belowResults: slotEnv("NEXT_PUBLIC_AD_SLOT_BELOW_RESULTS"),
  midArticle: slotEnv("NEXT_PUBLIC_AD_SLOT_MID_ARTICLE"),
  endOfGuide: slotEnv("NEXT_PUBLIC_AD_SLOT_END_OF_GUIDE"),
} as const;

export type AdSlotName = keyof typeof AD_SLOTS;

/** Ads only render when a client ID and at least one slot ID are configured. */
export const ADSENSE_READY =
  Boolean(AD_CLIENT) && Object.values(AD_SLOTS).some(Boolean);
