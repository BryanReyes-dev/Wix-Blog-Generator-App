import { useEffect, useState } from "react";
import { RicosPreview } from "./RicosPreview";
import { parseStoredPreview, previewContentMessage, previewReadyMessage, previewStorageKey, type StoredPreview } from "../lib/preview-storage";

export const DraftReadingPreview = () => {
  const [draft, setDraft] = useState<StoredPreview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) { setLoading(false); return; }
    const key = previewStorageKey(id);
    let hasSnapshot = false;
    try {
      const cached = localStorage.getItem(key);
      const snapshot = cached ? parseStoredPreview(cached) : null;
      if (snapshot) { setDraft(snapshot); setLoading(false); hasSnapshot = true; }
    } catch { /* Browser storage may be unavailable. */ }

    const receiveStorage = (event: StorageEvent) => {
      if (event.key !== key || !event.newValue) return;
      const snapshot = parseStoredPreview(event.newValue);
      if (snapshot) setDraft(snapshot);
    };
    window.addEventListener("storage", receiveStorage);
    const opener = window.opener;
    if (!opener) {
      setLoading(false);
      return () => window.removeEventListener("storage", receiveStorage);
    }
    const receiveContent = (event: MessageEvent) => {
      if (event.source !== opener || event.data?.type !== previewContentMessage || event.data?.id !== id
        || typeof event.data?.snapshot !== "string") return;
      const snapshot = parseStoredPreview(event.data.snapshot);
      if (snapshot) {
        try { localStorage.setItem(key, event.data.snapshot); } catch { /* Render the received snapshot. */ }
        setDraft(snapshot);
      }
      setLoading(false);
      window.clearTimeout(timeout);
    };
    window.addEventListener("message", receiveContent);
    opener.postMessage({ type: previewReadyMessage, id }, "*");
    const timeout = window.setTimeout(() => {
      setLoading(false);
    }, hasSnapshot ? 0 : 10000);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("message", receiveContent);
      window.removeEventListener("storage", receiveStorage);
    };
  }, []);

  if (loading) return <p role="status">Loading article preview…</p>;
  if (!draft) return <p role="status">Preview unavailable. Open a new preview from the Editorial Workspace.</p>;
  return <article className="reading-preview" style={{ color: draft.appearance?.bodyColor, fontFamily: draft.appearance?.bodyFontFamily }}>
    <h1 style={{ color: draft.appearance?.headingColor, fontFamily: draft.appearance?.headingFontFamily,
      fontSize: draft.appearance ? Math.min(42, draft.appearance.headingFontSize + 8) : undefined }}>{draft.title || "Your article title"}</h1>
    {draft.metaDescription && <p className="reading-description">{draft.metaDescription}</p>}
    <RicosPreview content={draft.richContent}/>
  </article>;
};
