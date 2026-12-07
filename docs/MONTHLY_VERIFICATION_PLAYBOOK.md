# Vula monthly opportunity verification playbook

## Vula's public promise

Vula is a free-to-use South African funding directory. It solves a practical problem: funding information is scattered across government, development-finance, corporate and programme websites, and people often waste time following expired calls or broken application links.

Vula is not a funding broker and does not promise approval. It brings current opportunities together, explains who may qualify, distinguishes grants from repayable finance, and points applicants to the official source and application route.

**The public directory must contain opportunities a visitor can still pursue. Expired opportunities do not remain in the public directory.**

## Monthly review rhythm

**Review day:** first Monday of every month.  
**Next scheduled review after this update:** Monday, 4 January 2027.

If the first Monday is a public holiday or an official portal is unavailable, complete the review on the next working day and record the actual date.

### 1. Review every published opportunity

For every published record, open the official programme source and the exact application destination. Do not rely on an old article, a search result snippet or the funder's general homepage.

Check and update:

1. Programme title and responsible funder.
2. Whether the programme is still operating.
3. Whether applications are being accepted now.
4. Closing date, time and timezone, or official evidence that intake is rolling/no fixed deadline.
5. The exact application URL. Test the destination itself.
6. Eligibility: province/geography, age, ownership, sector, turnover, stage, registration and trading history.
7. Funding type: grant, loan, blended finance, equity, guarantee, prize, revenue-based advance or non-financial support.
8. Amount: minimum, maximum, total programme allocation, individual award, or amount determined by assessment.
9. Required documents and matching-funding/own-contribution requirements.
10. Differences between programme page, FAQ, PDF, application portal and current call notice.
11. Last verified date and next review date.

### 2. Public status rules

- **Open:** official current evidence confirms that applications are accepted now.
- **Ongoing / rolling:** official evidence explicitly confirms ongoing or rolling intake. A missing deadline alone does not prove rolling intake.
- **Seasonal:** a recurring programme, but no current round is confirmed. Do not show it as an active opportunity.
- **Pilot:** only use where the funder describes a current pilot and the intake is confirmed.
- **Paused / unconfirmed:** official sources conflict, the portal is broken, or current intake cannot be confirmed. Unpublish it until resolved.

### 3. Expired means delete, not archive

When an application closing date has passed:

1. Delete the opportunity from `funding_opportunities`.
2. Delete its related rows from `opportunity_industries` and `opportunity_stages`.
3. Remove any hard-coded homepage spotlight, campaign tile or other reference to it.
4. Do not leave it in the public directory with a “closed” badge or dead Apply button.
5. Do not keep a public archive of expired opportunities. Vula exists to help people find opportunities they can still pursue.

The website must also guard against stale links between monthly reviews: expired records must be excluded from every public listing query, and an old direct detail URL must return not-found.

The database function `public.prune_expired_funding_opportunities()` removes records whose status is closed or whose deadline is earlier than the current South African calendar date, including their industry and stage joins. Run it as an authorised service-role/admin operation during the monthly review, and after any urgent deadline cleanup. It is not exposed to public/anonymous/authenticated users.

### 4. Application link protocol

For every published opportunity:

- Open the official programme information page.
- Follow the funder's own Apply link.
- Confirm the destination loads and is the correct current application route.
- Check for expired forms, 404s, obsolete portals, redirects to unrelated services and legacy login pages.
- If a programme-specific page still points to a legacy portal while the funder says new applications use a new platform, record the discrepancy and link to the safest official route. Do not guess a URL.
- If the official source page is accessible but its application portal cannot be verified, unpublish the opportunity until resolved.

### 5. Eligibility accuracy

Do not use blanket labels such as “informal businesses qualify” or “CIPC required” where the rule varies by programme or funding tier.

Record the exact stage at which registration is required:
- at enquiry;
- at application;
- before approval/contracting;
- before disbursement; or
- no requirement stated by the official source.

Important current examples:

