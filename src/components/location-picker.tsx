"use client";
import { useEffect, useState } from "react";
import { supabaseBrowserConfigured } from "@/lib/supabase/browser";
import { useApp } from "./providers";
import { Sheet } from "./sheet";
import { DEMO_LOCATIONS } from "@/lib/config";
import type { GeoAddressComponents } from "@/lib/types";

interface Address {
  id: number;
  label: string;
  line1: string;
  area: string;
  lat: number;
  lng: number;
}

interface GeoResult {
  lat: number;
  lng: number;
  label: string;
  components: GeoAddressComponents;
}

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    suburb?: string;
    neighbourhood?: string;
    city_district?: string;
    state?: string;
    postcode?: string;
    country?: string;
    country_code?: string;
  };
}

const INDIA_COUNTRY_CODE = "in";

export function LocationPicker() {
  const { panel, openPanel, setLocation, userEmail } = useApp();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [manualAddress, setManualAddress] = useState("");
  const [geoResults, setGeoResults] = useState<GeoResult[]>([]);
  const [geoBusy, setGeoBusy] = useState(false);

  useEffect(() => {
    if (panel !== "location" || !userEmail) return;
    fetch("/api/addresses")
      .then((r) => (r.ok ? r.json() : { addresses: [] }))
      .then((d) => setAddresses(d.addresses));
  }, [panel, userEmail]);

  async function choose(input: {
    lat: number;
    lng: number;
    label: string;
    components?: GeoAddressComponents;
    addressId?: number;
  }) {
    setBusy(true);
    setMessage(null);
    try {
      const { serviceable } = await setLocation({
        lat: input.lat,
        lng: input.lng,
        label: input.label,
        addressId: input.addressId,
        components: input.components,
      });
      if (serviceable) openPanel(null);
      else setMessage("Address accepted, but we don’t deliver to this area yet.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function chooseDemo() {
    const demo = DEMO_LOCATIONS[0];
    if (!demo) return;
    setBusy(true);
    setMessage(null);
    try {
      const { serviceable } = await setLocation({
        lat: demo.lat,
        lng: demo.lng,
        label: demo.label,
        isDemo: true,
        components: { city: demo.city, state: demo.state, country: demo.country },
      });
      if (serviceable) openPanel(null);
      else setMessage("Demo location accepted, but no store is configured for simulated browsing.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function useGps() {
    if (!navigator.geolocation) {
      return setMessage("Your browser can’t share location. Please type your address below.");
    }
    setBusy(true);
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        try {
          const result = await reverseGeocode(lat, lng);
          choose({ lat, lng, label: result.label, components: result.components });
        } catch {
          choose({ lat, lng, label: "Current location" });
        }
      },
      (err) => {
        setBusy(false);
        switch (err.code) {
          case err.PERMISSION_DENIED:
            setMessage("Location permission denied. Please type your address below.");
            break;
          case err.POSITION_UNAVAILABLE:
            setMessage("Location unavailable. Please try again or type your address below.");
            break;
          case err.TIMEOUT:
            setMessage("Location request timed out. Please try again or type your address below.");
            break;
          default:
            setMessage("Could not get your location. Please type your address below.");
        }
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
  }

  async function reverseGeocode(lat: number, lng: number): Promise<GeoResult> {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=en`,
        { headers: { "User-Agent": "FRESIQ/1.0" } },
      );
      if (!res.ok) throw new Error("Reverse geocode failed");
      const data = await res.json();
      const addr = data.address ?? {};
      const components = extractComponents(addr);
      const label = buildLabel(components);
      return { lat: Number(data.lat), lng: Number(data.lon), label, components };
    } catch {
      return { lat, lng, label: "Current location", components: {} };
    }
  }

  async function geocodeAddress() {
    const q = manualAddress.trim();
    if (!q) return;
    setGeoBusy(true);
    setGeoResults([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&countrycodes=${INDIA_COUNTRY_CODE}&accept-language=en&limit=5`,
        { headers: { "User-Agent": "FRESIQ/1.0" } },
      );
      if (!res.ok) throw new Error("Geocode failed");
      const data = await res.json();
      const results: GeoResult[] = (data ?? [])
        .filter((r: NominatimResult) => r.address?.country_code?.toLowerCase() === INDIA_COUNTRY_CODE)
        .slice(0, 5)
        .map((r: NominatimResult) => {
          const components = extractComponents(r.address);
          return {
            lat: Number(r.lat),
            lng: Number(r.lon),
            label: r.display_name || q,
            components,
          };
        });
      if (results.length === 0) {
        setMessage("No address found for that query. Try adding a city, state, or PIN code — or use the demo delivery location above to browse without an address.");
      } else {
        setGeoResults(results);
      }
    } catch {
      setMessage("Could not look up that address. Try entering a nearby landmark.");
    } finally {
      setGeoBusy(false);
    }
  }

  function extractComponents(addr: NominatimResult["address"]): GeoAddressComponents {
    if (!addr) return {};
    const city = addr.city || addr.town || addr.village || "";
    return {
      locality: addr.suburb || addr.neighbourhood || addr.city_district || null,
      city: city || null,
      district: addr.county || addr.city_district || null,
      state: addr.state || null,
      pincode: addr.postcode || null,
      country: addr.country || "India",
    };
  }

  function buildLabel(c: GeoAddressComponents): string {
    const parts = [c.locality, c.city, c.state, c.pincode].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : "Current location";
  }

  if (!supabaseBrowserConfigured()) {
    return (
      <Sheet open={panel === "location"} onClose={() => openPanel(null)} title="Set up delivery location">
        <div className="space-y-5 p-4">
          <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
            <p className="font-medium text-amber-900">Supabase not configured</p>
            <p className="text-sm text-amber-800 mt-1">
              Set <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
              <code className="font-mono text-xs">.env.local</code>, then restart the dev server.
            </p>
          </div>
          <p className="text-sm text-text-muted">
            Delivery location features require a Supabase project. See docs/DATABASE.md.
          </p>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open={panel === "location"} onClose={() => openPanel(null)} title="Choose delivery location">
      <div className="space-y-5 p-4">
        <button onClick={useGps} disabled={busy} className="btn-primary disabled:opacity-50">
          {busy ? "Locating…" : "Use my current location"}
        </button>
        {message && (
          <p className="rounded-md border border-amber-100 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
            {message}
          </p>
        )}

        <div className="rounded-md border border-brand-100 bg-brand-50 p-4">
          <p className="eyebrow text-text-muted">Demo delivery location</p>
          <button
            onClick={chooseDemo}
            disabled={busy}
            className="w-full flex items-center justify-start gap-3 rounded-md border p-3 text-left text-sm text-brand-700 transition-colors hover:bg-brand-100 disabled:opacity-50"
          >
            <span className="text-[12px]">🏪</span>
            <div>
              <p className="font-medium">{DEMO_LOCATIONS[0]?.label}</p>
              <p className="text-xs text-text-muted">
                Simulated delivery centre — no real delivery coverage
              </p>
            </div>
          </button>
          <p className="text-[10px] text-text-muted mt-2">
            Browse the simulated grocery catalogue without sharing your location. Demo orders are simulated — no real delivery is available.
          </p>
        </div>

        <div>
          <p className="eyebrow text-text-muted">Enter any Indian address</p>
          <div className="flex gap-2">
            <input
              value={manualAddress}
              onChange={(e) => setManualAddress(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && geocodeAddress()}
              placeholder="e.g. Connaught Place, New Delhi, Delhi 110001"
              className="flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            />
            <button onClick={geocodeAddress} disabled={geoBusy || !manualAddress.trim()} className="px-3 py-2 rounded-md border border-border bg-surface text-sm text-ink disabled:opacity-50 hover:bg-surface-soft">
              {geoBusy ? "Searching…" : "Find"}
            </button>
          </div>
          {geoResults.length > 0 && (
            <ul className="mt-2 space-y-1">
              {geoResults.map((r, i) => (
                <li key={i}>
                  <button
                    onClick={() => choose({ lat: r.lat, lng: r.lng, label: r.label, components: r.components })}
                    disabled={busy}
                    className="w-full flex items-center justify-between rounded-md border p-3 text-left text-sm text-ink transition-colors hover:bg-surface-soft disabled:opacity-50"
                  >
                    <div>
                      <p className="font-medium">{r.label}</p>
                      {r.components.city && (
                        <p className="text-xs text-text-muted">
                          {r.components.city}{r.components.state ? `, ${r.components.state}` : ""}
                          {r.components.pincode ? ` • ${r.components.pincode}` : ""}
                        </p>
                      )}
                    </div>
                    <span className="text-[10px] font-semibold text-ink">→</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {addresses.length > 0 && (
          <div>
            <p className="eyebrow text-text-muted">Saved addresses</p>
            <ul className="space-y-2">
              {addresses.map((a) => (
                <li key={a.id}>
                  <button
                    disabled={busy}
                    onClick={() => choose({ lat: a.lat, lng: a.lng, label: `${a.label} - ${a.line1}`, addressId: a.id })}
                    className={`w-full flex items-center justify-between rounded-md border p-3 transition-colors ${busy ? "opacity-50" : ""}`}
                  >
                    <div>
                      <p className="font-medium text-ink">{a.label}</p>
                      <p className="text-xs text-text-muted">
                        {a.line1}
                        {a.area ? `, ${a.area}` : ""}
                      </p>
                    </div>
                    <span className="text-[10px] font-semibold text-ink">→</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Sheet>
  );
}
