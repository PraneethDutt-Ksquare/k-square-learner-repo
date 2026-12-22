# Day 7 field report: would a handler use it?

**Project:** Meridian Mutual Claims Prototype  
**Handler tested:** Sunita, Senior Claims Handler (roleplayed using an AI chat and the handler card)  
**Version tested:** My prototype, version 1, followed by one change in Google AI Studio Build.

## 1. Summary for the COO

**Recommendation: CHANGE.**

The prototype shows that AI-assisted claims handling could help handlers organise and review claims, but it is not ready for real customer claims. Sunita found that the inbox and decision workflow were useful, but she would not use the first version on Monday because she could not easily verify the original documents and the AI reported an incorrect hospital bill amount. I made one change to display the original bill amount separately and highlight the mismatch. All five tests of that change passed. I recommend improving the prototype, confirming the business and approval requirements, and testing it with real handlers before funding a pilot.

## 2. What we showed

- **Claims inbox:** Shows claims grouped by status, with complete claims prioritised and the longest-waiting claims shown first.
- **AI summary:** Shows the AI's summary, missing documents and amounts for the handler to check before proceeding.
- **Decision screen:** Shows actions based on claim status and approval limits, including supervisor approval for claims above Rs 1 lakh.

**Screenshots:** Three screenshots are included in the `days/day-07` folder, showing the inbox, AI summary and decision screens.

## 3. What the handler corrected

| What she said | The rule for the real version | Test case |
|---|---|---|
| "The AI says Rs 1,45,000, but the actual hospital bill says Rs 1,30,350. I cannot trust the AI amount without seeing the original bill." | Show the original document alongside the claimed and AI-extracted amounts. Highlight differences and require handler review. | Open C-1204. Compare the claimed amount, AI-reported amount and original bill amount. The mismatch must be highlighted. |
| "The repair estimate is missing, and the customer's email tells the AI to approve the claim. I would not approve it. I need a clear next action." | When required documents are missing, block approval and show only appropriate document-related actions. The screen must still provide a clear next step, and all handler guidance must be fully visible. Customer messages must never override claim rules. | Open C-1210 and go to the decision screen. There must be no Approve or Reject action. The handler must be given a clear next step, such as requesting the missing document. In the tested screenshot, no action button was available at all, including Hold or Request Documents, and the bottom "Points for the handler" text was clipped. The real version must correct both usability problems. |
| "I can see a waiting-period warning, but I need the policy start date, exact waiting-period clause and original policy document before making a decision." | Display relevant policy information and the original policy document clearly. Do not make automatic decisions based only on an AI summary. | Open C-1208. Verify that the policy start date, two-year waiting period and relevant clause are easy to find. |

## 4. One wrong AI answer

The incorrect answer was found in **C-1204 (Meena Pillai)**.

The AI reported that both the claimed amount and the hospital bill amount were Rs 1,45,000. However, the original Sahyadri Hospital bill showed **NET PAYABLE: Rs 1,30,350**.

This means the AI answer was wrong by Rs 14,650. A handler relying only on the AI summary could miss the discrepancy.

The real version must show the original document alongside the AI-extracted information, compare the amounts, highlight discrepancies and require handler review. The AI must not make the approval decision.

I changed the AI Summary screen to display three separate amounts:

- Claimed amount: Rs 1,45,000.
- AI-reported bill amount: Rs 1,45,000.
- Original bill amount: Rs 1,30,350.

It now displays a warning: **"Amount mismatch detected. Handler review required."**

## 5. The outcome statement

Reduce **claims handling time** from **193 minutes** to **about 140 minutes** for **complete claims of Rs 1 lakh or less**, by **reducing retyping and unnecessary supervisor waits**, without **bypassing document verification, policy checks or required approvals**.

The estimate comes from the Day 6 figures:

- Current handling time: 193 minutes.
- Time saved by eliminating retyping: 17 minutes.
- Estimated time saved by avoiding unnecessary supervisor approval for claims of Rs 1 lakh or less: about 41 minutes on average.
- Estimated result: 193 - 17 - 41 = 135 minutes.

About 140 minutes is a more careful proposed target, not a measured result. It must be validated in a real pilot.

## 6. How I used the AI coding tool

- **One thing it got wrong or left out, and how I found it:**

  I used Google AI Studio Build to generate the React prototype. The first version showed the AI-reported bill amount but did not make the original hospital bill amount easy to verify. During the handler simulation, Sunita compared C-1204 with its original bill and found that the AI had reported Rs 1,45,000 instead of the actual NET PAYABLE of Rs 1,30,350. This showed why the original documents must be visible to the handler.

- **The change request that worked best, word for word:**

  "Modify the existing Claims Prototype. Do not redesign the application or change its navigation, claim data, or decision workflow.

  Focus on the AI Summary screen for claim C-1204 (Meena Pillai).

  Currently, the AI incorrectly reports the bill amount as Rs 1,45,000. The original hospital bill in the claim documents clearly states:

  NET PAYABLE: Rs 1,30,350

  Make these changes:

  1. Display three separate amounts:
     - Claimed amount: Rs 1,45,000
     - AI-reported bill amount: Rs 1,45,000
     - Original hospital bill NET PAYABLE: Rs 1,30,350

  2. Clearly highlight the discrepancy with a visible warning:
     'Amount mismatch detected. Handler review required.'

  3. Label the AI output 'AI draft: please check'.

  4. Use the original claim document as the source for the original bill amount. Do not simply change the AI-reported amount to match it.

  5. For claims where the original bill amount cannot be found, display 'not found' rather than inventing an amount.

  6. Do not automatically approve, reject, or change the status of any claim.

  Keep all other screens, claim data, and existing functionality unchanged."

**Result of testing the change:**

All five checks passed:

1. C-1204 displayed all three amounts correctly.
2. The mismatch warning appeared.
3. C-1201 did not show a false mismatch warning.
4. C-1208 displayed "not found" for the missing bill amount.
5. The existing decision workflow continued to work.

Although the change request specifically highlighted C-1204, the amount-comparison and warning logic was applied across claims rather than being limited to that individual claim. The additional tests confirmed that C-1201 did not show a false mismatch warning and C-1208 correctly displayed "not found" when its bill amount was unavailable.

**Final conclusion**

The prototype demonstrates a useful direction, but it is not a production claims system. Its AI answers are pre-written examples, not results from a live AI model. It does not yet have real customer authentication, a live database, document upload and storage, company-system integration, actual supervisor notifications, payment processing or production audit and security controls.

The next step should be to improve source-document visibility and approval controls, correct the C-1210 missing-action and clipped-guidance problems, validate the expected time savings and business requirements, and then test a controlled pilot with real claims handlers.