import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createDemoLedger, parseCredits, readReference, type DemoTransfer } from './demo';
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
  const [amountError, setAmountError] = useState('');
  const [referenceError, setReferenceError] = useState('');
  const amountInput = useRef<HTMLInputElement>(null);
  const referenceInput = useRef<HTMLInputElement>(null);
  const linkInput = useRef<HTMLInputElement>(null);
  const amountErrorId = useId();
  const referenceErrorId = useId();

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now() + clockOffset.current), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const current = transfers.find(transfer => transfer.reference === selected);
  const balance = ledger.balance();
  const claimed = transfers.filter(t => t.state === 'claimed').reduce((total, t) => total + t.amount, 0);
  const page = new URL(window.location.href);
  page.hash = '';
  const link = current ? page.href + '#demo=' + current.reference : '';
  const refresh = () => {
    setTransfers(ledger.list());
    setNow(Date.now() + clockOffset.current);
  };
  const focusAfterRender = (node: HTMLInputElement | null) => requestAnimationFrame(() => node?.focus());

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
      setAnnouncement('Transfer created. Its demo link is ready.');
    } catch {
      setAnnouncement('The demo could not create a reference. Open the preview on localhost or HTTPS and try again.');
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

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setAnnouncement('Demo link copied. It only works in this tab.');
    } catch {
      linkInput.current?.focus();
      linkInput.current?.select();
      setAnnouncement('Copy the selected link manually. It only works in this tab.');
    }
  }

  return (
    <>
      <a className="skip-link" href="#preview">Skip to preview</a>
      <header className="topbar">
        <div className="container row">
          <a className="brand" href="#top"><span className="brand-dot" aria-hidden="true" />GhostLinkSafe</a>
          <a className="source" href={repository}>View source <span aria-hidden="true">↗</span></a>
        </div>
      </header>
      <main id="top" className="container">
        <section className="hero" aria-labelledby="title">
          <div>
            <p className="badge">Local prototype · No real funds</p>
            <h1 id="title">Link-based <span>transfers.</span></h1>
            <p>Explore how a transfer can be claimed before it expires, or refunded to the sender after the deadline.</p>
          </div>
          <dl className="balances" aria-label="Simulated balances">
            <div><dt>Sender available</dt><dd>{format.format(balance)} <small>credits</small></dd></div>
            <div><dt>Recipient claimed</dt><dd>{format.format(claimed)} <small>credits</small></dd></div>
          </dl>
        </section>

        <section className="preview" id="preview" aria-labelledby="preview-title">
          <h2 id="preview-title">Try the transfer lifecycle</h2>
          <p className="muted">No wallet, network, or keys. References work in this tab only; reloading clears the simulation.</p>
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
                <h3 id="claim-title">Claim or refund</h3>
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
                    <span className="state">{labelFor(current, now)}</span>
                  </div>
                  {current.state === 'pending' && now < current.expiresAt && <p className="hint">Time remaining: {Math.ceil((current.expiresAt - now) / 1000)} sec</p>}
                  <label htmlFor="demo-link">Demo link</label>
                  <div className="field-row">
                    <input id="demo-link" ref={linkInput} value={link} readOnly />
                    <button className="secondary" type="button" onClick={copyLink}>Copy link</button>
                  </div>
                  {current.state === 'pending' && (
                    <div className="actions">
                      <button type="button" className="primary" onClick={() => settle(now < current.expiresAt ? 'claim' : 'refund')}>
                        {now < current.expiresAt ? 'Claim demo credits' : 'Refund demo credits'}
                      </button>
                    </div>
                  )}
                </div>
              ) : <p className="hint empty">Create a demo transfer to see its link, deadline, and available actions.</p>}
            </div>
          </div>
          <p className="announcement" role="status">{announcement}</p>
        </section>

        <section className="card history" aria-labelledby="history-title">
          <div className="row wrap">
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
                    onClick={() => { setSelected(transfer.reference); setReference(transfer.reference); setReferenceError(''); setAnnouncement('Demo transfer loaded.'); focusAfterRender(referenceInput.current); }}>Load transfer</button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <footer className="muted">GhostLinkSafe is an open-source prototype. The preview does not move real assets.</footer>
      </main>
    </>
  );
}
