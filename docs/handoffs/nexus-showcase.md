# NEXUS as a Project Registry project

Branch `claude/nexus-showcase`, based on `main` at `5f14886`. 2026-12-03. Not pushed, not merged, not deployed.
Production was inspected read-only; nothing was written to it.

## What changed

NEXUS is no longer a standalone `/showcase/nexus` section. It is mounted under the existing Projects system and
opens only for a viewer whom the existing Project Registry returns the project to.

| Route | Content |
| --- | --- |
| `/projects` | New "我的项目" section: the viewer's persisted Registry projects (name, summary, visibility, roles, draft state and revision). The existing sample projects stay below, labelled as samples. |
| `/projects/nexus` | NEXUS project overview plus its Registry record (source, visibility, roles, draft revision, manifest version, link to `/developer/registry/projects/:id`) |
| `/projects/nexus/{operations,inventory,dispatch,digital-twin}` | The four experiences from `d40e4d6`, unchanged in content |
| `/projects/<other registry slug>` | Generic overview from the saved draft manifest and section outline |

`/showcase/nexus` and its `/demos` link are removed; `/demos` is identical to `main` again. The five pages, components,
data and 43 WebP assets from `d40e4d6` are reused. They moved to `features/nexus-showcase/pages/*` as components.

### How access is decided

- `features/platform/registry-source.ts` (server-only) takes the access token from the viewer's Supabase session cookie.
  It calls the existing read commands: `listRegistryProjects`, `getRegistryDraftHead` and `getRegistryDraft`.
- Those commands verify the token with Supabase Auth and check the live `auth.sessions` row, live internal-operator
  qualification with `READ_DRAFT`, and active project membership, in one serializable transaction.
- No user ID, owner ID or email is accepted or hardcoded. There is no service-role read and no new SQL.
- `/projects/[slug]` and `/projects/[slug]/[experience]` call `requireUser()` and then `getMyRegistryProjectBySlug`.
  The experiences return 404 unless the Registry returns the `nexus` project to this viewer.
- The experience content is application code bound to the immutable slug `nexus` (`features/nexus-showcase/project.ts`).
  Slugs are unique and never reused, and only qualified operators can create projects.
- Each refusal is shown as its own state: Registry disabled, not qualified, signed out, or unavailable. The page never
  falls back to sample data, and sample projects are never presented as the viewer's.

### Unchanged

Registry backend (`features/registry/**`, `app/api/**`), migrations, RLS, grants, Auth/session/middleware, platform
RBAC, `features/platform/source.ts` fixtures, feature-flag defaults, `next.config.ts`, CI and deployment config.

## Production state (read-only inspection, Supabase `ai-generator-v2`, 2026-12-03)

- `_prisma_migrations`: all 30 migrations finished, none rolled back, including all Registry migrations through
  `20261103120000_registry_project_creation_receipts`. **No migration is required.**
- Registry tables: 0 projects. `registry_private.internal_operators`: 0 rows.
- The owner's Auth user exists and is confirmed, and their platform role is OWNER. The slug `nexus` is free.
- Vercel: the connector was refused for the team scope, so production env flags and deployment state were not read.

## Activation (Owner actions, in order)

1. **Merge and deploy** this branch after CI passes. This is an owner decision.
2. **Production flags (Vercel):** set these to `true`:
   - `REGISTRY_INTERNAL_ACCESS_ENABLED`
   - `REGISTRY_INTERNAL_READ_ENABLED`
   - `REGISTRY_INTERNAL_READ_HTTP_ENABLED`
   - `REGISTRY_INTERNAL_WRITE_HTTP_ENABLED`
   - `REGISTRY_DRAFT_REVIEW_ENABLED`

   Leave `REGISTRY_RELEASE_COMMANDS_ENABLED` and `REGISTRY_QUARANTINE_ENABLED` off.
3. **Operator qualification (production data write, approval pending).** This is one transaction with no DDL. It is
   reversed by setting `active = false`:

   ```sql
   insert into registry_private.internal_operators(subject_id, active, can_create, expires_at)
     select id, true, true, '2027-03-03T00:00:00Z' from auth.users where lower(email) = lower('<owner email>');
   insert into registry_private.operator_actions(subject_id, action, active, expires_at)
     select u.id, a, true, '2027-03-03T00:00:00Z' from auth.users u, unnest(array['READ_DRAFT','EDIT_DRAFT']) a
     where lower(u.email) = lower('<owner email>');
   ```
4. **Create the project as the owner.** Sign in, open `/developer/registry` → 创建项目, and use slug `nexus`. Creation is
   PRIVATE, epoch/revision 1, with exactly one OWNER membership derived from the verified session.
5. **Save the first draft.** Open the project's draft editor and switch to 完整 JSON. Paste
   `docs/handoffs/nexus-registry-draft.json`, replace both
   `00000000-0000-4000-8000-000000000000` with the real project ID, and save. The draft goes to rev 2.
6. Open `/projects`: NEXUS is listed under 我的项目, and `/projects/nexus` leads to the four experiences.

The draft template is produced by `features/nexus-showcase/registry-draft.ts` and checked by the Registry's own
`validateDraftPayload`. It references no Registry assets, and its claims are SOURCE_IMPLEMENTED or DOCUMENTED, never
EXPERIMENT_VERIFIED, because the evidence images ship with the app rather than as approved Registry assets.

## Known limits

- **Versioning.** The owner can save draft revisions. Sealing a version requires an approved review by an independent
  reviewer, and the database rejects self-review. With one qualified account, NEXUS stays a draft (rev N). A second
  reviewer account and `SUBMIT_REVIEW`/`DECIDE_REVIEW`/`SEAL_VERSION` grants would be a separate approval.
- **Visibility.** The project is PRIVATE and Registry rows are readable only by qualified members. Other users see
  neither the project nor its experiences.
- **Live NEXUS.** `/nexus/` ingress remains unconnected. The live-console probe still reports "此部署未接入 NEXUS".

## Verification (local, this head)

| Check | Result |
| --- | --- |
| `pnpm typecheck`, `pnpm lint` | pass |
| `pnpm test` | 217 files passed, 17 skipped (env-gated, unchanged); 1724 tests passed. Includes `features/platform/registry-source.test.ts` (token-only reads, status mapping, no fallback, no draft read before first save) and the NEXUS route, gating and draft-validation tests |
| `pnpm build` | pass |

Not performed:
- Registry integration against a real database. Docker was not running, so the disposable local Supabase stack could
  not start; CI "Supabase Security Acceptance" covers the existing Registry commands.
- Any check against production Registry data, because no project exists yet.
- Local browser checks, because the owner's suspension is in effect again; the earlier approval covered one visual
  check only.
