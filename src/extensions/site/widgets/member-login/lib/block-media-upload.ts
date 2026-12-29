import { apiFetch } from "../../../../../lib/client/api";
import { getMediaFileInfo, getMediaFileMaxBytes } from "../../../../../lib/media-file-types";
import { uploadFileToWix, type WixUploadTarget } from "../../../../../lib/media-upload";
import type { RecordingAsset } from "../../../../../lib/generated-blocks";

const videoDimensions = (file: File): Promise<{ width: number; height: number; durationSeconds: number }> =>
  new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const finish = () => { video.removeAttribute("src"); video.load(); URL.revokeObjectURL(url); };
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const result = { width: video.videoWidth, height: video.videoHeight, durationSeconds: Number.isFinite(video.duration) ? video.duration : 0 };
      finish();
      if (!result.width || !result.height || result.width > 20000 || result.height > 20000) reject(new Error("Unsupported video dimensions."));
      else resolve(result);
    };
    video.onerror = () => { finish(); reject(new Error("This browser cannot read the video. Try MP4 or WebM.")); };
    video.src = url;
  });

export const uploadBlockRecording = async (file: File, kind: "video" | "audio", progress: (message: string) => void): Promise<Omit<RecordingAsset, "referenceId" | "kind">> => {
  const info = getMediaFileInfo(file.name);
  if (!info || info.kind !== kind || file.size <= 0 || file.size > getMediaFileMaxBytes(file.name, kind)) {
    throw new Error("Choose a supported " + kind + " file within the Wix size limit.");
  }
  const dimensions = kind === "video" ? await videoDimensions(file) : {};
  progress("Preparing upload…");
  const response = await apiFetch("/api/workflow/media-upload-url", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileName: file.name, sizeBytes: file.size }),
  });
  const target = await response.json() as WixUploadTarget & { error?: string; mimeType?: string };
  if (!response.ok || !target.uploadUrl || target.mimeType !== info.mimeType) {
    throw new Error(target.error || "Wix could not prepare the upload.");
  }
  progress("Uploading 0%…");
  const uploaded = await uploadFileToWix(file, info.mimeType, target, { referenceId: "", kind, ...dimensions },
    (percent) => progress("Uploading " + percent + "%…"));
  return { id: uploaded.videoMediaId ?? uploaded.fileId, url: uploaded.fileUrl, name: file.name, ...dimensions };
};
