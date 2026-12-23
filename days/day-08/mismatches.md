# Meridian Mutual — IT Guide Discrepancy Report

**Investigation:** Verification of the Meridian Mutual IT Systems Guide (Version 2.1, March 2022)  
**Systems investigated:** Finance, CustomerHub, PolicyMaster  
**Investigator:** Claims Technology Team  
**Evidence date:** 23 December 2026

## Executive Summary

Three discrepancies were identified between the IT guide and the behaviour or data observed in Meridian's systems.

| # | System | Documented information | Actual observation | Operational significance |
|---|---|---|---|---|
| 1 | Finance | Premium amounts are stored in rupees. | Raw amounts require division by 100 to obtain the correct rupee value. | Financial amounts can be overstated by 100 times. |
| 2 | CustomerHub | Policy start dates are synchronised with PolicyMaster. | The same policy has different start dates in the two systems. | Incorrect dates can affect eligibility and waiting-period assessments. |
| 3 | PolicyMaster | Allows 60 calls per minute. | In the controlled test, requests began receiving HTTP 429 after 10 successful calls. | Applications may encounter unexpected request failures. |

---

## Mismatch 1 — Finance CSV Amount Is Stored in Paise, Not Rupees

**System:** Finance / FinPay

### What the IT guide says

Section 4 of the IT guide states:

> The `amount` column contains the premium received, in rupees (for example 14800).

This documentation indicates that the raw CSV amount can be interpreted directly as an INR value.

### What I observed

I inspected the Finance CSV record for policy `MM-POL-10234`.

**Command executed:**

```bash
grep "MM-POL-10234" finance-drop/*.csv
```

**Actual output:**

```text
MM-POL-10234,2026-27,1480000,14/02/2026,FP-88100
```

The raw amount is `1480000`.

I then cross-checked the record using the claim retrieval script:

```bash
python3 pull_claim.py C-1201
```

The script displays:

```text
Premium paid: Rs 14,800 on 14/02/2026 (receipt FP-88100)
```

The observed value is consistent with converting the raw amount from paise to rupees:

\[
1,480,000 \div 100 = ₹14,800
\]

Therefore, the CSV stores the premium amount in **paise**, despite the IT guide describing the field as rupees.

### What would go wrong if we trusted the guide?

A program following the documentation would interpret `1480000` as ₹14,80,000 instead of ₹14,800.

This would create a 100-fold overstatement of the premium received.

Potential consequences include:

- Incorrect financial reporting and premium reconciliation.
- Incorrect comparisons between premium amounts and policy values.
- Misleading information presented to claims handlers.
- Incorrect downstream business decisions based on financial data.

### Recommended corrective action

1. Correct the IT guide to explicitly state that the CSV `amount` field is stored in paise.
2. Update all consuming applications to divide the raw amount by 100 before displaying or processing it as INR.
3. Add a validation test using a known receipt, such as FP-88100, to prevent future unit-conversion errors.

---

## Mismatch 2 — CustomerHub Contains a Policy Start Date That Differs From PolicyMaster

**System:** CustomerHub and PolicyMaster

**Affected customer:** Sneha Kulkarni  
**Policy number:** MM-POL-28807

### What the IT guide says

Section 2 of the IT guide states that:

- CustomerHub stores a copy of the policy start date from PolicyMaster.
- IT keeps this copied date up to date.
- Both systems should therefore always show the same start date.
- Staff can use either system to answer policy-date questions.

This establishes an expectation that the two systems contain consistent policy start dates.

### What I observed

I retrieved claim `C-1208` and compared the policy start dates returned by both systems.

**Command executed:**

```bash
python3 pull_claim.py C-1208
```

**CustomerHub response:**

```text
CustomerHub
  Customer:          Sneha Kulkarni, Pune, phone 96xxxxxx71
  Policy start:      2021-10-01
```

**PolicyMaster response:**

```text
PolicyMaster
  Policy:            MM-POL-28807, Health Secure Plus, ACTIVE
  Policy start:      01/10/2026
```

Both records refer to the same policy number, `MM-POL-28807`.

The dates use different display formats, but this is not merely a formatting difference:

- CustomerHub: 1 October 2021.
- PolicyMaster: 1 October 2026.

The difference is five years.

### What would go wrong if we trusted the guide?

A claims handler relying on CustomerHub under the assumption that its policy dates are always synchronised could use an incorrect policy start date.

This could affect:

- Determining whether a policy was active when an incident occurred.
- Calculating applicable waiting periods.
- Assessing whether a customer or treatment meets policy eligibility requirements.
- Explaining policy details to customers and making consistent claims decisions.

