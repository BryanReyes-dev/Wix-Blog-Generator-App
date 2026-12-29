import type { HTMLData } from "@wix/auto_sdk_blog_draft-posts";

export const htmlPreviewFrame = (data?: HTMLData) => {
  const dimension = (value: string | null | undefined, fallback: number) =>
    Math.max(1, Number.parseInt(value ?? "", 10) || fallback);
  return {
    srcDoc: data?.html || undefined,
    src: data?.html ? undefined : data?.url || undefined,
    width: dimension(data?.containerData?.width?.custom, 600),
    height: dimension(data?.containerData?.height?.custom, 300),
  };
};
