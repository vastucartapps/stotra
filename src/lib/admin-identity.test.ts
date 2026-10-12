import test from "node:test";
import assert from "node:assert/strict";
import { identityFromClaims, mayUseAdmin, rolesFromClaims, safeReturnTo } from "./admin-identity.ts";

test("roles are read from the identity service's own claim", () => {
  assert.deepEqual(rolesFromClaims({ realm_access: { roles: ["admin", "customer"] } }), ["admin", "customer"]);
  assert.deepEqual(rolesFromClaims({}), []);
  assert.deepEqual(rolesFromClaims(null), []);
  assert.deepEqual(rolesFromClaims({ realm_access: { roles: "admin" } }), []);
  assert.deepEqual(rolesFromClaims({ realm_access: { roles: ["admin", 7, null] } }), ["admin"]);
});

test("an administrator or a content editor may edit the library", () => {
  assert.equal(mayUseAdmin(["admin"]), true);
  assert.equal(mayUseAdmin(["content_editor"]), true);
  assert.equal(mayUseAdmin(["customer", "content_editor"]), true);
});

test("nobody else may, including other staff", () => {
  // An allow-list: a partner, a manager or a support agent has no business editing the stotra library, and
  // a role invented later gets nothing here until somebody decides it belongs.
  for (const roles of [["customer"], ["partner"], ["manager"], ["support_agent"], ["ads_manager"], [], null, undefined]) {
    assert.equal(mayUseAdmin(roles), false, JSON.stringify(roles));
  }
});

test("a session carries a person, not just the fact somebody knew a password", () => {
  const who = identityFromClaims({ sub: "u1", email: "a@b.in", name: "A", realm_access: { roles: ["admin"] } });
  assert.deepEqual(who, { sub: "u1", email: "a@b.in", name: "A", roles: ["admin"] });
});

test("an identity with no person in it is refused", () => {
  assert.equal(identityFromClaims({ email: "a@b.in" }), null);
  assert.equal(identityFromClaims({ sub: "u1" }), null);
  assert.equal(identityFromClaims(null), null);
});

test("a nameless account is known by its address", () => {
  assert.equal(identityFromClaims({ sub: "u1", email: "a@b.in" })?.name, "a@b.in");
  assert.equal(identityFromClaims({ sub: "u1", email: "a@b.in", name: "   " })?.name, "a@b.in");
});

test("sign-in only ever returns somewhere on this site", () => {
  assert.equal(safeReturnTo("/admin/stotra"), "/admin/stotra");
  for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", "/%2fevil.test", "", null, undefined]) {
    assert.equal(safeReturnTo(bad), "/admin");
  }
});

test("roles are taken from where the identity service actually puts them", () => {
  // Who they are is in the identity token; their roles are in the access token. Reading the identity token
  // alone found no roles at all, so an administrator was refused their own admin.
  const id = { sub: "u1", email: "a@b.in", name: "A" };
  const access = { realm_access: { roles: ["admin"] } };
  assert.deepEqual(identityFromClaims({ ...id, ...access })?.roles, ["admin"]);
  assert.deepEqual(identityFromClaims(id)?.roles, []);
});