For this particular claim, the incident date is 20 November 2026. The two different start dates could materially affect the interpretation of policy history and applicable waiting periods.

### Which system should be trusted?

According to Section 3 of the IT guide, PolicyMaster is the trusted source for policies and what they cover.

Therefore, PolicyMaster should be used as the authoritative reference for the official policy start date while the discrepancy is investigated.

CustomerHub should not be assumed to contain the current policy date merely because the guide claims that synchronisation is automatic.

### Recommended corrective action

1. Escalate policy `MM-POL-28807` to the relevant PolicyMaster/Underwriting contact for verification.
2. Ask IT and the CustomerHub owner to investigate why the copied policy date differs.
3. Confirm the correct effective date using the authoritative policy record and supporting business records.
4. Correct the CustomerHub copy only after the authoritative date has been verified.
5. Introduce a reconciliation check to identify future policy-date differences between the two systems.

No source-system records were modified during this investigation.

---

## Mismatch 3 — PolicyMaster Rejects Requests Before the Documented 60-Call Limit

**System:** PolicyMaster

### What the IT guide says

Section 3 of the IT guide states:

> Call limit: 60 calls per minute for all users together.

The documentation suggests that applications can make requests within this limit without being refused due to rate limiting.

### What I observed

I inspected the supplied rate-limit test script:

```bash
cat check_limit.py
```

The script makes 15 consecutive read-only requests to the same PolicyMaster endpoint:

```text
http://localhost:8003/policy?no=MM-POL-23310
```

I then executed the test:

**Command executed:**

```bash
python3 check_limit.py
```

**Actual output:**

```text
Call  1: answered in 1.0 s
Call  2: answered in 1.0 s
Call  3: answered in 1.0 s
Call  4: answered in 1.0 s
Call  5: answered in 1.0 s
Call  6: answered in 1.0 s
Call  7: answered in 1.0 s
Call  8: answered in 1.0 s
Call  9: answered in 1.0 s
Call 10: answered in 1.0 s
Call 11: refused (429): TOO MANY CALLS. TRY LATER.
Call 12: refused (429): TOO MANY CALLS. TRY LATER.
Call 13: refused (429): TOO MANY CALLS. TRY LATER.
Call 14: refused (429): TOO MANY CALLS. TRY LATER.
Call 15: refused (429): TOO MANY CALLS. TRY LATER.

10 calls answered, 5 refused, in less than one minute.
```

The system successfully answered the first 10 requests but returned HTTP 429 (Too Many Requests) for the next five.

This demonstrates that the documented 60-call allowance cannot safely be assumed for this test environment.

**Important limitation:** This single test establishes that requests were refused after 10 successful calls in this run. It does not independently establish the exact configured rate limit under every usage condition. The test script also warns that calls made during the preceding minute count toward the limit.

### What would go wrong if we trusted the guide?

An application designed around the documented allowance of 60 requests per minute could exceed the actual threshold and receive HTTP 429 responses.

This could cause:

- Incomplete policy retrieval.
- Failed or interrupted claims assessments.
- Missing policy information in a handler's consolidated claim view.
- Repeated retries that generate additional load on PolicyMaster.
- Increased delays for other users, including branch offices sharing the service.

This is particularly important because PolicyMaster is a shared legacy system used by multiple teams.

### Recommended corrective action

1. Ask the PolicyMaster technical contact, Raghav Iyer, to confirm the actual rate-limit configuration.
2. Correct the IT guide once the configured limit has been verified.
3. Ensure applications handle HTTP 429 responses gracefully rather than treating them as successful policy retrievals.
4. Implement request pacing, sensible retry delays and backoff.
5. Avoid unnecessary repeated requests by caching policy information where appropriate and permitted.
6. Coordinate any higher-volume integration with the PolicyMaster owner before deployment.

---

## Investigation Conclusion

The investigation identified three documentation or system-consistency problems:

1. **Finance:** The documented currency unit is incorrect. The observed CSV amount is in paise and must be divided by 100 to obtain INR.
2. **CustomerHub:** The documented synchronisation guarantee is not reliable. Policy `MM-POL-28807` has conflicting start dates in CustomerHub and PolicyMaster.
3. **PolicyMaster:** The documented 60-call allowance was not supported by the observed test. The service returned HTTP 429 after 10 successful calls in that run.

These findings demonstrate why integrations should be validated against actual system responses rather than relying exclusively on written documentation.

**Investigation safety:** All commands used in this investigation were read-only. No customer, claim, policy or financial records were changed.

**Outstanding actions:** Finance documentation correction, CustomerHub date reconciliation, and confirmation of PolicyMaster's actual rate-limit configuration.