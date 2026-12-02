import {expect,test} from 'vitest';
import {exportThemeProfile,importThemeProfile,validateThemeProfile} from './themeProfiles';

const theme={id:'theme-123',name:'Natal da loja',baseKey:'natal',accent:'#4800bd',background:'#fffdf7',desktopArt:'',mobileArt:'',storyArt:'',revision:1};

test('exports and imports a protected theme as a distinct copy',()=>{
  const imported=importThemeProfile(exportThemeProfile(theme));
  expect(imported).toMatchObject({...theme,id:expect.any(String)});
  expect(imported.id).not.toBe(theme.id);
});

test('rejects unknown template fields and unreadable colors',()=>{
  expect(()=>validateThemeProfile({...theme,logo:'replacement.png'})).toThrow(/template protegido/);
  expect(()=>validateThemeProfile({...theme,accent:'#ffff00'})).toThrow(/cor de destaque escura/);
});
