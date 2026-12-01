-- worlds plan batch 2: physics/chemistry/heat-light questions hidden from «مجرّة المنوعات» move to the curriculum science subject
-- (lesson «علوم منوعة»; easy → grade 6, medium → grade 7, hard → grade 9), and come back into the arena there
update public.questions q set
  qtype = 'curriculum', lesson = 'علوم منوعة',
  curriculum_id = case q.level when 'easy' then '02481d45-659b-4d3c-be15-5f95d74369c8'::uuid when 'medium' then '6a5f4861-a470-48fb-9b9b-cfea36557ee1'::uuid else '09d56ff2-666c-470d-81d9-1c41c9272338'::uuid end,
  payload = coalesce(q.payload, '{}'::jsonb) - 'w' - 'isl' - 'noarena'
where q.owner_id is null and q.payload->>'noarena' = 'true' and q.payload->>'w' = 'sol';
