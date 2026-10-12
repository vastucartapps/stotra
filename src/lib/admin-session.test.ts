import test from "node:test";
import assert from "node:assert/strict";
import {
  SESSION_TTL_SECONDS,
  adminFromCookie,
  createSessionToken,
  readSessionToken,
} from "./admin-session.ts";

const SECRET = "x".repeat(40);
const WHO = { sub: "u1", email: "a@b.in", name: "A", roles: ["admin"] };

test("a session says who it belongs to", async () => {
  const token = await createSessionToken(SECRET, WHO);
  assert.deepEqual(await readSessionToken(token, SECRET), WHO);
});

test("a token signed with another secret is refused", async () => {
  const token = await createSessionToken(SECRET, WHO);
  assert.equal(await readSessionToken(token, "y".repeat(40)), null);
});

test("the person inside cannot be edited without breaking the signature", async () => {
  // The whole point of carrying the roles: if they could be rewritten, the session would be the password again.
  const token = await createSessionToken(SECRET, { ...WHO, roles: ["customer"] });
  const [v, exp, , sig] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ ...WHO, roles: ["admin"] })).toString("base64url");
  assert.equal(await readSessionToken(`${v}.${exp}.${forged}.${sig}`, SECRET), null);
});

test("an expired session is refused", async () => {
  const token = await createSessionToken(SECRET, WHO, Date.now() - (SESSION_TTL_SECONDS + 10) * 1000);
  assert.equal(await readSessionToken(token, SECRET), null);
});

test("a session claiming to last longer than we issue is refused", async () => {
  const token = await createSessionToken(SECRET, WHO, Date.now() + 60 * 60 * 1000);
  assert.equal(await readSessionToken(token, SECRET), null);
});

test("the old password-era session is not honoured", async () => {
  // v1 said only "somebody knew the shared password". It cannot name a person, so it is not a session now.
  assert.equal(await readSessionToken("v1.9999999999.AAAAAAAAAAAAAAAAAAAAAA.AAAA", SECRET), null);
});

test("nonsense is refused rather than throwing", async () => {
  for (const bad of ["", "...", "v2.notanumber.x.y", "v2.9999999999.!!!.y"]) {
    assert.equal(await readSessionToken(bad, SECRET), null, bad);
  }
});

test("a cookie from somebody who no longer holds a role gets nothing", async () => {
  process.env.ADMIN_SESSION_SECRET = SECRET;
  const allowed = await createSessionToken(SECRET, WHO);
  const revoked = await createSessionToken(SECRET, { ...WHO, roles: ["customer"] });
  assert.deepEqual(await adminFromCookie(allowed), WHO);
  assert.equal(await adminFromCookie(revoked), null);
  assert.equal(await adminFromCookie(undefined), null);
});
