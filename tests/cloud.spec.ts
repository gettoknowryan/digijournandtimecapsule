import { test, expect } from "@playwright/test";

test("Supabase client signs in, uploads, reads back, seals and signs out with simulated network responses", async ({
  page,
}) => {
  const uid = crypto.randomUUID(),
    id = crypto.randomUUID();
  let row: Record<string, unknown> | null = null,
    upload = "",
    downloads = 0;
  const user = {
    id: uid,
    email: "demo@example.test",
    role: "authenticated",
    app_metadata: {},
    user_metadata: {},
  };
  await page.route("**/api/journal", (route) =>
    route.fulfill({
      json: {
        cloud: {
          url: "https://tomoni.example.test",
          key: "sb_publishable_test",
        },
      },
    }),
  );
  await page.route("https://tomoni.example.test/**", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    const reply = (json: unknown) => route.fulfill({ json });
    if (path.endsWith("/token"))
      return reply({
        access_token: "test",
        refresh_token: "test",
        token_type: "bearer",
        expires_in: 3600,
        user,
      });
    if (path.endsWith("/logout")) return reply({});
    if (path.endsWith("/journal_entries")) {
      if (req.method() === "POST") return reply({ id });
      return reply(row ? [row] : []);
    }
    if (path.includes("/storage/v1/object/")) {
      if (req.method() === "POST") {
        upload = path;
        return reply({ Key: path });
      }
      downloads++;
      return route.fulfill({
        path: "public/lake.jpg",
        contentType: "image/jpeg",
      });
    }
    if (path.endsWith("/rpc/save_journal")) {
      const { target, doc, files, opens } = req.postDataJSON();
      expect(target).toBe(id);
      expect(doc.media).toBeUndefined();
      expect(upload).toContain(uid + "/" + id + "/" + files[0]);
      row = {
        id,
        title: doc.title,
        created_at: new Date().toISOString(),
        unlock_at: opens,
        journal_content: opens ? [] : [{ ...doc, attachments: files }],
      };
      return route.fulfill({ status: 204 });
    }
    return route.abort();
  });
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Sign in to write");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill("test-password");
  await click("Sign in");
  await click("New entry");
  await page.getByLabel("Title", { exact: true }).fill("Cloud test");
  await page.getByLabel("Journal text").fill("My memory");
  await page.locator("input[type=file]").setInputFiles("public/lake.jpg");
  await expect(page.locator("dialog img")).toHaveCount(1);
  await click("Save entry");
  await click("Read Cloud test");
  await expect(page.locator("dialog img")).toHaveCount(1);
  await click("Edit entry");
  await page.getByLabel("Seal as a time capsule").check();
  await page.locator("input[type=datetime-local]").fill("2099-01-01T12:00");
  page.once("dialog", (d) => d.accept());
  await click("Seal capsule");
  await click("Read Cloud test");
  await expect(page.locator("dialog")).toContainText("Sealed until");
  expect(downloads).toBe(1);
  await click("Close");
  await page.locator(".profile").click();
  await page.getByLabel("Daily writing reminder").check();
  await page.locator("input[type=time]").fill("00:00");
  await click("Close");
  await click("Dismiss reminder");
  await page.locator(".profile").click();
  await click("Sign out");
  await expect(page.getByText("Sign in to write")).toBeVisible();
});
