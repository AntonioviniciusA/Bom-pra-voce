import React from 'react';
import {afterEach,expect,test,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import ProductPreview from './ProductPreview';

vi.mock('../../bom-pra-voce-novo/src/Components/ProductOffers/ProductOffers',()=>({default:()=>null}));
afterEach(cleanup);

test('shows a real mobile viewport with reachable device controls',()=>{
 render(<ProductPreview campaign={{id:'draft',items:[]}}/>);
 const frame=screen.getByTitle('Vitrine de produtos no site');
 expect(frame.style.width).toBe('1280px');
 fireEvent.click(screen.getByRole('button',{name:'Celular'}));
 expect(frame.style.width).toBe('390px');
 expect(frame.style.height).toBe('844px');
 expect(screen.getByRole('button',{name:'Celular'}).getAttribute('aria-pressed')).toBe('true');
 expect(screen.getByText(/Prévia do site · celular 390 × 844/)).toBeTruthy();
});
