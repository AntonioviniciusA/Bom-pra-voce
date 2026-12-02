import {expect,test} from 'vitest';
import {isServerWrite} from './developmentWrites';

test('reads remain available while mutations require authorization',()=>{
  const call=action=>({method:'POST',body:JSON.stringify({action})});
  expect(isServerWrite('/functions/v1/product-showcase',call('draft_list'))).toBe(false);
  expect(isServerWrite('/functions/v1/product-showcase',call('draft_save'))).toBe(true);
  expect(isServerWrite('/functions/v1/product-showcase',call('publish'))).toBe(true);
  expect(isServerWrite('/functions/v1/promotion-admin',call('list'))).toBe(false);
  expect(isServerWrite('/functions/v1/promotion-admin',call('update'))).toBe(true);
  expect(isServerWrite('/functions/v1/rh-applications',call('download'))).toBe(false);
});