- TREP is marketed as support for informal, micro and small township/rural enterprises, but the current eligibility section states that the applicant must be an entity registered with CIPC. Vula must not imply that an unregistered informal trader can apply without formalising.
- Spaza Shop Support Fund states that CIPC is optional depending on the funding amount, but is required within six months for support above R80,000. Municipal registration is required; SARS registration has a stated transition period.
- NYDA's public grant page does not state a universal CIPC requirement for every applicant type. Explain the public criteria and tell applicants to confirm entity requirements for their grant tier.
- Peo Pele Youth Fund, Youth Challenge Fund and SEDFA direct lending list CIPC registration requirements.

### 6. Research discrepancies and conflicting official information

When Vula finds inconsistent information across official programme sources, disclose it on the opportunity detail page. Do not silently select the larger amount, newer-looking figure or most favourable eligibility interpretation.

Use the database field `research_conflict_note` for a concise, plain-language notice. State what conflicts, identify the official sources or sections where possible, explain which details are affected, and tell applicants to check the official programme website and confirm directly with the administering organisation before relying on the information. Link the official source from the notice. Keep the note until the funder resolves the discrepancy, then update or clear it during verification.

Suggested public wording:

> Research has found inconsistencies between information published by official sources. Please check the official programme website for the latest information and confirm the current requirements directly with the administering organisation before applying.

Do not treat a disclaimer as permission to publish a broken or unverified application route. If the conflict prevents Vula from confirming that the programme is currently accepting applications, unpublish the opportunity until resolved.

### 7. Monthly database fields

Each opportunity should have:
- `last_verified_at`: the date Vula checked the programme details and official application route.
- `next_review_at`: the date the next review is due.
- `source_verified`: whether the official source is confirmed.
- `data_verified`: whether the public details are checked and accurate.

`updated_at` is not a substitute for `last_verified_at`.

The website only displays published, data-verified opportunities. The card and detail page show the last verified date. The detail page displays `research_conflict_note` whenever it is populated.

### Repository and Supabase migration sync

The Git repository is the source of truth for schema changes. Do not make production schema changes directly in the Supabase SQL editor. Add a versioned SQL migration to `supabase/migrations/`, review it, and merge it to `main`. The GitHub Actions workflow `.github/workflows/supabase-migrations.yml` applies committed migrations to the linked production project after migration changes reach `main`.

Configure these GitHub Actions repository secrets before relying on automatic deployment:
- `SUPABASE_ACCESS_TOKEN`: a Supabase personal access token with access to the Vula project.
- `SUPABASE_DB_PASSWORD`: the Vula database password.
- `SUPABASE_PROJECT_ID`: `cafryjzkjrhvftklalas`.

After every migration deployment, verify the Supabase migration history against the migration filenames in the repository. A successful GitHub commit alone does not prove that the remote database has applied the migration. Do not claim the two are synced until the migration version and resulting schema have been checked.

### 8. December 2026 official-source findings

**SEDFA / OneSEDFA**
- SEDFA is the national entry point for direct and wholesale MSME finance and business support.
- New funding applications start through OneSEDFA. The legacy SMME Portal is for applications submitted before OneSEDFA was introduced.
- Typical preparation documents listed by SEDFA include CIPC registration, certified owner IDs, three to six months of bank statements, latest financial statements, a quote/invoice/contract and SARS tax clearance.
- SEDFA states that direct lending products generally range from R50,000 to R15 million, depending on programme.

**TREP**
- The current TREP page's “What is new” section states up to R3 million, with 60% loan and a grant portion up to 40%, 5% fixed pricing up to R1 million, 8% above R1 million, repayment up to 60 months and a moratorium up to six months.
- The same page's detailed financial-package section still states R1 million maximum, a 50% grant capped at R100,000, 5% interest and 36 months. The SEDFA homepage FAQ also continues to show the older R1 million figure.
- Vula must show this contradiction plainly and advise applicants to confirm the currently applicable terms directly with SEDFA. Do not present R3 million as an uncontested settled limit.
- The current eligibility section requires a CIPC-registered entity, 100% South African ownership, township/rural location, SARS registration, a valid business bank account and active owner involvement.

