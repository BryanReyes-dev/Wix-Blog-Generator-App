import { useEffect, useState, type FormEvent } from 'react';
import { Button, Textarea } from '../../../../site/widgets/member-login/components/ui';
import { MAX_SITE_CONTEXT_LENGTH } from '../../../../../lib/site-context';
import styles from '../../../../../components/dashboard/AiBlogGeneratorDashboard.module.css';
import { fetchSiteContext, updateSiteContext } from '../lib/admin-api';

const SiteContextPanel = () => {
  const [value, setValue] = useState('');
  const [saved, setSaved] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    void fetchSiteContext().then((context) => {
      if (active) { setValue(context); setSaved(context); setLoaded(true); }
    }).catch((failure: unknown) => {
      if (active) setError(failure instanceof Error ? failure.message : 'Unable to load site context.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const context = await updateSiteContext(value);
      setValue(context);
      setSaved(context);
      setNotice('Site context saved. New articles will use these instructions.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to save site context.');
    } finally {
      setSaving(false);
    }
  };

  return <section className={styles.panel} aria-labelledby="site-context-heading">
    <p className={styles.eyebrow}>EDITORIAL SETTINGS</p>
    <h3 id="site-context-heading" className={styles.panelTitle}>Site Context &amp; Instructions</h3>
    <p className={styles.panelCopy}>Save brand voice, audience, wording, links, or CTA guidance for this site. New articles use these instructions.</p>
    <form className={styles.contextForm} onSubmit={(event) => void submit(event)}>
      <label className={styles.searchLabel} htmlFor="site-context">Site instructions</label>
      <Textarea id="site-context" className={styles.contextInput} value={value} maxLength={MAX_SITE_CONTEXT_LENGTH}
        disabled={!loaded || loading || saving} onChange={(event) => { setValue(event.target.value); setNotice(''); }}
        placeholder="Describe your audience, preferred tone, words to avoid and relevant internal links…" />
      <span className={styles.helperText}>{value.length} / {MAX_SITE_CONTEXT_LENGTH} characters</span>
      <Button type="submit" title="Save site-specific instructions" className={styles.primaryButton} disabled={!loaded || loading || saving || value === saved}>
        {saving ? 'Saving…' : loading ? 'Loading…' : 'Save instructions'}
      </Button>
      {error && <p className={styles.errorNotice} role="alert">{error}</p>}
      {!loaded && !loading && <Button type="button" title="Retry loading site instructions" className={styles.secondaryButton} onClick={() => setAttempt((value) => value + 1)}>Retry loading</Button>}
      {notice && <p role="status" className={styles.helperText}>{notice}</p>}
    </form>
  </section>;
};

export default SiteContextPanel;
