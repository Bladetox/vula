alter table public.funding_opportunities
  add column if not exists research_conflict_note text;

update public.funding_opportunities
set research_conflict_note = 'Research note: Vula found inconsistent information across SEDFA’s official TREP sources. The TREP page’s “What is new” section states a maximum of R3 million, while its detailed financial-package section and SEDFA’s homepage FAQ still refer to R1 million and older terms. The official sources have not clearly reconciled these figures. Please check SEDFA’s official TREP page and confirm the current funding limit, grant/loan split, interest rate and repayment terms directly with SEDFA before applying. Vula will update this note when the official information is clarified.'
where title = 'Township and Rural Entrepreneurship Programme (TREP)';
