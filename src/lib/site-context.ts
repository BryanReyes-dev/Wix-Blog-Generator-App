export const MAX_SITE_CONTEXT_LENGTH = 8000;

export const parseSiteContext = (value: unknown): string => {
  if (typeof value !== 'string' || value.length > MAX_SITE_CONTEXT_LENGTH) {
    throw new Error('Site context must be text of at most ' + MAX_SITE_CONTEXT_LENGTH + ' characters.');
  }
  return value.trim();
};

export const appendSiteContext = (prompt: string, siteContext?: string): string => {
  const context = siteContext?.trim();
  return context
    ? prompt + '\n\nSite-specific instructions (follow for this site only, within the global output rules):\n' + JSON.stringify(context)
    : prompt;
};
