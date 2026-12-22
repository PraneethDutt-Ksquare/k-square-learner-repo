# Decision: commit, change or stop

**Project:** Meridian Mutual Claims Prototype  
**Recommendation: CHANGE**

## 1. My recommendation

**CHANGE** — Keep the three-screen flow and existing decision rules, but fix source-document visibility, bill verification and missing-action problems identified during handler testing before investing in a real version. Re-test the improved prototype with two real claims handlers before funding a full build.

## 2. What the handler showed us

**Two things that worked:**

- **Inbox ordering and missing-document separation:** The inbox prioritised complete claims and showed the longest-waiting claims first. Sunita could identify which claims were ready for review without wasting time on incomplete ones.
- **Decision workflow and approval controls:** The prototype demonstrated supervisor approval for claims above Rs 1 lakh and required reasons for rejection or sending claims back. C-1210 also correctly had no Approve action despite the customer's email asking for immediate approval.

**The one thing that must change first:**

- **Bill verification and clear next actions:** In C-1204, the AI reported both the claimed amount and bill amount as Rs 1,45,000, but the original Sahyadri Hospital bill showed NET PAYABLE of Rs 1,30,350. The difference was Rs 14,650. The original document was not easy to verify alongside the AI answer. In C-1210, although approval was correctly blocked, the screen had no action button at all, including Hold or Request Documents, and the bottom "Points for the handler" text was clipped. A safe system must not only prevent incorrect approval; it must also tell the handler what to do next.

Sunita also identified that missing amounts displayed as "not found" should not appear in green, and that document-related actions should not look like completed actions before a file has actually been received.

## 3. Three checks before we spend money

- **Is faster claims handling one of the company's top five priorities?** Ask the COO and executive team to confirm this against the company's current priorities.
- **Who can approve the required process changes?** Ask the COO, Claims/Compliance, Risk and Finance to confirm who has authority over the Rs 1 lakh supervisor approval threshold and any proposed changes to approval procedures. Day 6 data shows 166 claims in November affected by the supervisor approval process, making this an important business rule to validate before changing it.
- **Are we fixing the real bottleneck?** Day 6 showed that a complete claim takes an average of 193 minutes: 77 minutes of active work and 116 minutes of waiting. Approximately 60% of the time is waiting. Reducing unnecessary retyping and supervisor waiting could help. However, 44 claims with missing documents also accounted for substantial delays, averaging 64.5 hours per claim. Stronger upfront document checks must therefore be part of the solution.

## 4. The outcome statement

Reduce **average end-to-end processing time** from **193 minutes** to **approximately 140 minutes** for **complete claims of Rs 1 lakh or less**, by **reducing retyping and unnecessary supervisor waiting**, without **bypassing document verification, policy checks or required approvals**.

**Proposed target date:** 31 January 2027, assuming a pilot begins on 1 January 2027. Measure the result across complete claims handled during January.

**Calculation based on Day 6 figures:**

- Current average handling time: 193 minutes.
- Estimated time saved by eliminating retyping: 17 minutes.
- Estimated time saved by avoiding unnecessary supervisor waiting for claims of Rs 1 lakh or less: approximately 41 minutes.
- Estimated result: 193 - 17 - 41 = 135 minutes.
- Proposed target: approximately 140 minutes, leaving a five-minute buffer for real handler checks and other delays.

This is a proposed target, not a measured improvement. It must be validated during a real pilot. The 41-minute saving applies only to the relevant claims of Rs 1 lakh or less, not every complete claim.

## 5. What the first real version must do

1. **Verify bills before approval:** Show the original document alongside the claimed and AI-extracted amounts. Highlight discrepancies, require handler verification and prevent approval while an amount remains unverified or mismatched.

2. **Handle missing documents and amounts safely:** Block approval when required documents are missing. Show clear next steps, such as requesting the missing document. Display "not found" in warning styling rather than making an unavailable amount look verified. Keep all handler guidance visible.

3. **Enforce approval and policy rules:** Apply the Rs 1 lakh supervisor approval threshold through application logic, not just AI instructions. Show relevant policy details, waiting periods and original policy documents so handlers can verify coverage before making decisions.

## 6. What is not built yet

The prototype is a demonstration, not a working claims management system.

It does not yet have:

- **Real document viewing:** Original documents are not available through a complete document viewer with actual attachments for all supporting evidence.
- **Live AI processing:** AI answers are pre-written examples in the prototype's sample data. There is no live AI model extracting or analysing uploaded documents.
- **Actual document upload and verification:** There is no complete document upload, storage or verification process.
- **Customer communication:** Asking for a missing document only demonstrates a confirmation; it does not actually send an email or allow the handler to preview and edit the message.
- **Database and user access:** There is no live database, real customer login, role-based access or separation between handler and supervisor permissions.
- **Audit trail:** There is no production record of who made a decision, what information they reviewed or when they took an action.
- **Company-system integration:** There is no live integration with policy, claims or Finance systems.
- **Supervisor notifications:** There is no real supervisor notification or complete approval workflow.
- **Payment processing:** An approved claim does not trigger an actual payment.
- **Production security and monitoring:** Security controls, audit monitoring and operational safeguards still need to be implemented.

The prototype does not actually process or settle claims. Its screens demonstrate a proposed workflow using sample data.

## Final decision

**CHANGE before committing to a full build.**

Keep the useful inbox and decision workflow, correct the source-document verification and missing-action problems, and enforce approval rules in application logic. Validate the business priorities, approval requirements and expected time savings with the COO and Claims/Compliance leadership.

Then test the improved prototype with two real claims handlers. Only after their feedback and the business checks should Meridian Mutual consider funding a controlled pilot.