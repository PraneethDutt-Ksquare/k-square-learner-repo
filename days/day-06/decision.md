# Decision: what we will solve for Meridian Mutual

## 1. The business problem

Meridian Mutual's claims process loses too much time to avoidable waiting, missing-document follow-ups and unnecessary manual work.

## 2. Today: the baseline from the November log

- A claim without missing documents (Query 4) takes **193 minutes** in total, of which **77 minutes** are work and **116 minutes** are waiting.
- The longest wait on such a claim is before **[STEP FROM QUERY 3]** (about **[MINUTES FROM QUERY 3] minutes**). Ignore Document check here: its average is pulled up by the missing-documents loop (Query 5).
- **44 of 200 claims** went round the missing-documents loop, and took about **64.5 hours each** on average.
- Supervisors signed **166 claims** of Rs 1 lakh or less, which the procedure says do not need a supervisor.

## 3. The new process (to-be)

Delete the unnecessary Data entry step that makes handlers retype information customers have already provided. Remove supervisor approval for claims of Rs 1 lakh or less, while retaining it for claims above that threshold. Use plain code to check required fields, enforce the approval threshold and control permitted workflow transitions. Use AI to read documents, extract information and flag missing items or inconsistencies. A claims handler must verify the documents and make the required claim decision; authorised workflow controls must govern payment.

## 4. How we will know it worked

Measure **average end-to-end time for complete claims**, using the same method as Query 4. The current baseline is **193 minutes**; the proposed estimate is **149 minutes**. We will rerun the query after implementation and compare the actual result with the baseline.