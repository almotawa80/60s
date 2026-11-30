-- v821 (Khalid «ابدأ الحين» 2026-11-30): world questions get their own arena subject.
-- Rows tagged payload.w (cont, sol, art, hist …) with payload.isl = continent/planet key play as subject 'cont:asia', 'sol:mars', …
-- (they no longer fall into the «عامة» mix of the Kuwait islands world). Everything else is unchanged.
create or replace view private.arena_q as
 SELECT q.id,
        CASE
            WHEN COALESCE(q.payload ->> 'w', '') ~ '^[a-z]+$' AND COALESCE(q.payload ->> 'isl', '') <> '' THEN (q.payload ->> 'w') || ':' || (q.payload ->> 'isl')
            WHEN (q.qtype = ANY (ARRAY['general'::text, 'quick'::text, 'memory'::text])) THEN 'عامة'::text
            ELSE c.subject
        END AS subj,
    q.level,
    (COALESCE((q.payload ->> 'kind'::text), ''::text) = 'game'::text) AS game,
        CASE
            WHEN (q.qtype = ANY (ARRAY['general'::text, 'quick'::text, 'memory'::text])) THEN NULL::integer
            ELSE c.grade
        END AS grade
   FROM (questions q
     LEFT JOIN curricula c ON ((c.id = q.curriculum_id)))
  WHERE ((q.owner_id IS NULL) AND (q.status = 'approved'::text) AND ((q.image IS NULL) OR ((q.qtype = 'general'::text) AND (q.image ~~ 'img/%'::text))) AND (jsonb_typeof(q.options) = 'array'::text) AND (COALESCE((q.payload ->> 'noarena'::text), ''::text) <> 'true'::text) AND (((jsonb_array_length(q.options) = 4) AND (COALESCE((q.payload ->> 'kind'::text), ''::text) = ''::text) AND ((q.qtype = ANY (ARRAY['general'::text, 'quick'::text])) OR ((c.id IS NOT NULL) AND (c.owner_id IS NULL)))) OR ((q.qtype = 'memory'::text) AND ((q.payload ->> 'kind'::text) = 'game'::text) AND (q.source = 'game'::text))));
