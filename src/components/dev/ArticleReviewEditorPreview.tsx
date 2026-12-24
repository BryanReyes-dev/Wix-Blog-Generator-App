import { useState } from 'react';
import ArticleReview from '../../extensions/site/widgets/member-login/editor/ArticleReview';
import StatusBanner from '../../extensions/site/widgets/member-login/components/StatusBanner';
import { cx, themeTokens } from '../../extensions/site/widgets/member-login/lib/styles';
import type { ReviewData, StatusKind } from '../../extensions/site/widgets/member-login/types';
import { MOCK_GENERATED_ARTICLE } from '../../lib/dev/mock-blog-workflow';
import '../../styles/tailwind.css';

const MOCK_IDENTITY = {
  memberId: 'dev-preview-member',
  displayName: 'Dev Preview',
};

const MOCK_REVIEW: ReviewData = {
  generatedBy: 'Dev Preview',
  article: MOCK_GENERATED_ARTICLE,
  sources: [],
  mediaAssets: [],
};

export default function ArticleReviewEditorPreview() {
  const [status, setStatus] = useState<{ message: string; kind: StatusKind }>({
    message: '',
    kind: 'info',
  });

  const reportStatus = (message: string, kind: StatusKind = 'info') => {
    setStatus({ message, kind });
  };

  return (
    <div
      className={cx(
        'tw-widget box-border w-full min-w-0 bg-[#0a0d13] p-3 font-sans text-[#f1f5fb] sm:p-4',
        themeTokens('light'),
      )}
    >
      <main className="mx-auto grid max-w-5xl gap-4">
        <header>
          <h1 className="m-0 text-lg font-bold">Article review preview</h1>
          <p className="m-0 mt-1 text-sm text-[var(--muted)]">
            Canonical ArticleReview mounted with local mock data. Saving simulates the flow locally.
          </p>
        </header>
        {status.message ? <StatusBanner status={status} /> : null}
        <ArticleReview
          review={MOCK_REVIEW}
          identity={MOCK_IDENTITY}
          reportStatus={reportStatus}
        />
      </main>
    </div>
  );
}
