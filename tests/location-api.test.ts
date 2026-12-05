import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:3000";

interface LocationResponse {
  serviceable: boolean;
  store: { id: string } | null;
  location: {
    lat: number;
    lng: number;
    label: string;
    isDemo?: boolean;
    locality?: string;
    city?: string;
    district?: string;
    state?: string;
    pincode?: string;
    country?: string;
  };
}

interface NominatimResult {
  display_name: string;
}

test.describe("FRESIQ Delivery Location API E2E Tests", () => {

  // ── Scenario 5: Address inside active store delivery polygon ──
  test("address inside Gachibowli store delivery polygon is serviceable", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/location`, {
      data: {
        lat: 17.4480,
        lng: 78.3550,
        label: "Test address near Gachibowli",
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
    expect(res.ok()).toBe(true);
    const body: LocationResponse = await res.json();
    expect(body.serviceable).toBe(true);
    expect(body.store).toBeDefined();
    expect(body.store!.id).toBeDefined();
  });

  // ── Scenario 6: Address far outside all store delivery polygons ──
  test("address far outside all store delivery polygons is not serviceable", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/location`, {
      data: {
        lat: 13.0827,
        lng: 80.2707,
        label: "Chennai address",
        components: {
          locality: "T Nagar",
          city: "Chennai",
          district: "Chennai",
          state: "Tamil Nadu",
          pincode: "600017",
          country: "India",
        },
      },
    });
    expect(res.ok()).toBe(true);
    const body: LocationResponse = await res.json();
    expect(body.serviceable).toBe(false);
    expect(body.store).toBeNull();
  });

  // ── Scenario 11: Server-side validation of coordinates ──
  test("API rejects invalid latitude (>90)", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/location`, {
      data: { lat: 91, lng: 78.3489, label: "Test" },
    });
    expect(res.ok()).toBe(false);
  });

  test("API rejects invalid longitude (>180)", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/location`, {
      data: { lat: 17.4401, lng: 181, label: "Test" },
    });
    expect(res.ok()).toBe(false);
  });

  test("API rejects missing label", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/location`, {
      data: { lat: 17.4401, lng: 78.3489 },
    });
    expect(res.ok()).toBe(false);
  });

  // ── Scenario: Demo location selection (no GPS, no address) ──
  test("demo location selection returns serviceable with demo store", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/location`, {
      data: {
        lat: 12.2958,
        lng: 76.6394,
        label: "Mysuru, Karnataka (Demo)",
        isDemo: true,
      },
    });
    expect(res.ok()).toBe(true);
    const body: LocationResponse = await res.json();
    expect(body.serviceable).toBe(true);
    expect(body.location.isDemo).toBe(true);
    expect(body.store).toBeDefined();
    expect(body.store!.id).toBeDefined();
  });

  test("demo location label is marked as demo", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/location`, {
      data: {
        lat: 12.2958,
        lng: 76.6394,
        label: "Mysuru, Karnataka (Demo)",
        isDemo: true,
      },
    });
    expect(res.ok()).toBe(true);
    const body: LocationResponse = await res.json();
    expect(body.location.label).toContain("Demo");
  });

  test("API accepts valid coordinates with address components", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/location`, {
      data: {
        lat: 17.4480,
        lng: 78.3550,
        label: "Valid address",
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
    expect(res.ok()).toBe(true);
    const body: LocationResponse = await res.json();
    expect(body.location.locality).toBe("Gachibowli");
    expect(body.location.city).toBe("Hyderabad");
    expect(body.location.district).toBe("Ranga Reddy");
    expect(body.location.state).toBe("Telangana");
    expect(body.location.pincode).toBe("500032");
    expect(body.location.country).toBe("India");
  });

  // ── Scenario 3: Verify address component extraction via Nominatim ──
  test("Nominatim returns results for Hyderabad (India-prioritized geocoding)", async ({ request }) => {
    const res = await request.get(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=Gachibowli%2C%20Hyderabad%2C%20Telangana&countrycodes=in&accept-language=en&limit=5`,
      { headers: { "User-Agent": "FRESIQ/1.0" } },
    );
    expect(res.ok()).toBe(true);
    const results: NominatimResult[] = await res.json();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].display_name.toLowerCase()).toContain("india");
  });

  test("Nominatim returns results for Bengaluru (India-prioritized geocoding)", async ({ request }) => {
    const res = await request.get(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=Koramangala%2C%20Bengaluru%2C%20Karnataka&countrycodes=in&accept-language=en&limit=5`,
      { headers: { "User-Agent": "FRESIQ/1.0" } },
    );
    expect(res.ok()).toBe(true);
    const results: NominatimResult[] = await res.json();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].display_name.toLowerCase()).toContain("india");
  });

  test("Nominatim returns results for Mumbai (India-prioritized geocoding)", async ({ request }) => {
    const res = await request.get(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=Bandra%2C%20Mumbai%2C%20Maharashtra&countrycodes=in&accept-language=en&limit=5`,
      { headers: { "User-Agent": "FRESIQ/1.0" } },
    );
    expect(res.ok()).toBe(true);
    const results: NominatimResult[] = await res.json();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].display_name.toLowerCase()).toContain("india");
  });

  test("Nominatim returns results for Delhi (India-prioritized geocoding)", async ({ request }) => {
    const res = await request.get(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=Connaught%20Place%2C%20New%20Delhi%2C%20Delhi&countrycodes=in&accept-language=en&limit=5`,
      { headers: { "User-Agent": "FRESIQ/1.0" } },
    );
    expect(res.ok()).toBe(true);
    const results: NominatimResult[] = await res.json();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].display_name.toLowerCase()).toContain("india");
  });

  // ── Scenario 4: Invalid and incomplete addresses ──
  test("Nominatim returns no results for gibberish query", async ({ request }) => {
    const res = await request.get(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&q=asdfghjkl%20qwertyuiop%20xyz&countrycodes=in&accept-language=en&limit=5`,
      { headers: { "User-Agent": "FRESIQ/1.0" } },
    );
    expect(res.ok()).toBe(true);
    const results: NominatimResult[] = await res.json();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
  });

  // ── Scenario 10: API failures and loading states ──
  test("location API handles empty body gracefully", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/location`, {
      data: {},
    });
    expect(res.ok()).toBe(false);
  });

  test("location API returns 422 for invalid lat/lng types", async ({ request }) => {
    const res = await request.post(`${BASE_URL}/api/location`, {
      data: { lat: "not-a-number", lng: 78.3489, label: "Test" },
    });
    expect(res.ok()).toBe(false);
  });
});
