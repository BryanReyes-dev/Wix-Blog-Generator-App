import type { APIRoute } from "astro";
import { draftPosts } from "@wix/blog";
import { auth } from "@wix/essentials";
import { handleApiError, jsonResponse, requireApprovedSiteMember } from "../../../../lib/server/access-control";

export const GET: APIRoute = async ({ params }) => {
  try {
    const member = await requireApprovedSiteMember();
    const id = params.draftId ?? "";
    if (!/^[a-zA-Z0-9-]{1,38}$/.test(id)) return jsonResponse({ error: "Invalid draft ID." }, 400);
    const getDraft = auth.elevate(draftPosts.getDraftPost);
    const result = await getDraft(id, { fieldsets: ["RICH_CONTENT"] });
    const draft = result.draftPost;
    if (!draft || draft.memberId !== member.memberId || draft.status !== "UNPUBLISHED") {
      return jsonResponse({ error: "Draft preview unavailable." }, 404);
    }
    return jsonResponse({ title: draft.title ?? "", nodes: draft.richContent?.nodes ?? [] });
  } catch (error) {
    return handleApiError(error);
  }
};
