import {seasonalTheme} from '../Tabloide/seasonalThemes';

// The panel owns the selected base theme and optional campaign overrides.
export function exportTheme(campaign) {
  const base = seasonalTheme(campaign.theme_key) || seasonalTheme('padrao');
  const profile = campaign.themeProfile || {};
  return {
    lightFrame: !campaign.themeProfile && base.lightFrame,
    frame: campaign.themeProfile ? undefined : base.portrait || base.frame,
    accent: profile.accent || '#35004c',
    background: profile.background || '#fffdf7',
    desktopArt: profile.desktopArt || base.desktop,
    mobileArt: profile.mobileArt || base.mobile,
    storyBackground: base.storyBackground || base.shareVerticalBackground || '',
    storyArt: profile.storyArt || '',
    flyerArt: profile.flyerArt || base.flyerBackground || '',
  };
}
