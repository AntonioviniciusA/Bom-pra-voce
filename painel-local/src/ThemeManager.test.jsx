import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,expect,test,vi} from 'vitest';
import ThemeManager from './ThemeManager';

afterEach(cleanup);

test('editar tema incrementa a revisão sem aplicar na campanha',()=>{
  const onSave=vi.fn(),onApply=vi.fn();
  const theme={id:'theme-12345678',name:'Tema da loja',baseKey:'padrao',accent:'#4800bd',background:'#fffdf7',desktopArt:'',mobileArt:'',storyArt:'',revision:2};
  render(<ThemeManager themes={[theme]} onSave={onSave} onApply={onApply} onDelete={vi.fn()} onAddAsset={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button',{name:'Editar'}));
  expect(screen.getByText('Fundo do panfleto A4')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Nome'),{target:{value:'Tema revisado'}});
  fireEvent.click(screen.getByRole('button',{name:'Salvar tema'}));
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({id:theme.id,name:'Tema revisado',revision:3}));
  expect(onApply).not.toHaveBeenCalled();
});

test('duplicar tema cria uma cópia editável sem substituir o original',()=>{
  const onSave=vi.fn();
  const theme={id:'theme-12345678',name:'Tema da loja',baseKey:'padrao',accent:'#4800bd',background:'#fffdf7',desktopArt:'',mobileArt:'',storyArt:'',revision:4};
  render(<ThemeManager themes={[theme]} onSave={onSave} onApply={vi.fn()} onDelete={vi.fn()} onAddAsset={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button',{name:'Duplicar'}));
  fireEvent.click(screen.getByRole('button',{name:'Salvar tema'}));
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({name:'Tema da loja (cópia)',revision:1}));
  expect(onSave.mock.calls[0][0].id).not.toBe(theme.id);
});
