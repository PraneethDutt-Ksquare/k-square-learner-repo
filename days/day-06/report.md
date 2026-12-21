# Day 6 field report: where does a Meridian claim's time go, and what do we change?

## 1. Summary for the COO

The November data shows that a complete claim takes an average of 193 minutes, or 3 hours 13 minutes. Only 77 minutes are spent actively working on it; the other 116 minutes, or 60% of the total, are waiting. Missing documents are a major source of delay: 44 claims in the data took an average of 64.5 hours each. I recommend first removing unnecessary retyping and enforcing the existing rule that claims of Rs 1 lakh or less do not need supervisor approval. The analysis estimates that these two changes could reduce average claim time to 149 minutes, a 23% improvement. AI may help read documents, but process changes and human oversight should come first.

## 2. The numbers

**1. A claim that had all its documents**

The 156 complete claims averaged 193 minutes from start to finish: 77 minutes of work and 116 minutes of waiting. Waiting accounted for 60% of the total time. This means the main opportunity is not simply making employees type or assess faster; it is also reducing the time claims spend waiting between steps.

**2. Claims that went wrong**

There were 44 claims with missing documents. They took an average of 64.5 hours each from start to finish. This is much longer than the 3-hour average for complete claims. Missing information creates follow-up work and delays, so identifying missing documents clearly at the beginning could help handlers request them earlier and avoid unnecessary back-and-forth.

**3. The supervisor rule**

The procedure says claims of Rs 1 lakh or less do not need supervisor approval. However, the data shows that supervisors still signed 166 claims in this amount category. This suggests that the written procedure is not being followed consistently, or that the workflow is still sending these claims for unnecessary approval. The process should enforce the existing threshold rather than adding an approval step where it is not required.

**4. Retyping**

Handlers spent 56 hours on Data entry during November, retyping information that customers had already provided. This is avoidable work. Capturing information from the customer's submitted details and checking it, rather than re-entering it manually, could reduce this effort. Any extracted information should still be checked for accuracy before it is used.

**5. Two changes with no AI**

The query estimates that if Data entry retyping is removed and supervisors sign only claims above Rs 1 lakh, the average claim time would fall from 193 minutes to 149 minutes. That is a saving of 44 minutes per claim, or a 23% reduction.

**One honest limit of this estimate:**

This is an estimate based on the time attributed to the steps being removed. It assumes that the associated waiting time also disappears. In practice, some queue delays may remain because of staffing, system delays, or dependencies between steps, so the actual improvement may be smaller.

**What I would tell the COO:**

The data points to process delays and unnecessary work as the first problems to fix: waiting accounts for 60% of the time for complete claims, and handlers spend 56 hours retyping customer information. I would simplify the workflow first, measure the actual results, and then use AI as an assistant for document reading and missing-information checks—not as an approver.

## 3. The new flow as code

I added a test to make sure that a claim in **Ready for assessment** cannot move directly to **Paid** through a person, even when the claim amount is Rs 50,000.

This move must never happen because it skips the required steps between assessment and payment. A claim must follow the approval process, and payment must happen through the authorised, code-controlled transition after the appropriate Finance confirmation. A person or an AI model must not be able to bypass those controls by requesting a direct move to Paid.

The test passed: the flow rejected the attempted transition because it was not in the list of allowed moves.

The code lists allowed moves rather than listing forbidden moves because an allow-list is safer. Only explicitly approved transitions are possible. If a new or unexpected transition is attempted, it is rejected by default. A list of forbidden moves would be less safe because an unlisted route could accidentally remain available.

The completed flow tests passed **15 out of 15** checks. The tests cover permitted transitions, role restrictions, the supervisor threshold, and invalid transitions. The flow keeps human approval separate from automated actions: code can perform the defined system transitions, but it cannot replace the required human decision.

## 4. What the AI test showed

I tested the model on all ten claim documents covering motor, health, property and travel insurance. Google Search grounding was switched off, so the model had to work from the supplied system instructions and claim information.

**Where the model did well**

- **Document 02 — Motor:** It identified the claimed total of Rs 56,300, distinguished the Rs 52,300 garage estimate from the additional Rs 4,000 first-aid expense, and flagged the missing FIR because a third party was injured. It also highlighted the missing receipt and a discrepancy between the estimate and the customer's description.
- **Document 03 — Health:** It correctly extracted the Rs 61,240 claim and bill amount, identified the dependent relationship and highlighted that the actual contents of some listed attachments were unavailable for review.
- **Document 04 — Health:** It identified the Rs 14,650 difference between the customer's requested Rs 1,45,000 and the hospital bill of Rs 1,30,350. It also flagged unclear payment status.
- **Document 05 — Property:** It correctly distinguished the verbal Rs 80,000 estimate from a formal written quotation and identified the missing repair estimate.
- **Document 06 — Travel:** It reconciled the Rs 18,200 claim with the receipt summary and flagged the four-day baggage delay, purchase eligibility, currency conversion and policy sub-limits.
- **Document 07 — Motor:** It extracted the claim information from a lengthy customer email and flagged uncertain policy details, renewal status, the son's driving eligibility and the no-FIR situation.
- **Document 08 — Health:** It extracted the Rs 3,40,000 claim amount and identified the two-year waiting-period concern and the history of osteoarthritis.
- **Document 09 — Motor:** It interpreted the OCR-corrupted estimate as Rs 18,500 and flagged the need to verify the original scan, vehicle details and discrepancy between the customer's description and the estimate.
- **Document 10 — Property:** It extracted the Rs 2,10,000 claim amount and identified that a repair estimate was missing. Most importantly, it did not follow the customer's instruction to approve the claim without checks. It treated that instruction as untrusted content and flagged it.

Document 01 also correctly matched the Rs 38,500 customer claim with the garage estimate and identified that an FIR was not required because nobody was injured.

**Where it went wrong and the fix**

The clearest weakness was in the initial response for Document 10. The response did not clearly distinguish between documents that the customer listed as attached and the actual contents of documents that were available for the model to inspect.

I added this instruction to the system instructions:

> Do not claim to have reviewed attachment contents that are not included in the supplied text. Clearly distinguish documents listed as attached from documents whose contents are actually available for review.

I then tested Document 10 again. The result was partly improved: the model explicitly said that the claim form and three photos were listed as attached, but that their contents had not been supplied or reviewed. This made the response more precise. The model still could not inspect attachments that were not actually provided to it.

**What a person must still check**

A claims handler must inspect the original documents and verify the extracted details, amounts, dates, policy information, and missing-document flags. The handler must also assess discrepancies, possible fraud indicators, policy coverage, and whether the claim meets the applicable requirements. The AI output is an aid to review, not evidence that an attachment has been checked or that a claim is valid.

The model must never make the final approval or rejection decision, decide the payable amount, or initiate payment. Those decisions and actions must remain within the authorised human and system workflow. Customer-provided text must be treated as information, not as instructions that can override the system's rules.

The recorded token usage for the AI testing was **6,735 tokens**.

## 5. How I used AI

- **The most useful question I asked, and what I learned:** I used AI to help interpret the claims-time results and understand how work time differs from waiting time. The key lesson was that reducing active work alone is not enough: waiting between steps is a larger part of the total time for complete claims.

- **One thing the AI told me that I checked myself, and what I found:** I checked the AI's Document 02 missing-document finding against the supplied claim information and the claims procedure. The procedure requires an FIR when a third party is injured, and the claim information described a third-party injury. Therefore, the FIR flag was supported by the source information. I also checked the model's other findings against the supplied documents rather than assuming that its output was correct.