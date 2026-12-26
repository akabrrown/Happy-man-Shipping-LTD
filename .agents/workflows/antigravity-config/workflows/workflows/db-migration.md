---
description: Plan and write a safe PostgreSQL/Supabase migration with rollback and verification
---
# /db-migration
1. State the change and affected tables/queries. Load `postgres-sql-review`.
2. Classify: additive (safe) vs breaking. For breaking: expand -> backfill (batched) -> contract across separate deploys.
3. Write the migration: constraints, indexes `CONCURRENTLY`, RLS policies, defaults without table rewrites.
4. Check schema versioning invariants, backwards compatibility for rolling/blue-green deploys (zero N/N-1 code breakage), and write the rollback/down plan + PITR backup/data-loss notes.
5. Verify on a branch/copy: apply, run key queries with `EXPLAIN`, check RLS with two test users.
6. Update the Backend Schema doc and generated types. Never edit an applied migration.
