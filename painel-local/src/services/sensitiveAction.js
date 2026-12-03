let handler = null;
const publicationPermits = new WeakMap();

export function registerSensitiveActionHandler(nextHandler) {
  handler = nextHandler;
  return () => { if (handler === nextHandler) handler = null; };
}

export async function requireSensitiveAction(reason) {
  if (!handler) throw new Error("A confirmação de segurança não está disponível.");
  return handler(reason);
}

export async function requirePublicationPermit(campaignId) {
  if (!await requireSensitiveAction('publicar a campanha no site')) return null;
  const permit = Object.freeze({});
  publicationPermits.set(permit, { campaignId, expiresAt: Date.now() + 15 * 60 * 1000 });
  return permit;
}

export function publicationPermitValid(permit, campaignId) {
  const details = permit && publicationPermits.get(permit);
  return Boolean(details && (!campaignId || details.campaignId === campaignId) && Date.now() < details.expiresAt);
}

export function revokePublicationPermit(permit) {
  if (permit) publicationPermits.delete(permit);
}
