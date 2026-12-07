# NEXUS as a Project Registry project

This handoff records the retired showcase implementation. [Current project and runtime handoff](nexus-live-integration.md).

Branch `claude/nexus-showcase`, based on `main` at `5f14886`. Production activation requires Owner approval.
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

`/showcase/nexus` and its `/demos` link are removed; `/demos` is identical to `main` again. The five pages, components, data and 43 WebP assets from `d40e4d6` are reused. The pages live in
`features/nexus-showcase/pages/*`. The asset route checks Registry membership and serves the original WebP bytes with
private, no-store caching. Interactive evidence is delivered as props after authorization.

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

Registry commands, migrations, RLS, grants, Auth/session/middleware, platform
RBAC, `features/platform/source.ts` fixtures, feature-flag defaults and deployment configuration. Next.js output tracing includes the private media files, and the existing authenticated browser matrix runs a NEXUS acceptance test on disposable Supabase.

## Production state (read-only inspection, Supabase `ai-generator-v2`, 2026-12-03)

- `_prisma_migrations`: all 30 migrations finished, none rolled back, including all Registry migrations through
  `20261103120000_registry_project_creation_receipts`. **No migration is required.**
- Registry tables: 0 projects. `registry_private.internal_operators`: 0 rows.
- The owner's Auth user exists and is confirmed, and their platform role is OWNER. The slug `nexus` is free.
- Vercel: the latest recorded production deployment is READY at `5f14886` (`dpl_ZfRudzdWBkr7nJXm6UL4QmZLYQg8`). The Vercel project environment list showed no REGISTRY_ entries. Recheck before applying changes.

## Production activation

1. After the merge and production deployment are approved, verify the exact head and existing rollback deployment. Record each production flag's current value or absence. Enable these flags for Production with separate approval and verify that the intended deployment picks up the values.

   - `REGISTRY_INTERNAL_ACCESS_ENABLED`
   - `REGISTRY_INTERNAL_READ_ENABLED`
   - `REGISTRY_INTERNAL_READ_HTTP_ENABLED`
   - `REGISTRY_INTERNAL_WRITE_HTTP_ENABLED`
   - `REGISTRY_DRAFT_REVIEW_ENABLED`

   Verify `NEXT_PUBLIC_SITE_URL` resolves to the production origin `https://www.ai-mdc.com`. Registry HTTP also uses this configured origin when the runtime request URL contains an internal host. Keep release commands, quarantine and all review or versioning grants disabled for this activation.

2. With separate production database approval, run the following bootstrap transaction once. It rechecks the Owner and aborts if the slug or the qualification is already present. Substitute the confirmed Owner email and review the proposed 90-day expiry before activation.

   ```sql
   BEGIN ISOLATION LEVEL SERIALIZABLE;
   DO $$
   DECLARE
     owner_subject uuid;
     grant_deadline timestamptz := now() + interval '90 days';
   BEGIN
     SELECT u.id INTO STRICT owner_subject
     FROM auth.users u
     JOIN public.profiles p ON p.id = u.id
     WHERE lower(u.email) = lower('<confirmed Owner email>')
       AND u.email_confirmed_at IS NOT NULL
       AND p.role = 'OWNER';

     IF EXISTS (SELECT FROM public.projects WHERE slug = 'nexus')
        OR EXISTS (SELECT FROM registry_private.internal_operators WHERE subject_id = owner_subject)
        OR EXISTS (SELECT FROM registry_private.internal_operators
                   WHERE active AND can_create AND expires_at > now())
     THEN
       RAISE EXCEPTION 'NEXUS bootstrap preconditions changed';
     END IF;

     INSERT INTO registry_private.internal_operators(subject_id, active, can_create, expires_at)
     VALUES (owner_subject, true, true, grant_deadline);
     INSERT INTO registry_private.operator_actions(subject_id, action, active, expires_at)
     VALUES (owner_subject, 'READ_DRAFT', true, grant_deadline),
            (owner_subject, 'EDIT_DRAFT', true, grant_deadline);
   END $$;
   COMMIT;
   ```

3. Sign in as the Owner. Open `/developer/registry`, choose 创建项目 and create slug `nexus`. Read back the project UUID, verify it is PRIVATE with exactly one active OWNER membership matching the authenticated Owner, then set `can_create = false` for that same confirmed subject within the approved production database scope.
4. Open the draft editor and switch to 完整 JSON. Replace both placeholders in `docs/handoffs/nexus-registry-draft.json` with the returned UUID and save. Reload the editor and confirm `DRAFT` revision 2.
5. Open `/projects` as Owner and verify NEXUS is listed. Open the overview and all four modules and verify the images render. In a separate signed-out session verify the module pages require login and direct media returns 404. As a qualified non-member verify NEXUS is absent from the list and all four modules and direct media return 404. Read back the persisted project and draft and confirm no review, version or release was created.
6. If rollback is needed, deactivate the recorded bootstrap operator and its two action rows in a single transaction using the verified Owner UUID. Restore the recorded flag state and roll the production alias back to its previous READY deployment if code rollback is needed. Keep the private draft and audit history intact. Verify a signed-in Owner and non-member can no longer open the NEXUS modules or media while access is suspended.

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

## Verification

Use the commit and check conclusions shown on the pull request for release approval. The NEXUS browser case qualifies two disposable accounts, creates the project and saves the draft through Registry HTTP commands, verifies exactly one Owner membership and navigates all four modules. It also checks signed-out and qualified non-member isolation. The existing migration, database integration and browser gates remain required.

## Private release candidate

The public client build uses data-independent controls from `components/showcase`. The NEXUS pages, captions, module links, experiment annotations, replay projections and image mappings are server-only. Client controls receive the display fields they need from the authorized Registry page. The original 43 WebP captures use the existing authenticated image route.

Run `pnpm build` followed by `node scripts/verify-nexus-build.mjs`. The gate scans `public` and `.next/static` for private showcase markers, private image digests and production source maps, and checks server output tracing for the original images. The authenticated browser workflow additionally exercises the four modules and tests unauthorized RSC and prefetch responses. Use disposable Supabase for security verification.

Stage only in the existing Vercel project. Confirm Deployment Protection applies to the generated candidate URL and that its test credentials and database are isolated before uploading. The deployment config keeps source and build logs private with `public: false`; do not override it with a public upload. For the preview candidate, deploy the reviewed local source with the authenticated CLI and no production flag. Leave production domains and aliases on the current deployment. On the candidate, check authorized and unauthorized HTML, RSC, prefetch, images, source maps, client scripts and cache headers. Directly verify the public client artifacts as well: Preview authentication can mask a public-bundle regression.

If Owner later authorizes a production candidate, verify automatic assignment of custom production domains is disabled and stage the exact reviewed source with `vercel deploy --prod --skip-domain`. Before promotion, verify the production artifact has the same privacy properties with production-target configuration. Use the recorded existing deployment ID as the rollback target. Production flags and Owner data changes require separate authorization.
