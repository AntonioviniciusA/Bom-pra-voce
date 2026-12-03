import {exportTheme} from './exportTheme';
import {seasonalTheme} from '../Tabloide/seasonalThemes';
import {createCampaignFlyerPdf} from './flyerPdf';

test('export uses the theme selected in the panel and its campaign overrides', () => {
  const base = seasonalTheme('natal');
  expect(exportTheme({theme_key:'natal'})).toMatchObject({desktopArt:base.desktop, mobileArt:base.mobile, storyBackground:base.storyBackground, flyerArt:base.flyerBackground});
  const blackFriday = seasonalTheme('black-friday');
  expect(exportTheme({theme_key:'black-friday'})).toMatchObject({storyBackground:blackFriday.storyBackground, flyerArt:blackFriday.flyerBackground});
  const newYear = seasonalTheme('ano-novo');
  expect(exportTheme({theme_key:'ano-novo'})).toMatchObject({storyBackground:newYear.storyBackground, flyerArt:newYear.flyerBackground});
  expect(exportTheme({theme_key:'natal',themeProfile:{desktopArt:'data:image/png;base64,YQ==',storyArt:'data:image/png;base64,Yg==',flyerArt:'data:image/png;base64,Yw==',accent:'#230035',background:'#fffdf7'}}))
    .toMatchObject({desktopArt:'data:image/png;base64,YQ==',storyArt:'data:image/png;base64,Yg==',flyerArt:'data:image/png;base64,Yw==',accent:'#230035',background:'#fffdf7'});
});

test('flyer rejects a repeated product before rendering', async () => {
  const item = {id:'one',product:{id:'same',code:'123',image:'data:image/png;base64,YQ=='}};
  await expect(createCampaignFlyerPdf({title:'Teste',theme_key:'natal',items:[item,{...item,id:'two'}]}))
    .rejects.toThrow(/produtos repetidos/);
});
