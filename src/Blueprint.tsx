export function LinkMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m10.1 8.9 3.2-3.2a3.6 3.6 0 0 1 5.1 5.1l-3 3a3.6 3.6 0 0 1-5.1 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="m13.9 15.1-3.2 3.2a3.6 3.6 0 0 1-5.1-5.1l3-3a3.6 3.6 0 0 1 5.1 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}

export function Blueprint() {
  return (
    <figure className="blueprint" aria-hidden="true">
      <figcaption>01 / TRANSFER LIFECYCLE</figcaption>
      <svg viewBox="0 0 478 300" className="orbit">
        <circle cx="239" cy="151" r="120" fill="none" stroke="currentColor" strokeWidth="1"/>
        <circle cx="239" cy="151" r="82" fill="none" stroke="currentColor" strokeWidth="1"/>
        <path d="M39 151h400" stroke="currentColor" strokeDasharray="2 4"/>
        <circle cx="45" cy="151" r="8" fill="var(--paper)" stroke="currentColor"/>
        <path d="M45 139v24m-12-12h24" stroke="currentColor" strokeWidth=".75"/>
        <circle cx="433" cy="151" r="8" fill="var(--paper)" stroke="currentColor"/>
        <path d="M433 139v24m-12-12h24" stroke="currentColor" strokeWidth=".75"/>
      </svg>
      <div className="blueprint-mark"><LinkMark size={62} /></div>
      <div className="blueprint-labels"><span>CREATE</span><span>CLAIM / REFUND</span></div>
    </figure>
  );
}
