import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

import draft from "../../../docs/handoffs/nexus-registry-draft.json";
import { createIsolatedE2eUser, recordE2eSensitiveValue } from "../support/isolated-user";

const overview = "/projects/nexus";
const paths = ["operations", "inventory", "dispatch", "digital-twin"].map((module) => overview + "/" + module);
const image = "/showcase/nexus/native/target-baseline.webp";

test.use({ storageState: { cookies: [], origins: [] } });

test("NEXUS owner can save a private draft and open each experience", async ({ page, browser, baseURL }, testInfo) => {
  test.setTimeout(120_000);
  const dbUrl = process.env.TEST_DATABASE_URL;
  const supabaseUrl = process.env.SUPABASE_TEST_URL;
  const anonKey = process.env.SUPABASE_TEST_ANON_KEY;
  const loopbackHttp = /^http:\/\/127\.0\.0\.1(?::\d+)?$/;
  if (!dbUrl || new URL(dbUrl).hostname !== "127.0.0.1" || dbUrl !== process.env.DATABASE_URL
    || !supabaseUrl || !loopbackHttp.test(supabaseUrl) || !anonKey || !baseURL || !loopbackHttp.test(baseURL)
    || process.env.TEST_DATABASE_CONFIRMED_NON_PRODUCTION !== "true" || process.env.ALLOW_TEST_DATABASE_MUTATIONS !== "true") {
    throw new Error("NEXUS browser acceptance requires disposable local infrastructure.");
  }

  await page.goto(paths[0]);
  await expect(page).toHaveURL(/\/login/);
  expect((await page.request.get(image)).status()).toBe(404);

  const owner = await createIsolatedE2eUser(page, testInfo, "nexus-owner");
  const otherContext = await browser.newContext({ baseURL });
  const db = new PrismaClient({ datasourceUrl: dbUrl });
  try {
    const otherPage = await otherContext.newPage();
    const outsider = await createIsolatedE2eUser(otherPage, testInfo, "nexus-outsider");
    // Both accounts qualify to read, but only one has membership after project creation.
    await db.$transaction(async (tx) => {
      for (const { userId } of [owner, outsider]) {
        await tx.$executeRaw`INSERT INTO registry_private.internal_operators (subject_id, active, can_create, expires_at)
          VALUES (${userId}::uuid, true, ${userId === owner.userId}, now() + interval '1 hour')`;
        await tx.$executeRaw`INSERT INTO registry_private.operator_actions (subject_id, action, active, expires_at)
          VALUES (${userId}::uuid, 'READ_DRAFT', true, now() + interval '1 hour')`;
      }
      await tx.$executeRaw`INSERT INTO registry_private.operator_actions (subject_id, action, active, expires_at)
        VALUES (${owner.userId}::uuid, 'EDIT_DRAFT', true, now() + interval '1 hour')`;
    });

    const auth = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data } = await auth.auth.signInWithPassword({ email: owner.email, password: owner.password });
    if (!data.session) throw new Error("Unable to authenticate the disposable Registry writer.");
    await recordE2eSensitiveValue(data.session.access_token);
    await recordE2eSensitiveValue(data.session.refresh_token);
    const headers = { origin: new URL(baseURL).origin, authorization: `Bearer ${data.session.access_token}` };
    const projects = "/api/internal/registry/projects";
    const create = await page.request.post(projects, {
      headers: { ...headers, "idempotency-key": randomUUID() }, data: { slug: "nexus" },
    });
    expect(create.status()).toBe(201);
    const { result: { id } } = await create.json();
    expect(await db.project.findUniqueOrThrow({ where: { id }, include: { memberships: true } })).toMatchObject({
      visibility: "PRIVATE", ownerId: owner.userId,
      memberships: [{ subjectId: owner.userId, roles: ["OWNER"], active: true }],
    });

    const draftPath = `${projects}/${id}/draft`;
    const head = await page.request.get(draftPath + "/head", { headers });
    expect(head.status()).toBe(200);
    const etag = head.headers().etag;
    expect(etag).toBeTruthy();
    const save = await page.request.put(draftPath, {
      headers: { ...headers, "if-match": etag, "idempotency-key": randomUUID() },
      data: { ...draft, manifest: { ...draft.manifest, projectId: id }, presentation: { ...draft.presentation, projectId: id } },
    });
    expect(save.status()).toBe(200);
    expect(await save.json()).toMatchObject({ result: { state: "DRAFT", revision: 2 } });

    await page.goto("/projects");
    await page.locator(`a[href="${overview}"]`).click();
    await expect(page.getByText("私有 · PRIVATE", { exact: true })).toBeVisible();
    await expect(page.getByText(/rev 2/)).toBeVisible();
    const media = await page.request.get(image);
    expect(media.status()).toBe(200);
    expect(media.headers()["content-type"]).toContain("image/webp");
    expect(media.headers()["cache-control"]).toContain("no-store");
    for (const href of paths) {
      const link = page.getByRole("navigation", { name: "NEXUS 项目" }).locator(`a[href="${href}"]`);
      await link.click();
      await expect(link).toHaveAttribute("aria-current", "page");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (href.endsWith("/operations")) {
        await page.getByRole("tab", { name: "入库", exact: true }).click();
        await expect(page.getByRole("tabpanel").getByRole("img")).toHaveAttribute("src", /p4-05-inbound/);
      } else if (href.endsWith("/inventory")) {
        await page.getByRole("button", { name: "下一步", exact: true }).click();
        await expect(page.getByText(/quantity: 2/)).toBeVisible();
      } else if (href.endsWith("/dispatch")) {
        await page.getByRole("button", { name: "下一步", exact: true }).click();
        await expect(page.getByText(/1 \/ [0-9]+ 步/)).toBeVisible();
      } else {
        await page.getByRole("tab", { name: "仓库全景", exact: true }).click();
        await expect(page.getByRole("img", { name: /原生渲染帧.*全景/ })).toHaveAttribute("src", /seq-overview-000/);
        await page.getByRole("tab", { name: /Phong 光照/ }).click();
        await expect(page.getByText("环境光、漫反射与高光", { exact: false }).first()).toBeVisible();
      }
    }

    const signedOut = await browser.newContext({ baseURL });
    try {
      for (const path of [overview, ...paths]) {
        const ownerRsc = await page.request.get(path, { headers: { RSC: "1" } });
        expect(ownerRsc.headers()["cache-control"], path).toMatch(/private.*no-store/);
        const requestModes: Record<string, string>[] = [{ RSC: "1" }, { RSC: "1", "Next-Router-Prefetch": "1" }];
        for (const headers of requestModes) {
          for (const request of [otherPage.request, signedOut.request]) {
            const response = await request.get(path, { headers, maxRedirects: 0 });
            expect(await response.text(), path).not.toMatch(/NEXUS 仓储智能调度|SKU-HIGH-QA|Nexus\.exe|qwen2-7b-instruct|\/showcase\/nexus\//);
          }
        }
      }
    } finally {
      await signedOut.close();
    }

    await otherPage.goto("/projects");
    await expect(otherPage.locator(`a[href="${overview}"]`)).toHaveCount(0);
    for (const path of [overview, ...paths, image]) {
      expect((await otherPage.request.get(path)).status(), path).toBe(404);
    }
  } finally {
    await otherContext.close();
    await db.$disconnect();
  }
});
