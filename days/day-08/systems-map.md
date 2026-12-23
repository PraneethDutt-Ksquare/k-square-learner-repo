# Meridian's Systems Map

**Purpose:** Document the four systems used by Meridian's claims team, how applications can retrieve their information, which source should be trusted, and what to do if an integration fails.

**Investigation date:** 23 December 2026

## The connection ladder

1. **Official API:** The system provides an interface intended for programmatic access.
2. **Database copy:** Read-only access to a copy of the database, never the live database.
3. **File drop:** The system publishes files to a shared folder on a schedule.
4. **Screen automation:** A robot interacts with the user interface. Use only when better integration methods are unavailable.

---

## ClaimDesk

- **What it holds:** All claims, including claim ID, customer ID, policy number, claim type, claimed amount, incident date, received date and claim status.

- **Trusted source for:** Claim information and claim status. The IT guide identifies ClaimDesk as the authoritative source for claims and their status.

- **Owner (who says yes to access):** Claims Operations. The IT team is the technical contact.

- **How we connect (ladder step and how):** Step 1 — Official API. ClaimDesk exposes a JSON-based HTTP API:
  - `GET /claims` retrieves the list of claim IDs.
  - `GET /claims/{claim_id}` retrieves an individual claim.
  - Our integration uses read-only HTTP GET requests.

- **How fresh is the data:** Retrieved directly from ClaimDesk when the API is called. The guide does not specify a freshness SLA or guarantee beyond the system providing the current claim record.

- **Does the IT guide match what you saw?** Yes, for the fields and API behaviour tested. Running `python3 pull_claim.py C-1201` successfully returned the claim type, amount, incident date, received date and status. The other tested claims also returned their expected information.

- **Exit plan:** If the API becomes unavailable, times out or changes its response format:
  1. Stop processing claims that depend on the missing information.
  2. Record the affected claim IDs and the error.
  3. Contact Claims Operations and the IT team.
  4. Retry only after checking availability, using sensible delays.
  5. Do not substitute an unverified source for claim status.

---

## CustomerHub

- **What it holds:** Customer records, including customer ID, name, city, phone number, date the customer became a customer, and associated policy records.

- **Trusted source for:** Customer contact details, particularly customer name, city and phone number.

- **Owner (who says yes to access):** Sales and Service.

- **How we connect (ladder step and how):** Step 1 — Official API. CustomerHub provides a JSON-based HTTP API:
  - `GET /customers/{customer_id}` retrieves a customer's information.
  - Our integration retrieves customer information using the customer ID obtained from ClaimDesk.

- **How fresh is the data:** Retrieved from CustomerHub when the API is called. The guide does not specify an exact freshness SLA. Policy dates are copied from PolicyMaster and are expected by the guide to remain synchronised.

- **Does the IT guide match what you saw?** Partially. Customer information and the API worked as documented. However, the claim `C-1208` revealed a policy-date discrepancy:
  - Policy number: `MM-POL-28807`.
  - CustomerHub policy start: `2021-10-01`.
  - PolicyMaster policy start: `01/10/2026`.

  The guide claims both systems always show the same policy start date. This observation disproves that guarantee.

- **Exit plan:** If CustomerHub is unavailable, contact Sales and Service and the IT team. Do not invent customer information or use stale contact details without identifying them as unverified. For policy start dates, use PolicyMaster as the authoritative source and escalate any discrepancies for reconciliation.

---

## PolicyMaster

- **What it holds:** Policy records, including policy number, policyholder, product, status, official start date, sum insured, members covered and waiting periods.

- **Trusted source for:** Policy information and coverage terms, including policy status, start date, sum insured, covered members and waiting periods.

- **Owner (who says yes to access):** Underwriting. The technical contact is Raghav Iyer, identified in the IT guide as the person who knows the system well.

- **How we connect (ladder step and how):** Step 1 — Official API. PolicyMaster provides an older XML-based HTTP service:
  - `GET /policy?no={policy_no}` retrieves an individual policy.
  - Our integration uses read-only HTTP GET requests and parses the XML response.
  - The guide states that the service has a shared call limit of 60 calls per minute.
  - The guide also explicitly prohibits new programs from writing to PolicyMaster.

