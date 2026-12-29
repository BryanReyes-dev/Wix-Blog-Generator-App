import { useState, type ReactNode } from 'react';
import BlogWorkflow from '../../extensions/site/widgets/member-login/blog-workflow';

type PreviewScreen = 'login' | 'workflow' | 'permission-denied' | 'unavailable';

function ActionButton({
  variant = 'primary',
  onClick,
  title,
  children,
}: {
  variant?: 'primary' | 'secondary';
  onClick: () => void;
  title: string;
  children: ReactNode;
}) {
  const isPrimary = variant === 'primary';
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      style={{
        padding: '8px 16px',
        borderRadius: 8,
        border: isPrimary ? '1px solid #172033' : '1px solid #cbd5e1',
        backgroundColor: isPrimary ? '#172033' : '#f8fafc',
        color: isPrimary ? '#ffffff' : '#172033',
        cursor: 'pointer',
        fontWeight: 600,
      }}
    >
      {children}
    </button>
  );
}

function StatusPanel({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section
      style={{
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        padding: 20,
        display: 'grid',
        gap: 12,
        backgroundColor: '#ffffff',
      }}
    >
      {title ? <h2 style={{ margin: 0, fontSize: 18, color: '#172033' }}>{title}</h2> : null}
      {description ? <p style={{ margin: 0, color: '#475569', lineHeight: 1.6 }}>{description}</p> : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{children}</div>
    </section>
  );
}

export default function DevMemberAccessPreview() {
  const [screen, setScreen] = useState<PreviewScreen>('login');

  const openLogin = () => setScreen('login');
  const openWorkflow = () => setScreen('workflow');
  const openDenied = () => setScreen('permission-denied');
  const openUnavailable = () => setScreen('unavailable');

  const handleMockSignOut = async () => {
    setScreen('login');
  };

  return (
    <main style={{ maxWidth: 1000, margin: '0 auto', display: 'grid', gap: 16 }}>
      <header style={{ display: 'grid', gap: 8 }}>
        <p style={{ margin: 0, color: '#526078', fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          Development UI preview
        </p>
        <h1 style={{ margin: 0, color: '#172033', fontSize: 20 }}>Member access flow</h1>
        <p style={{ margin: 0, color: '#5c6472', lineHeight: 1.6 }}>
          Switch between the member states without signing in to Wix. The workflow uses mock generation and mock draft saving.
        </p>
      </header>

      <nav aria-label="Preview screens" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <ActionButton title="Show login screen" variant={screen === 'login' ? 'primary' : 'secondary'} onClick={openLogin}>Login</ActionButton>
        <ActionButton title="Show approved workflow" variant={screen === 'workflow' ? 'primary' : 'secondary'} onClick={openWorkflow}>Approved workflow</ActionButton>
        <ActionButton title="Show denied access screen" variant={screen === 'permission-denied' ? 'primary' : 'secondary'} onClick={openDenied}>Permission denied</ActionButton>
        <ActionButton title="Show unavailable access screen" variant={screen === 'unavailable' ? 'primary' : 'secondary'} onClick={openUnavailable}>Access unavailable</ActionButton>
      </nav>

      {screen === 'login' ? (
        <StatusPanel
          title="Sign in required"
          description="Sign in with your Wix member account to access the blog generator."
        >
          <ActionButton title="Simulate Wix sign-in" onClick={openWorkflow}>Sign in with Wix (mock)</ActionButton>
          <ActionButton title="Preview denied member access" variant="secondary" onClick={openDenied}>Preview denied member</ActionButton>
          <ActionButton title="Preview unavailable member access" variant="secondary" onClick={openUnavailable}>Preview unavailable access</ActionButton>
        </StatusPanel>
      ) : null}

      {screen === 'workflow' ? (
        <BlogWorkflow identity={{ memberId: 'dev-member', displayName: 'Dev Preview Member' }} signOut={handleMockSignOut} />
      ) : null}

      {screen === 'permission-denied' ? (
        <StatusPanel
          title="Permission denied"
          description="This member account does not have permission to access the blog generator."
        >
          <ActionButton title="Simulate sign-out" onClick={openLogin}>Sign out</ActionButton>
          <ActionButton title="Preview approved workflow" variant="secondary" onClick={openWorkflow}>Preview approved workflow</ActionButton>
        </StatusPanel>
      ) : null}

      {screen === 'unavailable' ? (
        <StatusPanel
          title="Access unavailable"
          description="Unable to verify member access right now. Please try again shortly."
        >
          <ActionButton title="Return to login screen" variant="secondary" onClick={openLogin}>Return to login</ActionButton>
          <ActionButton title="Simulate approved access" onClick={openWorkflow}>Simulate verified approval</ActionButton>
        </StatusPanel>
      ) : null}
    </main>
  );
}
