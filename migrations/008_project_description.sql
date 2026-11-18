alter table projects add column description text not null default '';

update projects set description = 'Nora için SEO, site ve performans işleri.'
where id = 'pr_nora' and description = '';

update projects set description = 'Stüdyonun kendi iç işleri.'
where id = 'pr_ajans' and description = '';
