# Day 8 Field Report: Meridian's Claims Systems

**Prepared for:** Chief Operating Officer, Meridian Mutual  
**Investigation date:** 23 December 2026  
**Scope:** Read-only investigation of the four systems supporting claims operations.

---

## 1. Executive Summary

Meridian's claims operation depends on four separate systems: ClaimDesk, CustomerHub, PolicyMaster and Finance. Each system owns a different part of the information required to assess a claim.

I tested the available connections, retrieved sample claim and policy records, inspected Finance payment files, and tested PolicyMaster's request limit without changing source-system data.

The investigation identified three discrepancies: Finance amounts are recorded in paise rather than the rupees stated in the IT guide; CustomerHub and PolicyMaster disagree on a policy start date; and PolicyMaster refused requests earlier than its documented limit would suggest.

**The key finding is that connecting the four systems is not enough: the application must also know which system is authoritative, understand how current its information is, and detect conflicting or unavailable data.**

My recommendation is to resolve the discrepancies with IT and build the integration around read-only access, explicit source ownership and visible warnings for unresolved information.

## 2. The Four Systems: Responsibilities and Sources of Information

Each system should remain the authority for the information it is responsible for.

- **ClaimDesk — Claims operations:** Holds claim records, claim identifiers, policy references, claim amounts, incident and received dates, and claim status. It is the authoritative source for claim information and status. The IT guide identifies Claims Operations as the owner. Information is retrieved through its JSON API.

- **CustomerHub — Customer information:** Holds customer details, including names, contact information, city and associated policies. It is the authoritative source for customer contact details. Sales and Service own the system. Information is retrieved through its JSON API.

- **PolicyMaster — Policy and coverage information:** Holds policy numbers, policyholders, product details, policy status, start dates, sum insured, covered members and waiting periods. It is the authoritative source for policy and coverage information. Underwriting owns the system, with Raghav Iyer identified as the technical contact. Information is retrieved through its XML API.

- **Finance (FinPay) — Payment records:** Holds records of premiums received. Finance is the authoritative source for confirming payments. It supplies a scheduled CSV file rather than an API. The guide identifies Finance as the owner.

**Integration implication:** These systems should not be treated as interchangeable copies of one database. The application should retrieve each field from its designated authoritative source instead of assuming that the same information is consistent everywhere.

*Evidence: Meridian's IT guide, Version 2.1, March 2022; API and file retrieval tests using `pull_claim.py`.*

## 3. Three Discrepancies and Their Operational Impact

### 3.1 Finance: The documented currency unit does not match the actual data

**What the guide says:** The IT guide states that the `amount` field in Finance's CSV file represents rupees.

**What the investigation found:** The Finance record for policy `MM-POL-10234` contains an amount of `1480000`. However, the corresponding premium displayed by `pull_claim.py` is ₹14,800.

The observed value is consistent with the raw amount being stored in paise:

`1,480,000 paise ÷ 100 = ₹14,800`

This means the guide's description of the amount field is incorrect or incomplete.

**Why this matters:** If an integration interprets the raw number as rupees, it could report a premium 100 times higher than the actual payment. This could mislead handlers, create incorrect payment summaries and undermine confidence in the combined claims view.

**Recommended action:** Finance should confirm the unit formally, and IT should update the integration documentation. The application should convert paise to rupees at the integration boundary and display the resulting currency consistently.

**Evidence:**
- `grep "MM-POL-10234" finance-drop/*.csv`
- `python3 pull_claim.py C-1201`

### 3.2 CustomerHub: The policy start date is not consistently synchronised

**What the guide says:** CustomerHub stores a copy of the policy start date from PolicyMaster. The guide states that IT keeps this information synchronised so both systems display the same date.

**What the investigation found:** For claim C-1208, the two systems return different dates for policy `MM-POL-28807`:

| Source | Recorded policy start date |
|---|---|
| CustomerHub | 1 October 2021 |
| PolicyMaster | 1 October 2026 |

This is a five-year discrepancy, not a difference caused by date formatting.

PolicyMaster identifies the policy as ACTIVE and records a 24-month waiting period for joint replacement.

**Why this matters:** Policy start dates can influence waiting-period calculations and eligibility assessments. If a handler relies on the older CustomerHub date, the application could calculate policy duration incorrectly and present misleading information during an assessment.

The discrepancy does not, by itself, establish whether C-1208 should be approved or rejected. The relevant treatment, coverage terms and other policy conditions must still be checked.

**Recommended action:** Underwriting and IT should confirm PolicyMaster as the authoritative source for policy start dates, investigate why the CustomerHub copy differs, and correct the copied record through an authorised process. Until resolved, the application should flag the conflict and use the authoritative PolicyMaster record for policy information.

**Evidence:**
- `python3 pull_claim.py C-1208`
- Meridian's IT guide, which describes CustomerHub's policy date as a synchronised copy.

### 3.3 PolicyMaster: Actual request behaviour differs from the documented allowance

**What the guide says:** PolicyMaster permits 60 requests per minute.

**What the investigation found:** I ran the supplied `check_limit.py` test after allowing the previous request window to clear. The script made 15 sequential requests to PolicyMaster.

- Requests 1–10 succeeded.
- Requests 11–15 were refused.
- The refused requests returned HTTP 429, meaning the service rejected requests because of its rate limit.

