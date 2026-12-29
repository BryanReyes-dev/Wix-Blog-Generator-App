import type { ArticleMedia } from "../../../../lib/article-document";
import type { MediaPlacement } from "../../../../lib/media-reference-types";
import type { GeneratedBlock, RecordingAsset } from "../../../../lib/generated-blocks";

export type GeneratedArticle = {
  blocks?: GeneratedBlock[];
  title: string;
  introduction: string;
  sections: Array<{ heading: string; body: string }>;
  conclusion: string;
  metaDescription: string;
  seoKeywords: string[];
  mediaPlacements?: MediaPlacement[];
};

export type ResearchLink = { id: string; url: string; notes: string };

export type ResearchLinkCheck = {
  id: string;
  url: string;
  status: "success" | "error";
  title?: string;
  message?: string;
};

export type ResearchSource = {
  id: string;
  title: string;
  url: string;
  publisher: string;
  retrievedAt: string;
  excerpt: string;
  userNotes?: string;
};

export type MediaFrame = { label: string; dataUrl: string };

export type MediaReference = {
  id: string;
  name: string;
  kind: "image" | "video" | "audio";
  notes: string;
  frames: MediaFrame[];
  originalBytes: number;
  articleMedia?: ArticleMedia;
  recording?: Omit<RecordingAsset, "referenceId">;
};

export type MemberIdentity = { memberId: string; displayName: string };
export type Theme = "dark" | "light";

export type Preferences = {
  theme: Theme;
  topic: string;
  audience: string;
  tone: string;
  instructions: string;
  keywords: string;
  researchLinks: Array<{ url: string; notes: string }>;
};

export type ApiError = { error?: string };
export type ApiSuccess<T> = T & { error?: never };
export type StatusKind = "info" | "error" | "success";
export type WorkflowStatus = { message: string; kind: StatusKind };

export type ReviewData = {
  article: GeneratedArticle;
  sources: ResearchSource[];
  generatedBy: string;
  mediaAssets: Array<{ referenceId: string; media: ArticleMedia }>;
  recordings?: RecordingAsset[];
};
