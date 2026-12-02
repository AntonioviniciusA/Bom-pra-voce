import {campaignPreview,campaignProduct} from './model';

test('campaign image replaces only the campaign snapshot, leaving the catalog untouched',()=>{
  const product={id:'product-1',name:'Produto',image:'catalog.webp',imageApproved:true,revision:2};
  const item={id:'offer-1',productId:product.id,imageOverride:{image:'campaign.webp',imageApproved:true,imageRevision:'campaign-1'}};
  const preview=campaignPreview({items:[item]},[product]);
  expect(preview.items[0].product.image).toBe('campaign.webp');
  expect(preview.items[0].product.imageRevision).toBe('campaign-1');
  expect(campaignProduct({id:'offer-2'},product).image).toBe('catalog.webp');
  expect(product.image).toBe('catalog.webp');
});