**Spaza Shop Support Fund**
- Current eligibility requires South African ownership, township/rural location, municipal registration and owner management.
- CIPC is optional depending on funding amount, with registration required within six months for support above R80,000.
- SARS registration is required, with a six-month transition period described.
- The fund's support package and blend should be explained carefully and not simplified into “R100,000 grant”.

**NYDA Grant Programme**
- Non-repayable grant support for qualifying applicants aged 18–35.
- The public programme page states a lifetime cap of R200,000 per applicant, or R250,000 for qualifying agriculture/technology cooperatives, and turnover thresholds.
- Business Management Training, a pitch and due diligence form part of the process.
- Use the current ERP portal and official NYDA page.

**Peo Pele Youth Fund / Youth Challenge Fund**
- Peo Pele lists youth-owned enterprise funding from R250,000 to R5 million, with CIPC registration, 100% South African ownership and active involvement requirements.
- The Youth Challenge Fund lists blended finance up to R2 million for start-ups and up to R15 million for growth enterprises, with age 18–35 and CIPC/ownership requirements.
- Do not merge these into one record or assume their terms are identical.

**Amavulandlela Funding Scheme**
- SEDFA credit facilities of R50,000 to R15 million for qualifying enterprises with at least 50% plus one ownership by entrepreneurs with verified disabilities.
- Prime minus 5% interest and repayment up to 60 months.
- This is repayable credit, not a grant.

**IMEDP**
- DSBD describes a 100% grant for approved basic equipment/tools after business management training.
- Public criteria include South African and black-owned informal/micro enterprise, at least three months trading, certified IDs, proof of banking and mandatory training.
- The published page does not state a fixed award ceiling or closing date; confirm intake availability with SEDFA.

**Tourism Growth Fund (Western Cape)**
- R7 million total allocation for 2026/27.
- Official page states applications are open on a rolling basis until the budget is fully allocated.
- Applicants must be registered tourism businesses/SMMEs or eligible public/industry bodies in the Western Cape, have at least two years of operation, be tax compliant and meet co-funding requirements where applicable.
- The current application portal is https://wcgfunding.westerncape.gov.za/landing.

**FoodBev SETA**
- The first 2027/28 discretionary grant window opened 9 November and closes 7 December 2026.
- Eligible applicants include levy-paying and non-levy-paying employers in food and beverage manufacturing, public TVET/CET colleges, public universities and universities of technology.
- This is skills-development funding with grant amounts per learner and intervention, not general working capital. Applications are submitted through SIMS or the manual route in the official call PDF.

**develoPPP Ventures**
- The current Q4 2026 call includes South Africa and closes 31 December 2026.
- It offers €100,000 non-dilutive capital for innovative, revenue-generating start-ups with measurable development impact, but requires at least equal matching investment by disbursement.
- Applicants need proof of concept, initial revenue, at least one annual financial statement, a viable financial plan and local registration by contract conclusion. This is not pre-revenue idea-stage funding.

**IDC**
- IDC's current funding hub states a project funding range of R1 million to R1 billion.
- Funding is sector-specific and generally repayable or structured finance, not a universal grant.
- Agro-processing and agriculture applicants should show industrial capacity, economic viability, job impact, risk-sharing and a strong business plan.

**NEF**
- NEF's general funding range is R250,000 to R75 million across products.
- Applications are assessed on black ownership, management involvement, viability, job creation, compliance, product-specific criteria and repayment/return.
- Do not market general NEF funding as an informal-trader grant.

**SPII**
- The dtic's Support Programme for Industrial Innovation has a Product Process Development grant up to R2 million and a Matching Scheme grant up to R5 million, with grant percentages depending on ownership and applicant category.
- It is for qualifying technology/product/process development, not ordinary working capital.

