import { blurred, toPins } from "./pins";
import { describe, expect, it, vi } from "vitest";
import { accountSchema, isWebUrl, profileFields } from "./accountForm";
import { isSample, sampleMedicine, sampleMedicines } from "./demo";
import { errorMessage } from "./errors";
import { timeLeft } from "./format";
import { FILTERS, matchesSearch, upkeepFor } from "./medicine";
import { donorEmail } from "../services/notify";
import { searchPlaces } from "../services/places";
import { priceFor } from "./price";
import { sendReportsTo } from "../services/report";

const hours = (n: number) => new Date(Date.now() + n * 3600_000);

describe("search", () => {
  const dolo = { name: "Dolo 650", use: "Paracetamol for fever" };
  it("finds medicines with a quick filter alone", () => {
    expect(matchesSearch(dolo, "", ["Pain killer"])).toBe(true);
    expect(matchesSearch(dolo, "", ["Diabetes"])).toBe(false);
  });
  it("needs both the typed words and a filter to match", () => {
    expect(matchesSearch(dolo, " DOLO ", ["Cold & flu"])).toBe(true);
    expect(matchesSearch(dolo, "insulin", ["Cold & flu"])).toBe(false);
  });
  it("uses lowercase keywords, since it compares lowercase text", () => {
    for (const w of Object.values(FILTERS).flat()) expect(w).toBe(w.toLowerCase());
  });
});

describe("upkeep", () => {
  it("expires out-of-date listings but leaves completed handovers alone", () => {
    expect(upkeepFor({ status: "available", expiry: hours(-1) })).toBe("expire");
    expect(upkeepFor({ status: "handed_over", expiry: hours(-1) })).toBeNull();
  });
  it("releases reservations only after 24 hours", () => {
    expect(upkeepFor({ status: "reserved", expiry: hours(99), reservedAt: hours(-25) })).toBe("release");
    expect(upkeepFor({ status: "reserved", expiry: hours(99), reservedAt: hours(-23) })).toBeNull();
  });
});

describe("account form", () => {
  const base = { email: "a@example.org", password: "secret1", isNgo: false };
  it("never sends undefined to Firestore", () => {
    expect(profileFields("A", "a@example.org")).not.toHaveProperty("ngo");
    const { ngo } = profileFields("A", "a@example.org", { orgName: "Org", regNo: "123", address: "Street", website: "", contact: undefined });
    expect(ngo).toEqual({ orgName: "Org", regNo: "123", address: "Street" });
  });
  it("starts NGOs as seekers until an admin approves them", () => {
    expect(profileFields("A", "a@example.org", { orgName: "Org", regNo: "123", address: "Street" }).role).toBe("seeker");
  });
  it("isn't blocked by NGO fields that are hidden", () => {
    expect(accountSchema("signup").safeParse({ ...base, name: "A", orgName: "", regNo: "", website: "nope" }).success).toBe(true);
    expect(accountSchema("login").safeParse({ ...base, name: "" }).success).toBe(true);
  });
  it("needs the NGO fields when the box is ticked", () => {
    expect(accountSchema("signup").safeParse({ ...base, name: "A", isNgo: true }).success).toBe(false);
  });
  it("only links to web addresses", () => {
    expect(isWebUrl("https://example.org")).toBe(true);
    expect(isWebUrl("javascript:alert(1)")).toBe(false);
  });
});

it("prices for seekers and approved NGOs", () => {
  expect(priceFor({ mrp: 100 }, "seeker")).toBe(30);
  expect(priceFor({ mrp: 1 }, "seeker")).toBe(1);
  expect(priceFor({ mrp: 100, priceForSeeker: 30 }, "ngo")).toBe(0);
});

it("flags medicine that expires soon", () => {
  expect(timeLeft(hours(24 * 10))).toEqual({ label: "10 days left", soon: true });
  expect(timeLeft(hours(24 * 200)).soon).toBe(false);
  expect(timeLeft(hours(-1)).label).toBe("Expired");
});

it("hides raw Firebase errors", () => {
  expect(errorMessage({ code: "auth/internal-error", message: "Firebase: raw" }, "Try again.")).toBe("Try again.");
});

it("gives the donor's email everything the template needs", () => {
  const now = new Date("2026-06-15T12:00:00");
  const email = donorEmail({ name: "Dolo 650", ownerEmail: "d@example.org" }, { email: "t@example.org", displayName: "x".repeat(200) }, "https://site.example", now);
  expect(email).toMatchObject({ to_email: "d@example.org", medicine: "Dolo 650", taker_email: "t@example.org", link: "https://site.example/dashboard" });
  expect(email.taker_name).toHaveLength(80);
  expect(email.held_until).toContain("16 Jun");
});

describe("error reports", () => {
  it("reports faults but not everyday mistakes, and keeps early ones until Sentry loads", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    errorMessage({ code: "auth/invalid-credential" }, "");
    errorMessage({ code: "permission-denied" }, "");
    const sent: unknown[] = [];
    sendReportsTo((e) => sent.push(e));
    expect(sent).toContainEqual({ code: "permission-denied" });
    expect(sent).not.toContainEqual({ code: "auth/invalid-credential" });
  });
});

it("doesn't repeat an address search", async () => {
  const fetch = vi.fn(async () => new Response(JSON.stringify([{ lat: "28.63", lon: "77.21", display_name: "Connaught Place, New Delhi" }])));
  vi.stubGlobal("fetch", fetch);
  expect(await searchPlaces("Connaught  Place")).toEqual([{ lat: 28.63, lng: 77.21, name: "Connaught Place, New Delhi" }]);
  await searchPlaces("connaught place ");
  expect(fetch).toHaveBeenCalledTimes(1);
  vi.unstubAllGlobals();
});

describe("demo", () => {
  it("still has in-date medicines years from now", () => {
    const later = new Date("2036-01-01");
    const list = sampleMedicines(50, later);
    expect(list.length).toBeGreaterThan(4);
    for (const m of list) expect(m.expiry > later).toBe(true);
  });
  it("has something behind every quick filter", () => {
    for (const f of Object.keys(FILTERS)) expect(sampleMedicines(10).some((m) => matchesSearch(m, "", [f]))).toBe(true);
  });
  it("opens samples by id, and nothing else", () => {
    expect(sampleMedicine("sample-cough")?.name).toBe("Cough syrup 100 ml");
    expect(sampleMedicine("sample-toString")).toBeNull();
    expect(isSample("AbC123")).toBe(false);
  });
});

describe("map pins", () => {
  const [a, b] = sampleMedicines(50);
  it("never shows the exact pickup point", () => {
    const home = { lat: 28.613937, lng: 77.209021 };
    const shown = blurred(home);
    expect(shown).not.toEqual(home);
    expect(Math.abs(shown.lat - home.lat)).toBeLessThan(0.0011);
    expect(blurred(shown)).toEqual(shown);
  });
  it("puts medicines from one place on one pin", () => {
    const pins = toPins([a, { ...b, location: a.location }], () => "₹18");
    expect(pins).toHaveLength(1);
    expect(pins[0].text).toBe("2 medicines");
    expect(toPins([a, b], () => "₹18").map((p) => p.text)).toEqual(["₹18", "₹18"]);
  });
});
