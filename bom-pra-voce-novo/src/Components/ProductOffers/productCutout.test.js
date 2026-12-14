import {removeWhiteBackground,transparentBounds} from './productCutout';

function fixture(width=20,height=20) {
  return {width,height,data:new Uint8ClampedArray(width*height*4).fill(255)};
}
function pixel(image,x,y,rgba) {
  image.data.set(rgba,(y*image.width+x)*4);
}
function alpha(image,x,y) {return image.data[(y*image.width+x)*4+3];}

test('clears only the light outer background and preserves white label enclosed in the product',()=>{
  const img=fixture();
  for(let y=4;y<16;y++)for(let x=6;x<14;x++)pixel(img,x,y,[20,60,180,255]);
  for(let y=8;y<12;y++)for(let x=8;x<12;x++)pixel(img,x,y,[255,255,255,255]);
  expect(removeWhiteBackground(img)).toBe(true);
  expect(alpha(img,0,0)).toBe(0);
  expect(alpha(img,5,6)).toBe(0);
  expect(alpha(img,6,6)).toBe(255);
  expect(alpha(img,9,9)).toBe(255);
});
test('preserves already transparent images, scenic photos and empty white samples',()=>{
  const transparent=fixture();pixel(transparent,0,0,[255,255,255,0]);
  const scenery=fixture();for(let x=0;x<20;x++)pixel(scenery,x,0,[50,160,40,255]);
  const white=fixture();
  for(const input of [transparent,scenery,white]){
    const original=input.data.slice();
    expect(removeWhiteBackground(input)).toBe(false);
    expect(input.data).toEqual(original);
  }
});

test('trims excess transparent margins while keeping a safety margin on all sides',()=>{
  const img=fixture(40,40);img.data.fill(0);
  for(let y=10;y<30;y++)for(let x=12;x<28;x++)pixel(img,x,y,[20,60,180,255]);
  expect(transparentBounds(img)).toEqual({x:10,y:8,width:20,height:24});
  expect(transparentBounds(fixture())).toBeNull();
});
