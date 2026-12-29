export type WixDraftFields = {
  title: string;
  memberId: string;
  metaDescription: string;
  seoSlug?: string;
  featured: boolean;
  hashtags: string[];
  seoKeywords: string[];
};

export function createWixDraftPayload<T>(fields: WixDraftFields, richContent: T) {
  return {
    title: fields.title,
    memberId: fields.memberId,
    excerpt: fields.metaDescription,
    ...(fields.seoSlug ? { seoSlug: fields.seoSlug } : {}),
    featured: fields.featured,
    hashtags: fields.hashtags,
    richContent,
    seoData: {
      settings: {
        keywords: fields.seoKeywords.map((term, index) => ({ term, isMain: index === 0 })),
      },
      tags: [{ type: 'meta', props: { name: 'description', content: fields.metaDescription } }],
    },
  };
}
