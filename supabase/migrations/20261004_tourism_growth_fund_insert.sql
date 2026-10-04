-- Tourism Growth Fund (Western Cape DEDAT)
-- Source: https://www.westerncape.gov.za/edat/tourism-growth-fund

WITH new_opp AS (
  INSERT INTO public.funding_opportunities (
    title, funder, description,
    amount_min, amount_max, amount_label,
    funding_type, status,
    requires_registration, target_youth, target_women, target_disability,
    target_cooperative, target_informal, target_rural, target_township, target_over35,
    min_turnover, max_turnover,
    documents_required, eligibility_notes,
    apply_url, source_url, source_verified, published,
    show_nextslot_card, deadline, business_stage, data_verified, requires_trading_history
  ) VALUES (
    'Tourism Growth Fund',
    'Western Cape Government – Department of Economic Development and Tourism (DEDAT)',
    'The Tourism Growth Fund (TGF) is a co-funded grant mechanism of the Western Cape Government''s Department of Economic Development and Tourism that supports high-impact tourism infrastructure, product and business development projects across the province. It is designed to unlock private and third-party investment, strengthen destination and product competitiveness, and support tourism enterprises to grow, create jobs and help double international arrivals to the Western Cape by 2030. Support is provided across three categories: (A) tourism infrastructure support, (B) product development support, and (C) business development and market readiness support for tourism SMMEs. R7 million is available in the 2026/27 financial year, allocated on a rolling basis.',
    NULL, NULL, 'Grant co-funding — R7 million total fund available (2026/27 financial year)',
    'grant', 'open',
    true, false, false, false,
    false, false, false, false, false,
    NULL, NULL,
    ARRAY[
      'Completed online application form (Tourism Growth Fund portal only — no emailed or hand-delivered applications)',
      'Business or organisational profile',
      'Project proposal: description, impact, monitoring and evaluation plan, implementation plan, cash flow and detailed budget breakdown',
      'Entity registration documents',
      'Financial documentation',
      'Tax compliance confirmation (must be in good standing with SARS)',
      'Proof of co-funding (where applicable)',
      'Landowner approval (where applicable)',
      'Proof that statutory, planning, environmental or heritage approvals are in place or sufficiently advanced (where applicable)'
    ]::text[],
    'Open to Western Cape municipalities and municipal entities responsible for tourism or LED, tourism and destination organisations (LTOs, DMOs, associations, relevant NGOs/NPOs), and registered tourism businesses and SMMEs operating in the province. Applicants must have been operating for at least 2 years, be tax compliant and in good standing with SARS, and where applicable meet the Fund''s co-funding requirements. Preference may be given to projects in non-Metro and underserved areas and to initiatives that unlock co-funding. No fixed closing date — applications are open until the budget is fully allocated and assessed on a rolling basis, so early submission is encouraged. Contact Lindy Cambouris on 021 483 6527 or G4JTourismFund@westerncape.gov.za.',
    'https://www.westerncape.gov.za/edat/tourism-growth-fund',
    'https://www.westerncape.gov.za/edat/tourism-growth-fund',
    true, true,
    false, NULL, 'established', true, true
  ) RETURNING id
),
stage_link AS (
  INSERT INTO public.opportunity_stages (opportunity_id, stage_id)
  SELECT n.id, s.id FROM new_opp n, public.funding_stages s WHERE s.slug = 'registered'
  RETURNING opportunity_id
)
INSERT INTO public.opportunity_industries (opportunity_id, industry_id)
SELECT sl.opportunity_id, i.id FROM stage_link sl, public.industries i WHERE i.slug = 'general-other';