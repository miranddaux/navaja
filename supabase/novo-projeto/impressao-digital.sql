-- Impressão digital da estrutura do banco (colunas, restrições, índices, políticas, funções, permissões).
-- Rode no projeto antigo e no novo: se os 10 códigos (h) forem iguais, a estrutura é idêntica.
select cat, count(*) n, md5(string_agg(txt, E'\n' order by txt)) h from (
 select 'colunas' cat, format('%s.%s %s %s %s', c.relname, a.attname, format_type(a.atttypid,a.atttypmod), a.attnotnull, coalesce(pg_get_expr(d.adbin,d.adrelid),'')) txt
   from pg_class c join pg_attribute a on a.attrelid=c.oid and a.attnum>0 and not a.attisdropped left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum
   where c.relnamespace='public'::regnamespace and c.relkind='r'
 union all select 'restricoes', conrelid::regclass::text||' '||conname||' '||pg_get_constraintdef(oid) from pg_constraint where connamespace='public'::regnamespace
 union all select 'indices', indexdef from pg_indexes where schemaname='public'
 union all select 'politicas', format('%s %s %s %s %s %s', tablename, policyname, cmd, roles, qual, with_check) from pg_policies where schemaname='public'
 union all select 'funcoes', pg_get_functiondef(p.oid) from pg_proc p where p.pronamespace='public'::regnamespace
 union all select 'gatilhos', pg_get_triggerdef(t.oid) from pg_trigger t join pg_class c on c.oid=t.tgrelid where c.relnamespace='public'::regnamespace and not t.tgisinternal
 union all select 'rls', c.relname||' '||c.relrowsecurity from pg_class c where c.relnamespace='public'::regnamespace and c.relkind='r'
 union all select 'acl_func', p.proname||'('||pg_get_function_identity_arguments(p.oid)||') '||coalesce((select string_agg(coalesce(nullif(a.grantee::regrole::text,'-'),'public')||':'||a.privilege_type, ',' order by a.grantee::regrole::text) from aclexplode(p.proacl) a where a.grantee::regrole::text in ('anon','authenticated')),'') from pg_proc p where p.pronamespace='public'::regnamespace
 union all select 'acl_tabela', c.relname||' '||coalesce((select string_agg(a.grantee::regrole::text||':'||a.privilege_type, ',' order by a.grantee::regrole::text, a.privilege_type) from aclexplode(c.relacl) a where a.grantee::regrole::text in ('anon','authenticated') and a.privilege_type in ('SELECT','INSERT','UPDATE','DELETE')),'') from pg_class c where c.relnamespace='public'::regnamespace and c.relkind='r'
 union all select 'acl_coluna', c.relname||'.'||a.attname||' '||(select string_agg(x.privilege_type, ',' order by x.privilege_type) from aclexplode(a.attacl) x where x.grantee::regrole::text='authenticated') from pg_attribute a join pg_class c on c.oid=a.attrelid where c.relnamespace='public'::regnamespace and a.attacl is not null and a.attnum>0
) t group by cat order by cat
