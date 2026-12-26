-- Neon Managed Auth compatibility layer.
-- Neon owns auth.uid(), neon_auth.user, and the Data API roles. Never create or
-- alter objects in its managed auth schema.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

grant usage on schema extensions, public to anonymous, authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to anonymous, authenticated;
alter default privileges in schema public
  grant usage, select on sequences to anonymous, authenticated;
