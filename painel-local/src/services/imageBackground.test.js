import {expect,test} from 'vitest';
import {removeConnectedBackground} from './imageBackground';

test('removes only border-connected background and preserves an enclosed product color',()=>{
  const width=5,height=5,data=new Uint8ClampedArray(width*height*4);
  for(let pixel=0;pixel<width*height;pixel++){const offset=pixel*4;data.set([255,255,255,255],offset);}
  for(let y=1;y<=3;y++)for(let x=1;x<=3;x++)data.set([150,20,30,255],(y*width+x)*4);
  data.set([255,255,255,255],(2*width+2)*4);
  const output=removeConnectedBackground({width,height,data});
  expect(output.data[3]).toBe(0);
  expect(output.data[(2*width+2)*4+3]).toBe(255);
  expect(output.data[(2*width+1)*4+3]).toBe(255);
  expect(data[3]).toBe(255);
});
