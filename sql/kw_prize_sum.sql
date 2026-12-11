-- جوائز جزر الكويت = مجموع اشتراك اللاعبين (الفايز ياخذ ضعف اشتراكه)
create or replace function private.pearl_kw_cfg() returns jsonb
language sql immutable set search_path to '' as $function$
select '[{"k":"qaruh","t":"speed","fee":50,"prize":100,"lvl":1},
 {"k":"awha","t":"speed","fee":100,"prize":200,"lvl":4},
 {"k":"maradim","t":"speed","fee":350,"prize":700,"lvl":16},
 {"k":"kubbar","t":"grid","fee":120,"prize":240,"lvl":8},
 {"k":"umnaml","t":"grid","fee":250,"prize":500,"lvl":19},
 {"k":"miskan","t":"grid","fee":400,"prize":800,"lvl":25},
 {"k":"warba","t":"split","fee":300,"prize":600,"lvl":13},
 {"k":"failaka","t":"split","fee":550,"prize":1100,"lvl":29},
 {"k":"bubiyan","t":"split","fee":800,"prize":1600,"lvl":36}]'::jsonb $function$;
select string_agg((e->>'k') || ' ' || (e->>'fee') || '→' || (e->>'prize'), ', ') as prizes from jsonb_array_elements(private.pearl_kw_cfg()) e;
