import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createDemoLedger, parseCredits, readReference, type DemoTransfer } from './demo';
import { Blueprint, LinkMark } from './Blueprint';
import { examplePreset, parseExample, type Example } from './examples';
import { TransferFlow } from './TransferFlow';
import './app.css';

const repository = 'https://github.com/revolsea/ghostlinksafe';
const format = new Intl.NumberFormat('en');
const makeReference = () => 'demo-' + crypto.randomUUID();

function labelFor(transfer: DemoTransfer, now: number) {
  if (transfer.state === 'claimed') return 'Claimed';
  if (transfer.state === 'refunded') return 'Refunded';
  return now >= transfer.expiresAt ? 'Expired · refund available' : 'Awaiting claim';
}

export default function App() {
  const clockOffset = useRef(0);
  const [ledger] = useState(() => createDemoLedger(() => Date.now() + clockOffset.current, makeReference));
  const [now, setNow] = useState(Date.now);
  const [transfers, setTransfers] = useState<DemoTransfer[]>([]);
  const [amount, setAmount] = useState('25');
  const [duration, setDuration] = useState(30);
  const [reference, setReference] = useState('');
  const [selected, setSelected] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [suggested, setSuggested] = useState(() => parseExample(window.location.hash));
  const [recentExample, setRecentExample] = useState<Example | null>(null);
  const [amountError, setAmountError] = useState('');
  const [referenceError, setReferenceError] = useState('');
  const amountInput = useRef<HTMLInputElement>(null);
  const referenceInput = useRef<HTMLInputElement>(null);
  const localRefInput = useRef<HTMLInputElement>(null);
  const shareInput = useRef<HTMLInputElement>(null);
  const [shareFallback, setShareFallback] = useState('');
  const settleHeading = useRef<HTMLHeadingElement>(null);
  const amountErrorId = useId();
  const referenceErrorId = useId();

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now() + clockOffset.current), 1000);
    const onHash = () => {
      const example = parseExample(window.location.hash);
      setSuggested(example);
      if (example) document.getElementById('examples')?.scrollIntoView({ block: 'center' });
    };
    if (parseExample(window.location.hash)) onHash();
    window.addEventListener('hashchange', onHash);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  const current = transfers.find(transfer => transfer.reference === selected);
  const balance = ledger.balance();
  const claimed = transfers.filter(t => t.state === 'claimed').reduce((total, t) => total + t.amount, 0);
  const held = transfers.filter(t => t.state === 'pending').reduce((total, t) => total + t.amount, 0);
  const page = new URL(window.location.href);
  page.hash = '';
  const exampleUrl = (example: Example) => {
    const url = new URL(page.href);
    url.search = '';
    url.hash = 'example=' + example;
    return url.href;
  };
  const refresh = () => {
    setTransfers(ledger.list());
    setNow(Date.now() + clockOffset.current);
  };
  const focusAfterRender = (node: HTMLElement | null) => requestAnimationFrame(() => node?.focus());

  function create(event: FormEvent) {
    event.preventDefault();
    setAnnouncement('');
    const credits = parseCredits(amount);
    if (credits === null || credits > balance) {
      setAmountError(balance === 0 ? 'No demo credits remaining. Refund an expired transfer or restart the demo.' :
        'Enter a whole amount from 1 to ' + format.format(balance) + ' credits.');
      focusAfterRender(amountInput.current);
      return;
    }
    try {
      const transfer = ledger.create(credits, duration);
      refresh();
      setSelected(transfer.reference);
      setReference(transfer.reference);
      setReferenceError('');
      setAmountError('');
      setRecentExample(null);
      setAnnouncement('Transfer created. Its local reference is ready.');
    } catch {
      setAnnouncement('The demo could not create a reference. Open the preview on localhost or HTTPS and try again.');
    }
  }

  function loadExample(example: Example) {
    const preset = examplePreset(example);
    if (preset.amount > ledger.balance()) {
      setAnnouncement('Not enough available demo credits for this example. Reload to start over.');
      return;
    }
    try {
      const transfer = ledger.create(preset.amount, preset.duration);
      refresh();
      setSelected(transfer.reference);
      setReference(transfer.reference);
      setReferenceError('');
      setRecentExample(example);
      setAnnouncement(example === 'claim'
        ? 'Claim example ready. Claim the demo credits before the deadline.'
        : 'Refund example ready. Advance the demo clock one minute, then refund.');
      focusAfterRender(settleHeading.current);
    } catch {
      setAnnouncement('Could not load the demo. Use localhost or HTTPS and try again.');
    }
  }

  function findTransfer(event: FormEvent) {
    event.preventDefault();
    setAnnouncement('');
    const found = readReference(reference, page.href);
    if (!found || !transfers.some(t => t.reference === found)) {
      setReferenceError('Use a link or reference created in this tab. Reloading starts a new demo.');
      focusAfterRender(referenceInput.current);
      return;
    }
    setSelected(found);
    if (found !== selected) setRecentExample(null);
    setReferenceError('');
    setAnnouncement('Demo transfer loaded.');
  }

  function settle(mode: 'claim' | 'refund') {
    if (!current) return;
    try {
      const transfer = ledger[mode](current.reference);
      refresh();
      setAnnouncement(format.format(transfer.amount) + (mode === 'claim' ? ' credits claimed by the demo recipient.' : ' credits returned to the demo sender.'));
    } catch (error) {
      refresh();
      setAnnouncement(error instanceof Error ? error.message : 'The demo transfer could not be updated.');
    }
  }

  async function copy(value: string, kind: 'reference' | 'example') {
    try {
      await navigator.clipboard.writeText(value);
      if (kind === 'example') setShareFallback('');
      setAnnouncement(kind === 'example' ? 'Example link copied. It opens a fresh demo on any device.' : 'Local reference copied. It only works in this tab.');
    } catch {
      if (kind === 'example') setShareFallback(value);
      requestAnimationFrame(() => {
        const input = kind === 'example' ? shareInput.current : localRefInput.current;
        input?.focus();
        input?.select();
      });
      setAnnouncement(kind === 'example' ? 'Select and copy the example link manually.' : 'Select and copy the local reference manually.');
    }
  }

  return (
    <>
      <a className="skip-link" href="#preview">Skip to preview</a>
      <header className="topbar">
        <div className="container row">
          <a className="brand" href="#top"><span className="brand-dot"><LinkMark size={22} /></span>GhostLinkSafe</a>
          <nav className="nav" aria-label="Main navigation">
            <a className="nav-link" href="#how-it-works">How it works</a>
            <a className="source" href={repository}>GitHub <span aria-hidden="true">↗</span></a>
          </nav>
        </div>
      </header>
      <main id="top" className="container">
        <section className="hero" aria-labelledby="title">
          <div>
            <h1 id="title">A link with<br /> a <span>deadline.</span></h1>
            <p>Explore how a transfer is claimed or refunded. <strong>No wallet. No real funds.</strong></p>
            <div className="hero-actions">
              <a className="button primary" href="#preview">Try the demo <span aria-hidden="true">↘</span></a>
              <a className="text-link" href={repository}>Read the code <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <Blueprint />
        </section>

        <section className="preview" id="preview" aria-labelledby="preview-title">
          <div className="row wrap section-heading">
            <div>
              <h2 id="preview-title">Transfer playground</h2>
              <p className="muted">100% simulated. Transfer references stay in this tab.</p>
            </div>
          </div>
          <TransferFlow available={balance} held={held} claimed={claimed} transfer={current} />
          <div className="examples" id="examples">
            <strong>Guided examples</strong>
            <button className="secondary" type="button" data-suggested={suggested === 'claim'} onClick={() => loadExample('claim')}>Load claim example</button>
            <button className="secondary" type="button" data-suggested={suggested === 'refund'} onClick={() => loadExample('refund')}>Load refund example</button>
            <details className="share-example">
              <summary>Share example</summary>
              <div className="share-panel">
                <p className="hint">These links open a fresh simulation without any transfer or balance data.</p>
                <div className="actions">
                  <button className="secondary" type="button" onClick={() => void copy(exampleUrl('claim'), 'example')}>Copy claim example link</button>
                  <button className="secondary" type="button" onClick={() => void copy(exampleUrl('refund'), 'example')}>Copy refund example link</button>
                </div>
                {shareFallback && <div><label htmlFor="share-url">Example link</label><input id="share-url" ref={shareInput} value={shareFallback} readOnly /></div>}
              </div>
            </details>
          </div>
          <div className="grid">
            <form className="card" aria-labelledby="create-title" onSubmit={create} noValidate>
              <p className="step" aria-hidden="true">01</p>
              <h3 id="create-title">Create a transfer</h3>
              <label htmlFor="amount">Amount in demo credits (required)</label>
              <input id="amount" name="amount" ref={amountInput} inputMode="numeric" maxLength={12} required value={amount}
                aria-invalid={Boolean(amountError)} aria-describedby={amountError ? amountErrorId : 'amount-hint'}
                onChange={event => { setAmount(event.target.value); setAmountError(''); }} />
              <p className={amountError ? 'error' : 'hint'} id={amountError ? amountErrorId : 'amount-hint'}>{amountError || 'Use whole credits from the sender balance.'}</p>
              <fieldset>
                <legend>Expires in</legend>
                <div className="duration">
                  {[30, 60, 300].map(seconds => (
                    <label key={seconds}>
                      <input type="radio" name="duration" value={seconds} checked={duration === seconds} onChange={() => setDuration(seconds)} />
                      {seconds === 30 ? '30 sec' : seconds === 60 ? '1 min' : '5 min'}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button type="submit" className="primary">Create demo transfer</button>
            </form>

            <div className="card">
              <form aria-labelledby="claim-title" onSubmit={findTransfer} noValidate>
                <p className="step" aria-hidden="true">02</p>
                <h3 id="claim-title" ref={settleHeading} tabIndex={-1}>Claim or refund</h3>
                <label htmlFor="reference">Demo reference or link (required)</label>
                <div className="field-row">
                  <input id="reference" name="reference" ref={referenceInput} required value={reference}
                    autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={500}
                    aria-invalid={Boolean(referenceError)} aria-describedby={referenceError ? referenceErrorId : undefined}
                    onChange={event => { setReference(event.target.value); setReferenceError(''); }} />
                  <button type="submit" className="secondary">Find transfer</button>
                </div>
                {referenceError && <p id={referenceErrorId} className="error">{referenceError}</p>}
              </form>
              {current ? (
                <div className="detail">
                  <div className="row detail-header">
                    <strong>{format.format(current.amount)} credits</strong>
                    <span className={'state ' + current.state}>{labelFor(current, now)}</span>
                  </div>
                  {current.state === 'pending' && now < current.expiresAt && <p className="hint">Time remaining: {Math.ceil((current.expiresAt - now) / 1000)} sec</p>}
                  {recentExample === 'refund' && current.state === 'pending' && now < current.expiresAt && (
                    <a className="hint" href="#history-title">Skip the wait using the demo clock</a>
                  )}
                  <label htmlFor="local-reference">Local reference</label>
                  <div className="field-row">
                    <input id="local-reference" ref={localRefInput} value={current.reference} readOnly aria-describedby="local-help" />
                    <button className="secondary" type="button" onClick={() => void copy(current.reference, 'reference')}>Copy local reference</button>
                  </div>
                  <p id="local-help" className="hint">This reference only finds this transfer in the current tab.</p>
                  {current.state === 'pending' && (
                    <div className="actions">
                      <button type="button" className="primary" onClick={() => settle(now < current.expiresAt ? 'claim' : 'refund')}>
                        {now < current.expiresAt ? 'Claim demo credits' : 'Refund demo credits'}
                      </button>
                    </div>
                  )}
                </div>
              ) : <p className="hint empty">Create a transfer or load an example to see its local reference, deadline, and next action.</p>}
            </div>
          </div>
          <p className="announcement" role="status">{announcement}</p>
        </section>

        <section className="history" aria-labelledby="history-title">
          <div className="row wrap history-heading">
            <div><h2 id="history-title">Transfer history</h2><p className="hint">Use the demo clock to try refunds without waiting.</p></div>
            <button className="secondary" type="button" onClick={() => {
              clockOffset.current += 60000;
              refresh();
              setAnnouncement('Demo clock advanced one minute.');
            }}>Advance demo clock 1 min</button>
          </div>
          {transfers.length === 0 ? <p className="hint empty">No transfers in this session.</p> : (
            <ul className="transfer-list">
              {transfers.map(transfer => (
                <li key={transfer.reference} className="row wrap">
                  <div><strong>{format.format(transfer.amount)} credits</strong><p className="hint">{labelFor(transfer, now)}</p></div>
                  <button className="secondary" type="button"
                    aria-label={'Load transfer ' + transfer.reference + ' for ' + transfer.amount + ' credits'}
                    onClick={() => { setSelected(transfer.reference); setReference(transfer.reference); setReferenceError(''); setRecentExample(null); setAnnouncement('Demo transfer loaded.'); focusAfterRender(referenceInput.current); }}>Load transfer</button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="how" id="how-it-works" aria-labelledby="how-title">
          <div>
            <h2 id="how-title">How it works</h2>
            <p className="muted">One deadline, two ways to settle. No account or network setup.</p>
          </div>
          <ol className="rule-list">
            <li><span>01</span><div><strong>Create.</strong> Demo credits move from Available to Held.</div></li>
            <li><span>02</span><div><strong>Claim.</strong> Before the deadline, the simulated recipient can claim them once.</div></li>
            <li><span>03</span><div><strong>Refund.</strong> At or after the deadline, the sender can get them back instead. Use the demo clock to skip the wait.</div></li>
            <li><span>04</span><div><strong>Share the exercise, not a transfer.</strong> <a href="#example=claim">Claim example</a> · <a href="#example=refund">Refund example</a>. Example links only highlight a preset. Reloading resets this tab.</div></li>
          </ol>
        </section>
        <footer className="row wrap muted"><span>GhostLinkSafe · Open source under the <a href={repository + '/blob/main/LICENSE'}>MIT License</a>.</span><span>No wallet required. No real funds. 100% simulated.</span></footer>
      </main>
    </>
  );
}
