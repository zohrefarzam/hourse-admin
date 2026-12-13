create table studbooks (id integer primary key, code text, name text, name_en text, country integer);

create table horses (
  id bigint primary key, name text, alias1 text, alias2 text, alias3 text, sport_name text,
  father text, father_id bigint, mother text, mother_id bigint, father_of_mother text, father_of_mother_id bigint,
  year integer, studbook_id integer, studbook_name text, studbook_shortname text,
  reg text, ueln text, fei text, usef text, life_number_alpha3 text, sex smallint, chipnumber text,
  predicates jsonb, gek jsonb, riders jsonb, sponsors jsonb,
  approved boolean, has_results boolean, is_deceased boolean, is_base_mare boolean,
  jumpscore double precision, dressagescore double precision, eventingscore double precision, max_score double precision,
  psr_jumping double precision, psr_dressage double precision,
  modified timestamptz, first_seen_at timestamptz not null default now(), last_seen_at timestamptz not null default now()
);
create index on horses (father_id);
create index on horses (mother_id);

create table crawl_partitions (
  id bigint primary key, kind text not null, label text not null, total_items integer not null, pages_expected integer not null,
  pages_done integer not null default 0, status text not null default 'pending', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table crawl_pages (
  partition_id bigint not null, page integer not null, status text not null default 'pending', attempts integer not null default 0,
  rows integer, http_status integer, bytes integer, ms integer, worker text, started_at timestamptz, done_at timestamptz, error text
);

create table crawl_errors (
  id bigint primary key, partition_id bigint, page integer, horse_id bigint, url text, error text not null, created_at timestamptz not null default now()
);

create table crawl_meta (key text primary key, value jsonb not null, updated_at timestamptz not null default now());

create table enrich_queue (
  horse_id bigint not null, kind text not null, status text not null default 'pending', attempts integer not null default 0, error text, done_at timestamptz
);
