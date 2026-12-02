import { developmentModeEnabled } from './authStorage';

let authorizedUntil = 0;

export const developmentWritesStatus = () => ({ enabled: developmentModeEnabled(), authorized: Date.now() < authorizedUntil });
export function authorizeDevelopmentWrites() { authorizedUntil = Date.now() + 60 * 60 * 1000; }
export function revokeDevelopmentWrites() { authorizedUntil = 0; }

const readActions = {
  'product-showcase': new Set(['list', 'product_list', 'draft_list', 'image-status']),
  'promotion-admin': new Set(['list', 'social_list']),
  'rh-applications': new Set(['list', 'download']),
};
export function isServerWrite(path, options) {
  if ((options.method || 'GET').toUpperCase() === 'GET') return false;
  const service = path.split('/').pop();
  let action;
  try { action = options.body instanceof FormData ? options.body.get('action') : JSON.parse(options.body).action; }
  catch { return true; }
  return !readActions[service]?.has(action);
}
export const developmentWriteAllowed = () => !developmentModeEnabled() || Date.now() < authorizedUntil;
