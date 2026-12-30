export function mobileFrame(campaign) {
  return campaign.themeProfile?.baseKey || campaign.theme_key;
}
