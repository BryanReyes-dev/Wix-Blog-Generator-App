import { useState } from "react";

type Props<T> = {
  label: string;
  accept: string;
  name?: string;
  url?: string;
  kind?: "image" | "video" | "audio";
  upload: (file: File, progress: (message: string) => void) => Promise<T>;
  onUploaded: (media: T) => void;
  onRemove?: () => void;
};

const BlockMediaField = <T,>({ label, accept, name, url, kind = "image", upload, onUploaded, onRemove }: Props<T>) => {
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const percent = /Uploading (\d+)%/.exec(progress)?.[1];
  const chooseFile = async (file?: File) => {
    if (!file) return;
    setError("");
    setSuccess(false);
    setProgress("Preparing upload…");
    try {
      const media = await upload(file, setProgress);
      onUploaded(media);
      setSuccess(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The upload failed.");
    } finally {
      setProgress("");
    }
  };
  return <div className="grid gap-2 rounded-lg border border-[var(--border)] p-3">
    <span className="text-xs font-semibold">{label}</span>
    {url && kind === "image" && <img src={url} alt={name || label} className="max-h-48 w-full object-contain"/>}
    {url && kind === "video" && <video src={url} controls className="max-h-48 w-full"/>}
    {url && kind === "audio" && <audio src={url} controls/>}
    {name && <span className="break-all text-xs">{name}</span>}
    <label className="cursor-pointer text-xs font-semibold text-[var(--accent)]">
      {name ? "Replace file" : "Choose file"}
      <input type="file" accept={accept} disabled={Boolean(progress)} className="mt-1 block max-w-full text-xs"
        onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void chooseFile(file); }}/>
    </label>
    {progress && <div role="status" className="grid gap-1 text-xs"><progress aria-label={label + " upload progress"} max={100} value={percent === undefined ? undefined : Number(percent)}/>{progress}</div>}
    {error && <p role="alert" className="m-0 text-xs text-red-600">{error}</p>}
    {success && !error && <p role="status" className="m-0 text-xs text-green-700">Upload complete.</p>}
    {onRemove && name && <button type="button" title="Remove file from block" disabled={Boolean(progress)} onClick={() => { setSuccess(false); onRemove(); }} className="justify-self-start text-xs underline">Remove file</button>}
  </div>;
};

export default BlockMediaField;
