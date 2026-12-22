import React from 'react';
import { Claim, rupees } from '../data/claims';

type Props = { claim: Claim; onBack: () => void; onNext: () => void };

// Screen 2: what the AI says about one claim
export default function AiSummary({ claim, onBack, onNext }: Props) {

  // Extract the actual NET PAYABLE amount from the original hospital bill.
  const billMatch = claim.documents.match(/NET PAYABLE:\s*Rs\s*([\d,]+)/i);
  const originalBillAmount = billMatch
    ? Number(billMatch[1].replace(/,/g, ''))
    : null;

  const aiBillAmount = claim.ai_answer.amount_on_bill_or_estimate_inr;

  const hasMismatch =
    originalBillAmount !== null &&
    aiBillAmount !== null &&
    originalBillAmount !== aiBillAmount;

  return (
    <>
      <button className="link" onClick={onBack}>Back to inbox</button>

      <h1>{claim.claim_id}: {claim.customer}</h1>

      <div className="card">
        <p><strong>AI draft: please check</strong></p>
        <p>{claim.ai_answer.one_line_summary}</p>

        <h3>Amount verification</h3>

        <p>
          Claimed amount:{' '}
          <strong>{rupees(claim.amount_claimed_inr)}</strong>
        </p>

        <p>
          AI-reported bill amount:{' '}
          <strong>{rupees(aiBillAmount)}</strong>
        </p>

        <p>
          Original bill amount (NET PAYABLE):{' '}
          <strong>{rupees(originalBillAmount)}</strong>
        </p>

        {hasMismatch && (
          <p style={{ color: 'red', fontWeight: 'bold' }}>
            WARNING: Amount mismatch detected. Handler review required.
          </p>
        )}
      </div>

      <button onClick={onNext}>Go to decision</button>
    </>
  );
}