**BISP and closed programmes**
- DSBD's current BISP page states that applications are closed. Do not show BISP as open until a new call and deadline are officially announced.
- Construction Fund and expired Asset Assist, MerSETA, SAMRO and other closed calls are deleted from the public database rather than retained as closed listings.

### 9. Monthly publishing checklist

- [ ] Every published record was reviewed against an official source.
- [ ] Every application route was opened and checked.
- [ ] All expired opportunities were deleted, including their industry/stage joins.
- [ ] No closed or past-deadline record appears in the homepage, directory, finder or detail route.
- [ ] Seasonal programmes without a confirmed current intake are unpublished.
- [ ] Unverified records are unpublished.
- [ ] Amounts and funding types are labelled accurately.
- [ ] Any unresolved official-source conflict is disclosed using `research_conflict_note`.
- [ ] Repo migration files and the linked Supabase migration history are in sync.
- [ ] Informal/sole-proprietor eligibility is specific and stage-based.
- [ ] Last verified and next review dates are populated.
- [ ] TikTok copy includes only currently actionable opportunities and is short enough for the platform.

## January 2027 content angle

**“Get funding-ready before the next window opens.”**

Explain the practical preparation steps:
- ID and proof of business/location;
- business bank statements;
- CIPC and SARS documents where the programme requires them;
- latest financials or management accounts;
- supplier quotations, invoices or signed contracts;
- a clear use-of-funds plan and cash-flow forecast.

Remind viewers that document requirements differ by programme. January content should also explain the difference between grants, loans, blended finance, guarantees and revenue-based advances.

## January 2028 outlook

No specific January 2028 funding windows or dates are published in the research reviewed for this update. Do not predict opening dates based on past cycles.

Monitor SEDFA/OneSEDFA, NYDA, NEF, IDC, DSBD, provincial departments, SETAs and sector-specific agencies. Publish a 2028 call only when the funder has announced a current round, deadline and application route.

Potential editorial series:
- planning for annual funding cycles;
- grant versus loan versus blended finance;
- building an application-ready document pack;
- formalisation pathways for informal businesses;
- checking official portals and avoiding paid “guaranteed funding” intermediaries.

## Official sources checked on 7 December 2026

- SEDFA: https://www.sedfa.org.za/
- SEDFA Financial Support: https://www.sedfa.org.za/financial-support/
- SEDFA TREP: https://www.sedfa.org.za/trep/
- SEDFA Peo Pele Youth Fund: https://www.sedfa.org.za/peo-pele/
- SEDFA Amavulandlela: https://www.sedfa.org.za/amavulandlela-funding-scheme/
- SEDFA Small Enterprise Manufacturing Support: https://www.sedfa.org.za/sems/
- OneSEDFA registration: https://www.onesedfa.org.za/en-za/register
- Spaza Shop Support Fund eligibility: https://www.spazashopfund.co.za/eligibility-criteria/
- Spaza Shop Support Fund how to apply: https://www.spazashopfund.co.za/how-to-apply/
- NYDA Grant Programme: https://www.nyda.gov.za/Products-Services/NYDA-Grant-Programme.html
- DSBD IMEDP: https://www.dsbd.gov.za/informal-micro-enterprises-development-programme-imedp/
- DSBD CDSP: https://www.dsbd.gov.za/co-operative-development-support-programme-cdsp/
- NEF funding solutions: https://www.nefcorp.co.za/funding-solutions/
- IDC funding solutions hub: https://www.idc.co.za/funding-solutions-hub/
- IDC agro-processing and agriculture: https://www.idc.co.za/agro-processing-agriculture/
- Western Cape Tourism Growth Fund: https://www.westerncape.gov.za/edat/tourism-growth-fund
- Western Cape Tourism Growth Fund portal: https://wcgfunding.westerncape.gov.za/landing
- dtic SPII: https://www.thedtic.gov.za/financial-and-non-financial-support/incentives/support-programme-for-industrial-innovation/

**Review note:** Official pages can contradict themselves or link to legacy portals. Vula must display the discrepancy rather than silently choose the most attractive amount or claim an application route has been tested when it has not.
