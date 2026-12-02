import React from 'react';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,expect,test,vi} from 'vitest';
import ImageLibraryEditor from './ImageLibraryEditor';

afterEach(cleanup);

test('requires review and keeps catalog update opt-in',async()=>{
  const onApply=vi.fn(),onClose=vi.fn();
  render(<ImageLibraryEditor assets={[{id:'asset',name:'Foto original',image:'data:image/png;base64,AAAA',imageRevision:'v1'}]} onAdd={vi.fn()} onApply={onApply} onClose={onClose} allowCatalogUpdate/>);
  fireEvent.click(screen.getByRole('button',{name:'Aplicar imagem revisada'}));
  expect(onApply).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Origem e licença da imagem'),{target:{value:'Foto própria'}});
  fireEvent.click(screen.getByLabelText('Tenho autorização de uso desta imagem'));
  fireEvent.click(screen.getByLabelText('Revisei a imagem, as bordas e a embalagem'));
  fireEvent.click(screen.getByRole('button',{name:'Aplicar imagem revisada'}));
  await waitFor(()=>expect(onApply).toHaveBeenCalledWith(expect.objectContaining({imageSource:'Foto própria',imageApproved:true,imageAuthorized:true}),false));
  expect(onClose).toHaveBeenCalled();
});