- **How fresh is the data:** Retrieved directly from PolicyMaster when requested. The guide does not specify a freshness SLA. Its actual response availability is subject to the service's shared request limit.

- **Does the IT guide match what you saw?** Partially.
  - The XML API successfully returned policy information for the tested claims.
  - PolicyMaster confirmed the policy start date discrepancy for `MM-POL-28807`.
  - The rate-limit test, `python3 check_limit.py`, returned HTTP 429 errors for calls 11–15 after the first 10 calls succeeded. This conflicts with the documented expectation of 60 calls per minute. The exact configured limit still needs confirmation from the system owner.
  - The guide's restriction against writing to PolicyMaster must be respected.

- **Exit plan:** If PolicyMaster becomes unavailable or returns HTTP 429:
  1. Stop making unnecessary requests.
  2. Do not repeatedly retry without delays.
  3. Use sensible request pacing, backoff and caching where permitted.
  4. Contact Raghav Iyer or Underwriting to confirm service availability and the actual call limit.
  5. Do not replace authoritative policy information with an unverified CustomerHub copy.
  6. Never write to PolicyMaster from the new integration.

---

## Finance file (from FinPay)

- **What it holds:** Premium payments received during the current year, with one row per payment. The CSV contains policy number, policy year, amount, payment date and receipt number.

- **Trusted source for:** Actual premium payments received. The IT guide identifies Finance as the authoritative source for money received.

- **Owner (who says yes to access):** Finance.

- **How we connect (ladder step and how):** Step 3 — File drop.
  - FinPay does not provide an API for other teams.
  - It publishes a CSV file to the shared `finance-drop` folder every night at 2 AM.
  - Files follow the naming convention `premiums_paid_YYYY-MM-DD.csv`.
  - Our integration reads the latest available CSV and filters records using the policy number.

- **How fresh is the data:** The file is complete for the previous day. Payments made today will appear in the following day's file. This means the Finance data is not real-time.

- **Does the IT guide match what you saw?** Partially.
  - The scheduled CSV file and its columns matched the documented file-based integration.
  - However, the documented currency unit is incorrect.
  - For policy `MM-POL-10234`, the CSV contained a raw amount of `1480000`, while the correct premium displayed by the claim retrieval script was Rs 14,800.
  - Therefore, the raw amount is stored in paise, not rupees as stated in the guide.
  - The integration must divide the raw amount by 100 before displaying it as INR.

- **Exit plan:** If the expected daily file is missing, malformed or incomplete:
  1. Do not assume the premium has not been paid.
  2. Check whether the latest scheduled file has arrived.
  3. Contact Finance to verify the payment information.
  4. Record the date of the last successfully processed file.
  5. Resume processing after the file has been verified.
  6. Validate the amount conversion and receipt details before using financial data.

---

## The decision: one trusted source for each piece of data

| Piece of data | Trusted source | Why |
|---|---|---|
| Claim status | ClaimDesk | The IT guide explicitly identifies ClaimDesk as the trusted source for claims and their status. |
| Customer's phone | CustomerHub | CustomerHub is the authoritative source for customer contact details. |
| Policy start date | PolicyMaster | PolicyMaster is the authoritative source for policy records and policy terms. The C-1208 investigation demonstrated that CustomerHub's copied date can be incorrect. |
| Premium paid | Finance / FinPay | Finance is the authoritative source for money received. Its CSV is the payment record, but the amount must be converted from paise to rupees. |

---

## Overall Integration Design Recommendations

1. Use official APIs for ClaimDesk, CustomerHub and PolicyMaster wherever available.
2. Use the scheduled Finance CSV because FinPay does not provide an API for other teams.
3. Treat each system according to its authoritative data ownership rather than assuming that duplicated fields are equally reliable.
4. Validate incoming data, date formats, currency units and required fields before displaying or using them.
5. Respect PolicyMaster's shared rate limit and handle HTTP 429 responses safely.
6. Do not use screen automation when an official API or scheduled file integration is available.
7. Do not write to systems that only permit read-only integration.
8. Escalate inconsistencies to the appropriate system owners instead of silently correcting or overwriting source data.

**Conclusion:** A reliable claims integration should retrieve each piece of information from its authoritative system, account for the limitations of each connection method, and clearly identify missing, stale or inconsistent information. The IT guide is a starting point, not a substitute for validating actual system behaviour.