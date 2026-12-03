# NEXUS technical showcase (integration preview)

Branch `claude/nexus-showcase`, based on `main` at `5f14886`. 2026-12-03. Not pushed, not deployed.

## What it adds

Static public pages in AIG's existing shell (SiteHeader, SiteFooter, platform primitives, tokens):

| Route | Content |
| --- | --- |
| `/showcase/nexus` | Landing: the four experiences, the shared architecture, evidence legend and release pins |
| `/showcase/nexus/operations` | 01 Warehouse Operations: live-console probe, recorded console screens, asserted request behaviors, host-preview results |
| `/showcase/nexus/inventory` | 02 Inventory Service: layers with source anchors, ER diagram, CRUD and state machines, asserted inbound before/after stepper, SQL valuation, transaction-fault evidence |
| `/showcase/nexus/dispatch` | 03 Dispatch Agent: benchmark (autonomous / fixed / no-tool), replay of recorded tool traces incl. both holdout failures, pipeline, live-run capture with follow-up and human confirmation, error codes |
| `/showcase/nexus/digital-twin` | 04 Digital Twin: native renders, scene hierarchy, native frame sequence, single-variable comparisons with pixel metrics, shading formulas |

One entry point was added to the existing `/demos` page ("更多实验室"). The global header, sitemap and robots are
unchanged; showcase pages carry `noindex, nofollow` until the owner approves a release.

Code: `app/showcase/nexus/**`, `features/nexus-showcase/**`, assets in `public/showcase/nexus/**` (43 WebP files, about 2.9 MB).

## Evidence rules

Every block is labeled as one of three kinds: **实时** (a request this page makes now), **记录** (frozen artifacts quoted
by commit, file and hash) or **浏览器示意** (a browser redraw of recorded data, never presented as the implementation).

| Data | Source (NEXUS repository) |
| --- | --- |
| Agent statistics and eight cases with traces | `evidence/phase-4/agent-benchmark.json`, SHA-256 `d96302e1…020b5e`, extracted verbatim into `features/nexus-showcase/data/agent-benchmark.ts` |
| Native captures (12 × 1920×1080) | Re-rendered on 2026-12-03 with `tools/Measure-NexusGraphics.ps1` from the frozen Phase 4 `Nexus.exe` (SHA-256 `7091f2da…6814`, matches `evidence/phase-4/release.json`). All 12 frame hashes equal `evidence/phase-4/graphics/frame-differences.csv`. |
| Native frame sequence (2 cameras × 8 times, 1280×720) | Same executable, `--verify --camera <c> --size 1280x720 --time <t>`; hashes recorded in `data/graphics.ts`. Frames, not a video. |
| Console screenshots | `docs/frontend/evidence/phase-4/screens/*` and `docs/frontend/evidence/phase-5b/*` (real runtime captures) |
| Inbound before/after values | Assertions of `tools/phase2.catalog.e2e.mjs` (passed per `evidence/phase-4/logs/backend-regression.txt`) |
| Schema, rules, layers | `backend/sql/001–007`, `docs/phase2-stock-rules.md`, `evidence/phase-4/technical-evidence.md`, `source-index.md` |

## Integration decisions

- `/nexus/` stays reserved for the console ingress defined in NEXUS `docs/phase5b/host-integration.md`; the showcase lives
  under `/showcase/nexus` so the two never collide.
- The Vue console cannot render inside React pages and both apps deny framing, so "reuse" of the verified console is
  through the ingress. `LiveConsoleProbe` calls `GET /nexus/api/v1/health` (same origin, `credentials: "omit"`) and
  offers the live console or Agent only when the response is NEXUS's contract-2.0.0 health envelope.
- No new infrastructure, backend, database, model hosting, rewrite or auth change. No change to `next.config.ts`.

## Blockers

1. **No live NEXUS behind this AIG build.** Live operations and live Agent runs need the `/nexus/` ingress to an approved
   NEXUS host (WAR + MySQL + loopback worker + model). Until then the probe reports "此部署未接入 NEXUS" and the pages show
   recorded material only. The ingress, staging and production decisions remain with the owner.
2. **Recordings.** No native video exists in the evidence; motion is shown as native frame captures. AIG's report-only
   CSP has `media-src 'none'`, so adding video later would need that policy reviewed.

## Verification (local, this head)

| Check | Result |
| --- | --- |
| `pnpm typecheck` | pass |
| `pnpm lint` | pass, 0 warnings |
| `pnpm test` | 216 files passed, 17 skipped (env-gated suites, unchanged); includes 13 new tests in `features/nexus-showcase/nexus-showcase.test.ts` |
| `pnpm build` | pass; all five routes prerendered static |
| HTTP smoke against `next start` on 127.0.0.1 | 200 for all five routes, `/demos`, WebP assets and `/_next/image`; `/nexus/api/v1/health` 404 (no ingress), as expected |
| Visual check (owner-approved, one-off) | One headless Chromium, closed after use, full-page captures of all five routes at 1440 and 390 px against `next start` on 127.0.0.1:3107. No horizontal overflow. The only console errors are the expected health-probe 404s. |

Fixes from the visual check: route-grid location labels no longer overlap the path or each other. ER cardinality labels
no longer sit on their lines, and the inbound state column no longer overflows its box. The hierarchy chapter stacks its
two native figures beside the scene tree. Below 1181 px, the ER diagram carries a horizontal-scroll hint and is a
focusable scroll region.

The owner lifted the local-browser suspension only for that single visual check; it remains in effect otherwise. Not
performed: E2E or interaction tests in a browser, and CI browser gates (nothing pushed). The live branch of the probe was
covered by unit tests only, not against a running NEXUS behind this origin.
