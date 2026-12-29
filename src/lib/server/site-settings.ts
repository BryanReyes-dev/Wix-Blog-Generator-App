import { items } from '@wix/data';
import { auth } from '@wix/essentials';
import { parseSiteContext } from '../site-context';
import { collectionIdSuffix } from '../../extensions/backend/data-collections/site-settings';

const SITE_SETTINGS_COLLECTION_ID = '@bg478806/blog-generator/' + collectionIdSuffix;
const SITE_SETTINGS_ID = 'site-context';

const isMissingCollection = (error: unknown): boolean => {
  const pending: unknown[] = [error];
  const seen = new Set<object>();
  while (pending.length) {
    const current = pending.pop();
    if (!current || typeof current !== 'object' || seen.has(current)) continue;
    seen.add(current);
    const record = current as Record<string, unknown>;
    if (record.code === 'WDE0025' ||
      (typeof record.message === 'string' && /\bWDE0025\b/.test(record.message))) return true;
    pending.push(record.cause, record.details, record.applicationError);
  }
  return false;
};

export const loadSiteContext = async (): Promise<string> => {
  const query = auth.elevate(items.query);
  try {
    const result = await query(SITE_SETTINGS_COLLECTION_ID, {
      filter: { _id: { $eq: SITE_SETTINGS_ID } },
      paging: { limit: 1, offset: 0 },
    }, { consistentRead: true }) as unknown as { items?: Array<{ siteContext?: unknown }> };
    if (!Array.isArray(result.items)) throw new Error('Wix Data returned an unexpected site settings response.');
    const value = result.items[0]?.siteContext;
    return value === undefined || value === null ? '' : parseSiteContext(value);
  } catch (error) {
    if (isMissingCollection(error)) return '';
    throw error;
  }
};

export const saveSiteContext = async (value: unknown): Promise<string> => {
  const siteContext = parseSiteContext(value);
  await items.save(SITE_SETTINGS_COLLECTION_ID, { _id: SITE_SETTINGS_ID, settingsName: 'Site context', siteContext });
  return siteContext;
};
