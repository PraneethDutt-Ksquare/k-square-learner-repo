Hi Farhan,

Thanks for the IT guide. I was mapping Meridian's systems and testing the read-only integrations, and found three points I'd like to confirm.

1. **Finance:** The guide says CSV amounts are in rupees, but policy `MM-POL-10234` shows `1480000` in the file while the correct premium is ₹14,800. Could you confirm the amount is stored in paise and update the guide? You can check with `grep "MM-POL-10234" finance-drop/*.csv`.

2. **CustomerHub:** The guide says policy start dates stay synchronised, but C-1208 shows `2021-10-01` in CustomerHub and `01/10/2026` in PolicyMaster. Could you confirm PolicyMaster is authoritative and arrange a read-only correction of the CustomerHub copy?

3. **PolicyMaster:** The guide documents 60 calls per minute, but my test received HTTP 429 after 10 successful calls (calls 11–15 were refused). Could you confirm the actual limit for our integration?

I have not changed any source-system data. Read-only clarification and corrections are all I need.

Thanks!