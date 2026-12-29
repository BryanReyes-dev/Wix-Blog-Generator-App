import { previewContentMessage, previewReadyMessage, previewStorageKey, type StoredPreview } from "../../../../../lib/preview-storage";

export const openPreview = (previewUrl: string, snapshot: StoredPreview) => {
  const id = crypto.randomUUID();
  const url = new URL(previewUrl, window.location.href);
  url.searchParams.set("id", id);
  const serialized = JSON.stringify(snapshot);
  localStorage.setItem(previewStorageKey(id), serialized);

  if (url.origin === window.location.origin) {
    window.open(url.href, "_blank", "noopener,noreferrer");
    return {
      update: (next: StoredPreview) => localStorage.setItem(previewStorageKey(id), JSON.stringify(next)),
      dispose: () => {},
    };
  }

  // The Wix widget and app can be on different origins. Transfer the snapshot
  // to the opened preview so it can store it under its own origin.
  const popup = window.open(url.href, "_blank");
  if (!popup) {
    localStorage.removeItem(previewStorageKey(id));
    throw new Error("Allow pop-ups to open the article preview.");
  }
  let latest = serialized;
  let ready = false;
  const receiveReady = (event: MessageEvent) => {
    if (event.origin !== url.origin || event.source !== popup || event.data?.type !== previewReadyMessage || event.data?.id !== id) return;
    ready = true;
    popup.postMessage({ type: previewContentMessage, id, snapshot: latest }, url.origin);
  };
  window.addEventListener("message", receiveReady);
  return {
    update: (next: StoredPreview) => {
      if (popup.closed) {
        window.removeEventListener("message", receiveReady);
        return;
      }
      latest = JSON.stringify(next);
      if (ready) popup.postMessage({ type: previewContentMessage, id, snapshot: latest }, url.origin);
    },
    dispose: () => window.removeEventListener("message", receiveReady),
  };
};
