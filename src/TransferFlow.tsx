import type { DemoTransfer } from './demo';
const number = new Intl.NumberFormat('en');

type FlowProps = { available: number; held: number; claimed: number; transfer?: DemoTransfer };

export function TransferFlow({ available, held, claimed, transfer }: FlowProps) {
  const state = transfer?.state;
  const amount = transfer ? number.format(transfer.amount) + ' credits ' : '';
  const route = state === 'claimed' ? amount + 'delivered to the recipient.'
    : state === 'refunded' ? amount + 'returned to the sender.'
    : state === 'pending' ? amount + 'held until claim or refund.'
    : 'Create a transfer or load an example to follow the credits.';
  return (
    <div className="flow" role="region" aria-label="Simulated balances">
      <dl className="flow-balances">
        <div className="flow-cell" data-active={state === 'refunded'}><dt><span aria-hidden="true">01</span> <span>Sender</span></dt><dd><strong>{number.format(available)}</strong> available</dd></div>
        <div className="flow-cell" data-active={state === 'pending'}><dt><span aria-hidden="true">02</span> <span>Held</span></dt><dd><strong>{number.format(held)}</strong> pending</dd></div>
        <div className="flow-cell" data-active={state === 'claimed'}><dt><span aria-hidden="true">03</span> <span>Recipient</span></dt><dd><strong>{number.format(claimed)}</strong> claimed</dd></div>
      </dl>
      <p className="flow-note"><span aria-hidden="true">{state === 'refunded' ? '↶' : '→'}</span><span>{route}</span></p>
    </div>
  );
}
