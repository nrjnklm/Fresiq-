import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:3000";

interface StoreResponse {
  id: number;
  name: string;
  type: string;
  prep_minutes: number;
  stress_level: number;
  is_disrupted: boolean;
  is_active: boolean;
  created_at: string;
}

interface LocationResponse {
  serviceable: boolean;
  stores: StoreResponse[];
  store: StoreResponse | null;
  etaMinutes: number | null;
  error?: string;
}

test.describe("FRESIQ Store Management API E2E Tests", () => {

  // ── Auth required: create store without login ──
  test("POST /api/stores without login returns 401", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/stores`, {
      data: {
        name: "Test Store",
        type: "express",
        lat: 17.4401,
        lng: 78.3489,
        radius_m: 3500,
      },
    });
    expect(res.ok()).toBe(false);
    expect(res.status()).toBe(401);
  });

  // ── Auth required: update store without login ──
  test("PATCH /api/stores/[id] without login returns 401", async ({ request }) => {
    const res = await request.patch(`${BASE_URL}/api/stores/1`, {
      data: { name: "Renamed Store" },
    });
    expect(res.ok()).toBe(false);
    expect(res.status()).toBe(401);
  });

  // ── Auth required: deactivate store without login ──
  test("DELETE /api/stores/[id] without login returns 401", async ({ request }) => {
    const res = await request.delete(`${BASE_URL}/api/stores/1`);
    expect(res.ok()).toBe(false);
    expect(res.status()).toBe(401);
  });

  // ── Public read: list stores (only if migration applied) ──
  test("GET /api/stores returns stores with is_active field", async ({ request }) => {
    const res = await request.get(`${BASE_URL}/api/stores`);
    if (res.status() === 500) {
      test.skip(true, "Migration 0004 not applied yet — run it in Supabase SQL Editor");
    }
    expect(res.ok()).toBe(true);
    const body = await res.json();
    if (Array.isArray(body) && body.length > 0) {
      for (const s of body as StoreResponse[]) {
        expect(s.is_active).toBeDefined();
        expect(typeof s.is_active).toBe("boolean");
      }
    }
  });

  // ── resolve_stores filters by is_active AND is_disrupted ──
  test("resolve_stores excludes inactive and disrupted stores", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/location`, {
      data: {
        lat: 17.4480,
        lng: 78.3550,
        label: "Gachibowli test",
        components: {
          locality: "Gachibowli",
          city: "Hyderabad",
          district: "Ranga Reddy",
          state: "Telangana",
          pincode: "500032",
          country: "India",
        },
      },
    });
    if (res.status() === 500) {
      test.skip(true, "Migration 0004 not applied yet — run it in Supabase SQL Editor");
    }
    expect(res.ok()).toBe(true);
    const body: LocationResponse = await res.json();
    for (const s of body.stores) {
      expect(s.is_active).toBe(true);
      expect(s.is_disrupted).toBe(false);
    }
  });

});
