import type { APIRoute } from 'astro';
import { handleApiError, jsonResponse, requireWorkflowAdministrator } from '../../../lib/server/access-control';
import { loadSiteContext, saveSiteContext } from '../../../lib/server/site-settings';
import { parseSiteContext } from '../../../lib/site-context';

export const GET: APIRoute = async () => {
  try {
    await requireWorkflowAdministrator();
    return jsonResponse({ siteContext: await loadSiteContext() });
  } catch (error) {
    return handleApiError(error);
  }
};

export const PUT: APIRoute = async ({ request }) => {
  try {
    await requireWorkflowAdministrator();
    let siteContext: string;
    try {
      const body = await request.json() as { siteContext?: unknown } | null;
      siteContext = parseSiteContext(body?.siteContext);
    } catch (error) {
      return jsonResponse({ error: error instanceof SyntaxError ? 'Send a valid JSON request body.' :
        error instanceof Error ? error.message : 'Invalid site context.' }, 400);
    }
    return jsonResponse({ siteContext: await saveSiteContext(siteContext) });
  } catch (error) {
    return handleApiError(error);
  }
};
