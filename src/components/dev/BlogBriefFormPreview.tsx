import { useState, type FormEvent } from 'react';
import ArticleBriefForm from '../../extensions/site/widgets/member-login/components/ArticleBriefForm';
import StatusBanner from '../../extensions/site/widgets/member-login/components/StatusBanner';
import { useArticlePreferences } from '../../extensions/site/widgets/member-login/hooks/useArticlePreferences';
import { useVisualReferences } from '../../extensions/site/widgets/member-login/hooks/useVisualReferences';
import { cx, themeTokens } from '../../extensions/site/widgets/member-login/lib/styles';
import type { StatusKind } from '../../extensions/site/widgets/member-login/types';
import '../../styles/tailwind.css';

export default function BlogBriefFormPreview() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [status, setStatus] = useState<{ message: string; kind: StatusKind }>({
    message: '',
    kind: 'info',
  });

  const reportStatus = (message: string, kind: StatusKind = 'info') => {
    setStatus({ message, kind });
  };

  const preferences = useArticlePreferences('dev-preview-member');
  const visualReferences = useVisualReferences(reportStatus);

  const handleGenerate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    setIsGenerating(true);
    reportStatus(
      `Preview received: "${preferences.topic}". No AI request was sent.`,
      'success',
    );
    setIsGenerating(false);
  };

  return (
    <div
      className={cx(
        'tw-widget box-border w-full min-w-0 bg-[#0a0d13] p-3 font-sans text-[#f1f5fb] sm:p-4',
        themeTokens('light'),
      )}
    >
      <main className="mx-auto grid max-w-4xl gap-4">
        <header>
          <h1 className="m-0 text-lg font-bold">Blog brief form preview</h1>
          <p className="m-0 mt-1 text-sm text-[var(--muted)]">
            Canonical ArticleBriefForm mounted with local mock state. Submitting only displays a preview message.
          </p>
        </header>
        {status.message ? <StatusBanner status={status} /> : null}
        <ArticleBriefForm
          topic={preferences.topic}
          onTopicChange={preferences.setTopic}
          audience={preferences.audience}
          onAudienceChange={preferences.setAudience}
          tone={preferences.tone}
          onToneChange={preferences.setTone}
          instructions={preferences.instructions}
          onInstructionsChange={preferences.setInstructions}
          keywords={preferences.keywords}
          onKeywordsChange={preferences.setKeywords}
          researchLinks={preferences.researchLinks}
          researchLinkResults={[]}
          onResearchLinkChange={preferences.updateResearchLink}
          onAddResearchLink={preferences.addResearchLink}
          onRemoveResearchLink={preferences.removeResearchLink}
          mediaReferences={visualReferences.mediaReferences}
          onMediaFilesChange={visualReferences.addFiles}
          onMediaReferenceNoteChange={visualReferences.updateNote}
          onRemoveMediaReference={visualReferences.removeReference}
          isPreparingMedia={visualReferences.isPreparingMedia}
          isGenerating={isGenerating}
          onGenerate={handleGenerate}
        />
      </main>
    </div>
  );
}
