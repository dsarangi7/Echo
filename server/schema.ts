/**
 * Echo community, the whole database. Run on every cold start; each line is safe to repeat.
 * No email, no phone number, no messages. A name, a password hash, and scores.
 */
const SCHEMA = [
  `create table if not exists echo_users (
    id text primary key,
    name text not null,
    name_key text not null unique,
    pass text not null,
    recovery text not null,
    avatar text not null,
    learning text not null,
    rating_en integer not null default 800,
    rating_zh integer not null default 800,
    streak integer not null default 0,
    findable boolean not null default true,
    hidden boolean not null default false,
    created_at timestamptz not null default now(),
    seen_at timestamptz not null default now()
  )`,
  `create table if not exists echo_sessions (
    token text primary key,
    user_id text not null references echo_users(id) on delete cascade,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists echo_sessions_user on echo_sessions (user_id)`,
  `create table if not exists echo_friends (
    a text not null references echo_users(id) on delete cascade,
    b text not null references echo_users(id) on delete cascade,
    asked_by text not null,
    agreed boolean not null default false,
    created_at timestamptz not null default now(),
    primary key (a, b)
  )`,
  `create index if not exists echo_friends_b on echo_friends (b)`,
  `create table if not exists echo_blocks (
    by_id text not null references echo_users(id) on delete cascade,
    who_id text not null references echo_users(id) on delete cascade,
    primary key (by_id, who_id)
  )`,
  `create table if not exists echo_reports (
    by_id text not null references echo_users(id) on delete cascade,
    who_id text not null references echo_users(id) on delete cascade,
    reason text not null,
    name text not null,
    created_at timestamptz not null default now(),
    primary key (by_id, who_id)
  )`,
  `create table if not exists echo_duels (
    id text primary key,
    from_id text not null references echo_users(id) on delete cascade,
    to_id text references echo_users(id) on delete cascade,
    game text not null,
    lang text not null,
    seed text not null,
    from_points integer not null,
    from_ms integer not null,
    to_points integer,
    to_ms integer,
    declined boolean not null default false,
    created_at timestamptz not null default now(),
    played_at timestamptz
  )`,
  `create index if not exists echo_duels_from on echo_duels (from_id, created_at desc)`,
  `create index if not exists echo_duels_to on echo_duels (to_id, created_at desc)`,
  `create index if not exists echo_duels_open on echo_duels (lang, game, created_at) where to_id is null`,
  `create table if not exists echo_hits (
    key text not null,
    slot bigint not null,
    n integer not null default 0,
    primary key (key, slot)
  )`,
];

/**
 * All of it in one trip, one server at a time. On a new database several copies of the function
 * can start together, and two that create the same table would make one of them fail.
 */
export const SETUP = `do $setup$ begin
  perform pg_advisory_xact_lock(732019);
  ${SCHEMA.join(";\n  ")};
end $setup$`;
