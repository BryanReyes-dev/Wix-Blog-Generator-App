import { useRef, useState } from "react";
import {
  MAX_IMAGE_BYTES,
  MAX_MEDIA_FILES,
  MAX_MEDIA_REFERENCE_CHARS,
  MAX_VIDEO_BYTES,
  MAX_VISUAL_FRAMES,
} from "../lib/constants";
import { getMediaKind, imageReference, videoReferenceFrames } from "../lib/media-reference";
import { makeId } from "../lib/ids";
import { uploadOriginalImage } from "../lib/article-media-upload";
import { uploadBlockRecording } from "../lib/block-media-upload";
import type { MediaReference, StatusKind } from "../types";

type ReportStatus = (message: string, kind?: StatusKind) => void;

function countFrames(references: MediaReference[]): number {
  return references.reduce((total, reference) => total + reference.frames.length, 0);
}

function countEncodedChars(references: MediaReference[]): number {
  return references.reduce(
    (total, reference) => total + reference.frames.reduce((frameTotal, frame) => frameTotal + frame.dataUrl.length, 0),
    0,
  );
}

export const useVisualReferences = (reportStatus: ReportStatus) => {
  const [mediaReferences, setMediaReferences] = useState<MediaReference[]>([]);
  const [isPreparingMedia, setIsPreparingMedia] = useState(false);
  const referencesRef = useRef<MediaReference[]>([]);
  const preparingCountRef = useRef(0);

  const commitReferences = (updater: (current: MediaReference[]) => MediaReference[]) => {
    setMediaReferences((current) => {
      const next = updater(current);
      referencesRef.current = next;
      return next;
    });
  };

  const addFiles = async (files: File[]) => {
    if (files.length === 0) return;

    preparingCountRef.current += 1;
    setIsPreparingMedia(true);

    try {
      for (const file of files) {
        const snapshot = referencesRef.current;
        if (snapshot.length >= MAX_MEDIA_FILES) {
          reportStatus(
            "Attach up to " + MAX_MEDIA_FILES + " reference files. Remove a file before adding another.",
            "error",
          );
          break;
        }

        const kind = getMediaKind(file);
        if (!kind) {
          reportStatus(
            "Unsupported file type for " + file.name + ". Choose an image, video, or audio file.",
            "error",
          );
          continue;
        }

        const sizeLimit = kind === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
        if (file.size <= 0 || file.size > sizeLimit) {
          reportStatus(
            file.name + " is empty or too large. Images can be up to 20 MB, and videos or audio up to 100 MB.",
            "error",
          );
          continue;
        }

        const remainingFrames = MAX_VISUAL_FRAMES - countFrames(snapshot);
        if (remainingFrames <= 0) {
          reportStatus(
            "You can attach up to " + MAX_VISUAL_FRAMES + " visual frames. Remove a reference to make room.",
            "error",
          );
          break;
        }

        try {
          reportStatus("Preparing " + file.name + " for visual analysis…");
          const frames = kind === "image"
            ? [await imageReference(file)]
            : kind === "video" ? await videoReferenceFrames(file, remainingFrames) : [];
          const incomingEncodedChars = frames.reduce((total, frame) => total + frame.dataUrl.length, 0);

          if (countEncodedChars(referencesRef.current) + incomingEncodedChars > MAX_MEDIA_REFERENCE_CHARS) {
            reportStatus("Reference images are too large together. Remove a file or use smaller files.", "error");
            continue;
          }

          const articleMedia = kind === "image"
            ? await (async () => {
                reportStatus("Uploading the original " + file.name + " to Wix Media Manager…");
                return uploadOriginalImage(file);
              })()
            : undefined;
          const recording = kind === "video" || kind === "audio"
            ? { ...await uploadBlockRecording(file, kind, (message) => reportStatus(message)), kind }
            : undefined;

          const newReference: MediaReference = {
            id: makeId(),
            name: file.name.slice(0, 160),
            kind,
            notes: "",
            frames,
            originalBytes: file.size,
            ...(articleMedia ? { articleMedia } : {}),
            ...(recording ? { recording } : {}),
          };

          if (referencesRef.current.length >= MAX_MEDIA_FILES) {
            reportStatus(
              "Attach up to " + MAX_MEDIA_FILES + " reference files. Remove a file before adding another.",
              "error",
            );
            break;
          }

          referencesRef.current = [...referencesRef.current, newReference];
          commitReferences((current) =>
            current.length >= MAX_MEDIA_FILES ? current : [...current, newReference],
          );

          reportStatus(
            kind === "image"
              ? "Attached " + file.name + ". The original image is ready to be embedded in the Wix Blog article."
              : "Attached " + file.name + " for article placement.",
            "success",
          );
        } catch (error) {
          reportStatus(
            error instanceof Error ? error.message : "Could not read " + file.name + ".",
            "error",
          );
        }
      }
    } finally {
      preparingCountRef.current = Math.max(0, preparingCountRef.current - 1);
      if (preparingCountRef.current === 0) {
        setIsPreparingMedia(false);
      }
    }
  };

  const updateNote = (id: string, notes: string) => {
    commitReferences((current) =>
      current.map((reference) => (reference.id === id ? { ...reference, notes } : reference)),
    );
  };

  const removeReference = (id: string) => {
    commitReferences((current) => current.filter((reference) => reference.id !== id));
  };

  return {
    mediaReferences,
    isPreparingMedia,
    addFiles,
    updateNote,
    removeReference,
  };
};
