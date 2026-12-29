import { useRef, type ChangeEvent, type FormEvent } from "react";
import { MAX_MEDIA_FILES, MAX_RESEARCH_LINKS } from "../lib/constants";
import type { MediaReference, ResearchLink, ResearchLinkCheck } from "../types";
import { Button, Card, Input, Textarea } from "./ui";
import FormField from "./FormField";
import MediaReferenceCard from "./MediaReferenceCard";
import ResearchLinkCard from "./ResearchLinkCard";
import SectionHeading from "./SectionHeading";

type Props = {
  topic: string;
  onTopicChange: (value: string) => void;
  audience: string;
  onAudienceChange: (value: string) => void;
  tone: string;
  onToneChange: (value: string) => void;
  instructions: string;
  onInstructionsChange: (value: string) => void;
  keywords: string;
  onKeywordsChange: (value: string) => void;
  researchLinks: ResearchLink[];
  researchLinkResults: ResearchLinkCheck[];
  onResearchLinkChange: (id: string, field: "url" | "notes", value: string) => void;
  onAddResearchLink: () => void;
  onRemoveResearchLink: (id: string) => void;
  mediaReferences: MediaReference[];
  onMediaFilesChange: (files: File[]) => Promise<void>;
  onMediaReferenceNoteChange: (id: string, notes: string) => void;
  onRemoveMediaReference: (id: string) => void;
  isPreparingMedia: boolean;
  isGenerating: boolean;
  onGenerate: (event: FormEvent<HTMLFormElement>) => void;
};

export default function ArticleBriefForm({
  topic,
  onTopicChange,
  audience,
  onAudienceChange,
  tone,
  onToneChange,
  instructions,
  onInstructionsChange,
  keywords,
  onKeywordsChange,
  researchLinks,
  researchLinkResults,
  onResearchLinkChange,
  onAddResearchLink,
  onRemoveResearchLink,
  mediaReferences,
  onMediaFilesChange,
  onMediaReferenceNoteChange,
  onRemoveMediaReference,
  isPreparingMedia,
  isGenerating,
  onGenerate,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length > 0) void onMediaFilesChange(files);
  };

  return (
    <div className="grid w-full min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(230px,0.28fr)]">
      <Card className="min-w-0">
        <SectionHeading
          title="Article brief"
          description="Text preferences are saved for this member in this browser."
        />

        <form onSubmit={onGenerate} className="grid min-w-0 gap-4">
          <FormField id="blog-topic" label="Topic or working title" required>
            <Input
              id="blog-topic"
              name="topic"
              type="text"
              maxLength={200}
              required
              placeholder="Topic or working title"
              value={topic}
              onChange={(event) => onTopicChange(event.target.value)}
            />
          </FormField>

          <FormField id="blog-audience" label="Target audience" required>
            <Input
              id="blog-audience"
              name="audience"
              type="text"
              maxLength={300}
              required
              placeholder="Who should this article help?"
              value={audience}
              onChange={(event) => onAudienceChange(event.target.value)}
            />
          </FormField>

          <FormField id="blog-tone" label="Writing tone" required>
            <Input
              id="blog-tone"
              name="tone"
              type="text"
              maxLength={120}
              required
              placeholder="For example: warm, practical, and confident"
              value={tone}
              onChange={(event) => onToneChange(event.target.value)}
            />
          </FormField>

          <FormField id="blog-instructions" label="Main points or instructions" required>
            <Textarea
              id="blog-instructions"
              name="instructions"
              rows={5}
              maxLength={3000}
              required
              placeholder="Include the points, examples, or instructions the article should cover."
              value={instructions}
              onChange={(event) => onInstructionsChange(event.target.value)}
            />
          </FormField>

          <FormField id="blog-keywords" label="Optional SEO keywords" hint="Up to five suggested keywords.">
            <Input
              id="blog-keywords"
              name="keywords"
              type="text"
              maxLength={400}
              placeholder="Separate keywords with commas"
              value={keywords}
              onChange={(event) => onKeywordsChange(event.target.value)}
            />
          </FormField>

          <div className="grid min-w-0 gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[13px] font-semibold leading-5 text-[var(--text)]">Research links</span>
              <Button
                variant="soft"
                type="button"
                aria-label="Add a research link"
                title={researchLinks.length >= MAX_RESEARCH_LINKS
                  ? "You can add up to five research links"
                  : "Add another research link"}
                disabled={researchLinks.length >= MAX_RESEARCH_LINKS}
                onClick={onAddResearchLink}
              >
                + Add link
              </Button>
            </div>
            <small className="break-words text-xs leading-5 text-[var(--text-soft)]">
              Add up to five public pages. Add a focus note to guide the article.
            </small>
            <div className="grid min-w-0 gap-3">
              {researchLinks.length === 0 ? (
                <p className="m-0 rounded-xl border border-dashed border-[var(--border-strong)] p-3 text-sm leading-6 text-[var(--text-soft)]">
                  No research links added yet. Select “+ Add link” to start.
                </p>
              ) : researchLinks.map((link, index) => (
                <ResearchLinkCard
                  key={link.id}
                  link={link}
                  index={index}
                  check={researchLinkResults.find((result) => result.id === link.id && result.url === link.url.trim())}
                  onChange={onResearchLinkChange}
                  onRemove={onRemoveResearchLink}
                />
              ))}
            </div>
          </div>

          <div className="grid min-w-0 gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[13px] font-semibold leading-5 text-[var(--text)]">Visual reference files</span>
              <Button
                variant="soft"
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isPreparingMedia || mediaReferences.length >= MAX_MEDIA_FILES}
                aria-label="Add media reference files"
                title="Choose media reference files"
              >
                {isPreparingMedia ? "Preparing…" : "+ Add files"}
              </Button>
            </div>
            <small className="break-words text-xs leading-5 text-[var(--text-soft)]">
              Add up to four JPG, PNG, WebP, GIF, MP4, MOV, WebM, or audio files. Images and video frames guide generation. Audio is not analyzed. Uploaded media can be placed in the article.
            </small>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.mov,.webm,.mp3,.wav,.m4a,.aac,.flac,image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm,audio/*"
              aria-label="Choose images, videos, or audio"
              onChange={handleFilesChange}
              className="sr-only"
              tabIndex={-1}
            />
            <div className="grid min-w-0 gap-3">
              {mediaReferences.length === 0 ? (
                <p className="m-0 rounded-xl border border-dashed border-[var(--border-strong)] p-3 text-sm leading-6 text-[var(--text-soft)]">
                  No reference files attached.
                </p>
              ) : mediaReferences.map((reference) => (
                <MediaReferenceCard
                  key={reference.id}
                  reference={reference}
                  onNoteChange={onMediaReferenceNoteChange}
                  onRemove={onRemoveMediaReference}
                />
              ))}
            </div>
          </div>

          <Button variant="primary" type="submit" title="Generate an editable article" disabled={isGenerating || isPreparingMedia} className="w-full sm:w-fit">
            {isGenerating ? "Generating…" : "Generate article"}
          </Button>
        </form>
      </Card>

      <Card className="min-w-0">
        <SectionHeading title="Workflow tips" />
        <ul className="m-0 grid list-disc gap-3 pl-5 text-[13px] leading-6 text-[var(--text-muted)]">
          <li>Add a short focus note to a link when you want one specific fact or angle emphasized.</li>
          <li>Images and video frames guide generation. Audio content is not analyzed.</li>
          <li>Media selections reset when you leave. Uploaded files may remain in Wix Media Manager.</li>
          <li>Generation does not create a post. You decide when to save an unpublished draft.</li>
        </ul>
      </Card>
    </div>
  );
}
