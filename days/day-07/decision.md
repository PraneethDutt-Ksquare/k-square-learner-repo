# Decision: commit, change or stop

**1. My recommendation: CHANGE**

The prototype shows potential to improve claims handling, but we must fix source-document visibility, amount verification and approval controls before investing in a real version.

**2. What the handler showed us**

Two things that worked:
- The inbox puts complete claims ahead of incomplete claims and prioritises the longest-waiting claims.
- The decision workflow enforces important rules, including supervisor approval for claims above Rs 1 lakh and reasons for rejection or sending claims back.

The one thing that must change first:

- Handlers must be able to see original source documents and verify amounts themselves. C-1204 showed that the AI can report an incorrect bill amount, so handlers cannot rely on its answer alone.

**3. Three checks before we spend money**

- **Is faster claims handling one of the company's top 5 priorities?** Ask the COO to confirm this against the company's current priorities.
- **Can the COO approve what we need, such as the new supervisor rule, or is it someone else's decision?** Ask the COO and Claims/Compliance leadership to confirm who has authority to approve changes to the supervisor approval policy.
- **Are we fixing the real bottleneck?** Day 6 showed that a claim takes 193 minutes: 77 minutes of actual work and 116 minutes of waiting. About 60% of the time is waiting, so reducing unnecessary waiting is more important than simply making screens faster.

**4. The outcome statement**

Reduce **claims handling time** from **193 minutes** to **about 140 minutes** for **claims without missing documents** by **eliminating retyping and unnecessary supervisor waits**, without **bypassing document verification, policy checks or required approvals**.

Calculation:
- Current time: 193 minutes.
- Eliminate retyping: 17 minutes saved.
- Avoid unnecessary supervisor approval for claims of Rs 1 lakh or less: about 41 minutes saved on average.
- Estimated time: 193 - 17 - 41 = 135 minutes.
- Target: about 140 minutes, leaving a small buffer rather than promising the theoretical best result.

**5. What the first real version must do**

1. Show original documents alongside AI-extracted information and claimed amounts. Highlight discrepancies and require handler review.
2. Block approval when required documents are missing. Only document-related actions should be available.
3. Show relevant policy details, waiting periods and original policy documents clearly so handlers can verify coverage before deciding.

**6. What is not built yet**

The prototype is a demonstration, not a working claims management system.

It does not yet have:
- Real customer login, authentication or role-based access.
- A live database to store claims and decisions.
- Actual document upload, storage and verification.
- A working AI model that extracts and analyses documents.
- Integration with company policy and claims systems.
- Real supervisor notifications and approval workflows.
- Payment processing or Finance integration.
- Production security, audit trails and monitoring.

The AI answers are pre-written examples. The prototype does not actually process or settle claims.

**Final decision:** Change the prototype based on handler feedback, validate the business assumptions with the COO and Claims/Compliance leadership, and only then consider funding a controlled pilot.