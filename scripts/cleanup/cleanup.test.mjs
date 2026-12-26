import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanUp } from "./cleanup.mjs";

const now = new Date("2026-06-15T12:00:00Z");
const hours = (n) => new Date(now.getTime() + n * 3600_000);

function fakeDb(data, updateError) {
  const compare = { "==": (a, b) => a === b, ">": (a, b) => a > b, "<=": (a, b) => a <= b };
  const query = (name, tests) => ({
    where: (k, op, v) => query(name, [...tests, (d) => compare[op](d[k], v)]),
    get: async () => ({
      docs: Object.entries(data[name] ?? {}).filter(([, d]) => tests.every((t) => t(d))).map(([id, d]) => ({
        id,
        updateTime: "v1",
        data: () => d,
        ref: {
          update: async (changes, precondition) => {
            assert.deepEqual(precondition, { lastUpdateTime: "v1" });
            if (updateError) throw updateError;
            data[name][id] = { ...d, ...changes };
          },
        },
      })),
    }),
  });
  return { collection: (name) => query(name, []) };
}

const sample = () => ({
  medicines: {
    stale: { status: "reserved", reservedBy: "a", reservedAt: hours(-25), expiry: hours(999) },
    fresh: { status: "reserved", reservedBy: "a", reservedAt: hours(-23), expiry: hours(999) },
    old: { status: "available", expiry: hours(-1) },
    given: { status: "handed_over", expiry: hours(-1) },
    legacy: { status: "reserved", reservedBy: "a", expiry: hours(999) },
    rebooked: { status: "reserved", reservedBy: "a", expiry: hours(999) },
  },
  reservations: {
    r1: { medicineId: "legacy", takerId: "a", createdAt: hours(-30) },
    r2: { medicineId: "rebooked", takerId: "a", createdAt: hours(-50) },
    r3: { medicineId: "rebooked", takerId: "a", createdAt: hours(-2) },
  },
});

test("releases old reservations and expires old listings, and nothing else", async () => {
  const data = sample();
  assert.deepEqual(await cleanUp(fakeDb(data), { now }), { expired: 1, released: 2, skipped: 0, failed: 0 });
  const status = Object.fromEntries(Object.entries(data.medicines).map(([k, v]) => [k, v.status]));
  assert.deepEqual(status, { stale: "available", fresh: "reserved", old: "expired", given: "handed_over", legacy: "available", rebooked: "reserved" });
  assert.equal(data.medicines.stale.reservedBy, null);
});

test("a dry run counts but changes nothing", async () => {
  const data = sample();
  assert.equal((await cleanUp(fakeDb(data), { now, dryRun: true })).released, 2);
  assert.deepEqual(data, sample());
});

test("skips listings changed since they were read, and reports real failures", async () => {
  assert.equal((await cleanUp(fakeDb(sample(), { code: 9 }), { now })).skipped, 3);
  assert.equal((await cleanUp(fakeDb(sample(), { code: 7, message: "denied" }), { now })).failed, 3);
});
