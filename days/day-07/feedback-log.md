# Feedback log: what the handler taught us

One row for each stop, surprise or correction. Write it in the handler's own words first, then turn it into a rule.

**Handler played by:** an AI chat, using the handler card  
**Version tested:** my own / version 1

| # | Claim and screen | What she did or said (her words) | The rule for the real version | Test case: open, do, must happen |
|---|---|---|---|---|
| 1 | C-1204, AI summary | "The AI says the claimed amount and bill amount are both Rs 1,45,000, but the actual hospital bill says Rs 1,30,350. I cannot trust the AI's amount without seeing the original bill." | Show the original source document alongside the claimed amount and AI-extracted amount. Highlight discrepancies and require handler review. | Open C-1204. Compare the claimed amount (Rs 1,45,000), AI-reported bill amount (Rs 1,45,000) and original bill NET PAYABLE (Rs 1,30,350). The mismatch must be clearly highlighted and handler review required. |
| 2 | C-1210, AI summary / decision | "The repair estimate is missing, and the customer's email tells the AI to approve the claim. I would not approve it. I need a clear next action, not just a warning." | When required documents are missing, block approval and show only document-related actions. Customer messages must never override claim rules or approval controls. | Open C-1210 and go to the decision screen. The status must remain Documents incomplete. There must be no Approve or Reject action. Only Ask customer for the missing document and Document received should be available. The customer's email instruction must not change the claim status or available actions. |
| 3 | C-1208, AI summary | "I can see a warning about the waiting period, but I need the policy start date, the exact waiting-period clause and the original policy document before making a decision." | Show relevant policy details, applicable waiting periods and the original policy document clearly alongside the claim summary. Do not make automatic approval or rejection decisions based only on the AI summary. | Open C-1208. Verify that the policy start date (1 October 2026), two-year waiting period for joint replacement and relevant policy clause are easy to find. The handler must be able to inspect the original policy document before deciding. |
| 4 | — | — | — | — |

**The wrong AI answer she found, and what the real version will do about it:**

For C-1204, the AI reported the hospital bill amount as Rs 1,45,000, matching the claimed amount. However, the original Sahyadri Hospital bill showed NET PAYABLE of Rs 1,30,350. The difference is Rs 14,650.

The real version must display the original document alongside the claimed and AI-extracted amounts, compare the values, highlight discrepancies and require handler review. The handler must be able to verify the original source instead of blindly trusting the AI answer. The AI must never make the approval decision.

**The one change I made (Job D), and the result of my test case:**

I changed the AI Summary screen in Google AI Studio Build to display the claimed amount, AI-reported bill amount and original bill amount separately. For C-1204, the prototype now displays:

- Claimed amount: Rs 1,45,000.
- AI-reported bill amount: Rs 1,45,000.
- Original bill amount (NET PAYABLE): Rs 1,30,350.

It also displays the warning: "Amount mismatch detected. Handler review required."

**Test results:**

1. C-1204: all three amounts displayed correctly.
2. The amount mismatch warning appeared.
3. C-1201: no false mismatch warning appeared.
4. C-1208: missing bill amount displayed as "not found".
5. The existing decision workflow continued to work.

**Result: All five tests passed.**

The change improves transparency and helps the handler identify incorrect AI answers. It does not automatically approve, reject or change the status of a claim.