The test therefore demonstrated that the documented allowance of 60 requests per minute cannot safely be assumed for this integration.

It does not establish the exact configured limit under every condition. Other users' requests, shared limits or additional service controls may affect the result.

**Why this matters:** A claims application that requests policy information repeatedly could encounter refusals. This may interrupt retrieval, delay handlers and leave a claim screen with incomplete information.

**Recommended action:** IT and the PolicyMaster technical contact should confirm the actual limit, whether it is shared across users, and the expected behaviour when the service refuses requests. The application should avoid unnecessary repeated calls, handle HTTP 429 responses, and retry after an appropriate delay rather than continuously sending requests.

**Evidence:**
- `python3 check_limit.py`
- Meridian's IT guide, which documents the 60-request allowance.

---

## 4. Trusted Sources: Which Policy Start Date Should We Use?

**PolicyMaster should be trusted for the policy start date.**

The IT guide identifies PolicyMaster as the system responsible for policy information, including policy dates and coverage conditions. CustomerHub holds a copied version of the date for customer-related purposes; it is not the authoritative policy record.

For C-1208:

- CustomerHub reports a policy start date of 1 October 2021.
- PolicyMaster reports a policy start date of 1 October 2026.
- The incident date is 20 November 2026.

Using the CustomerHub date would make the policy appear to have been in effect for approximately five years longer than the date recorded by PolicyMaster.

This could materially affect the way a handler evaluates policy duration and applicable waiting periods. For example, where a treatment has a waiting-period condition, using the incorrect start date could produce an incorrect waiting-period calculation.

**The correct system design is to retrieve policy dates and coverage conditions from PolicyMaster, not to select whichever date appears most convenient or recent.** When a copied value conflicts with the authoritative record, the application should display the discrepancy and identify the source of each value.

For the combined claims view, the recommended source-of-truth arrangement is:

| Information required | Authoritative system | Integration consideration |
|---|---|---|
| Claim details and status | ClaimDesk | Retrieve from the claims API |
| Customer name and contact details | CustomerHub | Use for customer information |
| Policy start date and status | PolicyMaster | Do not rely on the CustomerHub copy |
| Covered members and waiting periods | PolicyMaster | Retrieve for coverage assessment |
| Premium payments | Finance | Read the scheduled CSV and convert paise to rupees |

**Important limitation:** The current prototype retrieves policy and claim information and performs basic checks on claim status, policy status and the presence of a premium record. It does not yet establish that the person receiving treatment is a listed covered member or independently validate every coverage condition. A successful basic policy check must therefore not be interpreted as final coverage approval.

*Evidence: `python3 pull_claim.py C-1208`, the other claim retrieval tests, and Meridian's IT guide.*

---

## 5. What We Still Need from IT

The investigation provides enough information to identify the integration approach, but the following points should be confirmed before the application is relied upon operationally.

| Area | Confirmation required | Why it matters |
|---|---|---|
| Finance | Confirm that CSV amounts are in paise and correct the IT guide. | Prevents incorrect premium calculations and displays. |
| CustomerHub | Confirm PolicyMaster as authoritative for policy dates and investigate the C-1208 discrepancy. | Prevents incorrect policy-duration and waiting-period assessments. |
| PolicyMaster | Confirm the actual request limit, whether it is shared, and the expected retry behaviour. | Prevents repeated request failures and interrupted retrieval. |
| Data freshness | Confirm the Finance file publication schedule and how missing or delayed files should be reported. | Prevents a missing payment record from being incorrectly treated as proof of non-payment. |
| Integration access | Confirm that the application can continue using read-only APIs and the scheduled Finance file. | Avoids unnecessary access permissions and changes to operational systems. |

Finance's file is published nightly at 2 a.m. and is documented as containing the previous day's records. Therefore, a payment made during the current day may not appear until the next scheduled file. The absence of a payment in the latest available file should not automatically be treated as proof that the payment was not made.

### Recommended Integration Approach

Based on the systems investigated, the most suitable initial approach is:

1. **Use official APIs wherever available.** Retrieve claims, customer and policy information directly from their respective systems using read-only requests.
2. **Use the scheduled Finance file for payment information.** Validate the file before processing it and convert amounts into rupees.
3. **Preserve source information.** The combined claims view should identify where each field came from so that handlers can understand and verify important information.
4. **Handle failures explicitly.** If a system is unavailable, a file is missing or a request is refused, the application should display that information rather than silently substituting an unverified value.
5. **Keep the handler in control.** The application should organise and explain the information, highlight discrepancies and support assessment. It should not silently make final approval or rejection decisions based on incomplete checks.

Database copies and screen automation are not necessary for the current prototype because the systems already provide official APIs or a scheduled file interface. These alternatives should only be considered if the existing connections prove insufficient and IT authorises an appropriate approach.

---

## 6. Conclusion

The investigation confirms that Meridian's four systems can provide the information needed for a consolidated claims view, but their data and access behaviour must be understood before integration.

The three discrepancies demonstrate different risks: incorrect financial interpretation, conflicting policy information and unexpected service restrictions. Each can affect the reliability or availability of information presented to a handler.

**The priority is not simply to connect four systems. It is to build a dependable view of a claim in which every important value has a trusted source, its limitations are understood, and inconsistencies are visible to the person making the decision.**

All investigation and prototype retrieval activities were read-only. No source-system records were modified.