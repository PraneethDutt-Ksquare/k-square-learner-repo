# The new claim flow, as a state machine

A **state** is where a claim is right now. A **move** takes a claim from one state to the next. Each move is triggered by a person or plain code. AI can assist with reading documents and identifying issues, but it cannot independently make claim decisions or change the claim's approval status.

## States

Received, Documents incomplete, Ready for assessment, Awaiting supervisor, Approved, Rejected, Paid.

## Moves

| From | To | When | Triggered by |
|---|---|---|---|
| Received | Documents incomplete | A required document is missing | **code** |
| Received | Ready for assessment | All required documents are present | **code** |
| Documents incomplete | Ready for assessment | The customer sends the missing document and the required-document check passes | **code** |
| Ready for assessment | Approved | Amount is up to Rs 1 lakh and the handler agrees | **person** |
| Ready for assessment | Awaiting supervisor | Amount is above Rs 1 lakh | **code** |
| Awaiting supervisor | Approved | Supervisor reviews the claim and agrees | **person** |
| Awaiting supervisor | Ready for assessment | Supervisor reviews the claim and sends it back | **person** |
| Ready for assessment | Rejected | The handler determines that the claim is not covered by the policy | **person** |
| Approved | Paid | Payment is confirmed by Finance | **code** |

## One move that must never happen

**Ready for assessment → Paid, triggered by a person or AI.**

This move must be impossible because it bypasses the required approval and payment controls. A claim must first reach Approved through the authorised decision process. Payment can then happen only through the code-controlled transition after Finance confirms payment.

Similarly, a person or AI must never be able to move a claim directly from Received to Paid.

## Important safeguards

1. **Use an allow-list:** Only explicitly defined state transitions are permitted. Any unlisted transition must be rejected by default.
2. **Enforce the supervisor threshold:** Claims of Rs 1 lakh or less do not require supervisor approval. Claims above Rs 1 lakh must go through Awaiting supervisor.
3. **Keep AI advisory:** AI may extract information, read documents and flag missing details or inconsistencies. It cannot approve, reject or initiate payment.
4. **Keep decisions accountable:** The claims handler makes the claim decision, and the supervisor makes the required higher-value approval decision.
5. **Control payment:** The system permits the move from Approved to Paid only through the authorised code-controlled process after Finance confirmation.

The state machine separates automated checks from human decisions. This makes the process more consistent while preventing people or AI from bypassing important approval and payment controls.