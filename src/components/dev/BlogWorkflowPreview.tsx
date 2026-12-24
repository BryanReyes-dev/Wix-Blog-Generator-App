import BlogWorkflow from '../../extensions/site/widgets/member-login/blog-workflow';
import '../../styles/tailwind.css';

const MOCK_IDENTITY = {
  memberId: 'dev-preview-member',
  displayName: 'Dev Preview',
};

export default function BlogWorkflowPreview() {
  // Authentication is intentionally disabled in this isolated preview.
  const handleSignOut = async (): Promise<void> => {
    console.info('Sign-out is disabled in the isolated workflow preview.');
  };

  // Match the Wix widget host wrapper for responsive layout parity.
  return (
    <div className="tw-widget box-border w-full min-w-0 bg-[#0a0d13] p-3 font-sans text-[#f1f5fb] sm:p-4">
      <BlogWorkflow identity={MOCK_IDENTITY} signOut={handleSignOut} />
    </div>
  );
}
