-- Add 'Tourism and Hospitality' industry and relink Tourism Growth Fund
-- Keeps 'General and Other' as the last catch-all (sort_order 15)

WITH bumped AS (
  UPDATE industries SET sort_order = 15 WHERE slug = 'general-other' RETURNING id
),
new_ind AS (
  INSERT INTO industries (name, slug, description, sort_order)
  VALUES ('Tourism and Hospitality', 'tourism-hospitality', 'Accommodation, attractions, experiences, tourism services and hospitality businesses', 14)
  RETURNING id
),
del_old AS (
  DELETE FROM opportunity_industries
  WHERE opportunity_id = (SELECT id FROM funding_opportunities WHERE title = 'Tourism Growth Fund')
  RETURNING opportunity_id
)
INSERT INTO opportunity_industries (opportunity_id, industry_id)
SELECT d.opportunity_id, n.id FROM del_old d, new_ind n;