# Shared agent instructions

This repository is used with multiple AI coding tools. Use this file as the shared project entry point.

## Before working

- Read this file and any `AGENTS.md` or `GEMINI.md` files in the affected directory tree.
- Inventory the full `.agents/skills/README.md` catalog. Apply all governing rules and the skills/workflows that fit the task, from any connected AI source; follow referenced files when required. Do not force unrelated or conflicting provider-specific guidance onto a task.
- Check `.agents/workflows/README.md` for relevant workflows. Use a workflow only when its prerequisites and runner are available.
- Follow higher-priority platform instructions when they conflict with repository guidance.

## Provider-aware work

- Confirm the active service/provider from project configuration before making provider-specific changes.
- Keep provider-specific migrations, environment variables, and SDK code clearly scoped. Do not apply one provider's assumptions to another.
- For the current database setup, Neon is active. Supabase skills apply when changing Supabase compatibility or preparing a later Supabase migration; they do not override Neon behavior.
- Preserve secrets. Never print secret values or add local environment files to version control.

## Changes and reporting

- Make the smallest complete change that satisfies the request.
- Do not run tests unless the user asks. Report checks that were run and any remaining blockers.
- At completion, list the shared rules, skills, and workflows applied. Distinguish a documented workflow from an executable runner when needed.
