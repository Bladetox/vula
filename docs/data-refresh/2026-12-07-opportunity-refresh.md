# Vula opportunity refresh audit: 7 December 2026

## Scope

This was the December first-Monday review of the live Vula Supabase project. The objective was to align the public directory with Vula's promise: free access to current, actionable funding opportunities, with official eligibility information and application routes.

## Live database result after refresh

- Total opportunity records: **41**
- Public, verified opportunities: **22**
- Public, unverified opportunities: **0**
- Unpublished pending verification or a new intake: **19**
- Expired or closed records remaining: **0**
- Public records missing `last_verified_at`: **0**
- Public records missing `next_review_at`: **0**

All currently published opportunities have a last-verified date of 7 December 2026. Most have a next review date of 4 January 2027. Time-sensitive calls have earlier review dates.

## Deleted from the database

Expired and closed records were deleted, along with their industry and stage join rows. They were not retained as public “closed” listings.

- Absa Youth Entrepreneurship Fund (two duplicate records)
- MerSETA Discretionary Grant 2026/27
- SAMRO Music Creation Support Fund
- Asset Assist Programme (expired call)
- Energy Bounce Back Loan Guarantee Scheme (closed)
- Manufacturing Competitiveness Enhancement Programme (closed)
- Standard Bank Kasi SME Pitch Challenge 2026 (expired call)
- Construction Sector Support Fund (closed application window)

## New public opportunities added

- Peo Pele Youth Fund (Youth Challenge Fund): one record, not two. SEDFA's current page uses Peo Pele as the fund name and Youth Challenge Fund in the application section. The current published amount is R250,000 to R5 million; older R2m/R15m descriptions are noted as unconfirmed.
- Amavulandlela Funding Scheme: SEDFA credit facilities from R50,000 to R15 million for qualifying disability-owned enterprises, prime minus 5%.
- Informal Micro Enterprises Development Programme (IMEDP): 100% grant support for approved basic equipment/tools after required business development training; no published per-applicant ceiling.
- develoPPP Ventures (South Africa, Q4 2026): €100,000 non-dilutive capital, with at least equal matching investment, closing 31 December 2026.
- FoodBev SETA Discretionary Grant 2027/28 (first window): skills-development grant for eligible food/beverage manufacturing employers and public institutions, closing 7 December 2026.

## Existing records refreshed

The current public records were refreshed against official pages or call documents, including:
- SEDFA Direct Lending, TREP, SEMSP and CDSP
- Spaza Shop Support Fund
- NYDA Grant Programme
- NEF funding and application guidance
- IDC Growth Funding and Agro-Processing/Agriculture
- Western Cape Tourism Growth Fund
- SPII
- Absa Empowerment Finance and SME Contract Finance
- FNB Business Loan
- Yoco Capital
- Bridgement Invoice Finance
- Merchant Capital Cash Advance
- Peach Payments was subsequently unpublished because its product-specific application URL redirected to the generic Peach Payments homepage.

Important eligibility corrections:
- TREP's public page and SEDFA FAQ contain conflicting R1m and R3m terms. Vula shows the discrepancy and does not present either figure as settled.
- TREP's published eligibility requires CIPC registration; Vula does not label it as open to unregistered informal traders.
- Spaza Shop Support Fund's CIPC transition rule is amount-dependent, with registration required within six months above R80,000.
- NYDA's public page does not state a universal CIPC requirement for every applicant type.
- SEDFA's new applications start through OneSEDFA, while some programme-specific pages still link to the legacy SMME portal. Vula links to the official programme instructions and notes the discrepancy where relevant.
- Tourism Growth Fund's R7m is the total 2026/27 programme allocation, not the amount available to every applicant.
- IDC's R1m to R1bn range is the general project range, not a promise of a particular award.

## Unpublished until re-verified or a current intake is announced

- BBSDP Cost-Sharing Grant
- Black Industrialists Programme
- GoTyme Business Advance
- IDC Clothing and Textiles Competitiveness Programme
- IDC General Business Funding (duplicate/general record; IDC Growth Funding remains the public entry)
- IDF Capital SME Funding
- Imbali For Her (seasonal; no current round confirmed)
- Isivande Women's Fund
- Lula Business Cash Advance
- Nedbank Business Hub SME Finance
- Old Mutual Masisizane Fund
- Peach Payments Business Funding (current product-specific application URL redirects to the generic homepage)
- SAB Foundation Enterprise Development Programme (seasonal; no current round confirmed)
- Sanlam Enterprise and Supplier Development Programme
- SEDA Product Testing Grant
- Seda Technology Programme
- Small Business Guarantee Facility / Khula (not a direct applicant-facing grant; guarantee support is delivered through partner lenders)
- TIA Industry Matching Fund (old pilot; no current application window confirmed)
- TIA Seed Fund (current public intake not confirmed)

Unpublished does not mean permanently closed. These records must not appear in the public directory until a current official source and application route are verified.

## Database safety function

Migrations `20261207121744_prune_expired_funding_opportunities.sql` and `20261207122147_use_south_african_date_for_expiry_pruning.sql` add the service-role-only function and ensure its date comparison uses Africa/Johannesburg:

```sql
select public.prune_expired_funding_opportunities();
```

It deletes any opportunity marked closed or whose deadline is earlier than the current South African calendar date, plus its industry and stage joins. It is not callable by public, anonymous or authenticated users.

The public website also filters expired opportunities out of every listing query and returns not-found for expired direct detail URLs, so the site does not rely only on the monthly database cleanup.

## Next review

**Monday, 4 January 2027.**

FoodBev's first-window call should be deleted after its 7 December closing date. develoPPP Ventures should be rechecked before 31 December. If any new extension is announced, only update the deadline after confirming it on the funder's official site.

## Verification limitation

The 19 unpublished records have not been presented as currently open. They require a further official-source and application-route check before republication. No public unverified records remain.
