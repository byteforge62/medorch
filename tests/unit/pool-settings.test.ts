import assert from "node:assert/strict";
import test from "node:test";

import {
  isPooledConnection,
  resolvePoolSettings,
} from "../../src/server/db/pool";

const pooled =
  "postgresql://user:pass@ep-cool-name-123456-pooler.eu-west-2.aws.neon.tech/medorch?sslmode=require";
const direct =
  "postgresql://user:pass@ep-cool-name-123456.eu-west-2.aws.neon.tech/medorch?sslmode=require";

test("isPooledConnection recognises Neon pooler and 6543 endpoints", () => {
  assert.equal(isPooledConnection(pooled), true);
  assert.equal(
    isPooledConnection("postgresql://user:pass@db.example.com:6543/medorch"),
    true,
  );
  assert.equal(isPooledConnection(direct), false);
  assert.equal(isPooledConnection("not a url"), false);
});

test("a pooled endpoint keeps the pg default pool size", () => {
  assert.deepEqual(resolvePoolSettings(pooled, {}), {
    max: 10,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 10_000,
  });
});

test("a direct endpoint is limited to one connection per instance", () => {
  assert.equal(resolvePoolSettings(direct, {}).max, 1);
});

test("DATABASE_POOL_MAX overrides the detected value", () => {
  assert.equal(
    resolvePoolSettings(direct, { DATABASE_POOL_MAX: "3" }).max,
    3,
  );
});

test("an invalid DATABASE_POOL_MAX is rejected rather than ignored", () => {
  assert.throws(
    () => resolvePoolSettings(pooled, { DATABASE_POOL_MAX: "0" }),
    /DATABASE_POOL_MAX/,
  );
  assert.throws(
    () => resolvePoolSettings(pooled, { DATABASE_POOL_MAX: "many" }),
    /DATABASE_POOL_MAX/,
  );
});
