import { formatBytes } from "../lib/media-reference";
import { Button, Card, Textarea } from "./ui";
import type { MediaReference } from "../types";

type Props = {
  reference: MediaReference;
  onNoteChange: (id: string, value: string) => void;
  onRemove: (id: string) => void;
};

const MediaReferenceCard = ({ reference, onNoteChange, onRemove }: Props) => {
  return (
    <Card className="min-w-0">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-3 sm:grid-cols-[82px_minmax(0,1fr)_auto]">
        {reference.frames[0] ? <img
          src={reference.frames[0]?.dataUrl ?? ""}
          alt={reference.name + " preview"}
          className="col-span-2 h-28 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] object-cover sm:col-span-1 sm:h-[72px] sm:w-[82px]"
        /> : <span className="text-xs">Audio</span>}
        <div className="grid min-w-0 gap-2 sm:col-span-1">
          <div className="grid min-w-0 gap-1">
            <strong className="break-words text-[13px] text-[var(--text)]">{reference.name}</strong>
            <small className="break-words text-xs leading-5 text-[var(--text-soft)]">
              {(reference.kind === "video"
                ? "Video · " + reference.frames.length + " sampled frames · uploaded for article placement"
                : reference.kind === "audio" ? "Audio · uploaded for article placement" : "Image · Original uploaded to Wix Media Manager for article placement") +
                " · " + formatBytes(reference.originalBytes)}
            </small>
          </div>
          <Textarea
            rows={2}
            maxLength={500}
            aria-label={"Context for " + reference.name}
            placeholder="Optional context for the model (up to 500 characters)"
            value={reference.notes}
            onChange={(event) => onNoteChange(reference.id, event.target.value)}
            className="min-h-16"
          />
        </div>
        <Button
          variant="icon"
          size="icon"
          aria-label={"Remove file " + reference.name}
          title="Remove file"
          className="col-start-2 row-start-1 sm:col-start-3 sm:row-start-1"
          onClick={() => onRemove(reference.id)}
        >
          ×
        </Button>
      </div>
    </Card>
  );
};

export default MediaReferenceCard;
