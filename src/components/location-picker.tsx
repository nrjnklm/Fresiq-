"use client";
import { useEffect, useState } from "react";
import { supabaseBrowserConfigured } from "@/lib/supabase/browser";
import { useApp } from "./providers";
import { Sheet } from "./sheet";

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
  city?: string;
}

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
  address?: { city?: string; town?: string; village?: string };
}

const CITY_AREAS: Record<string, GeoResult[]> = {
  hyderabad: [
    { label: "Gachibowli", lat: 17.4401, lng: 78.3489, city: "Hyderabad" },
    { label: "Madhapur", lat: 17.4483, lng: 78.3915, city: "Hyderabad" },
    { label: "Kondapur", lat: 17.4615, lng: 78.3635, city: "Hyderabad" },
    { label: "HITEC City", lat: 17.4474, lng: 78.3762, city: "Hyderabad" },
  ],
  bengaluru: [
    { label: "Koramangala", lat: 12.9352, lng: 77.6245, city: "Bengaluru" },
    { label: "Indiranagar", lat: 12.9784, lng: 77.6408, city: "Bengaluru" },
    { label: "Whitefield", lat: 12.9698, lng: 77.7500, city: "Bengaluru" },
  ],
  mumbai: [
    { label: "Bandra", lat: 19.0596, lng: 72.8295, city: "Mumbai" },
    { label: "Andheri", lat: 19.1197, lng: 72.8464, city: "Mumbai" },
    { label: "Powai", lat: 19.1176, lng: 72.9061, city: "Mumbai" },
  ],
  delhi: [
    { label: "Connaught Place", lat: 28.6277, lng: 77.2184, city: "Delhi" },
    { label: "Saket", lat: 28.5243, lng: 77.2067, city: "Delhi" },
    { label: "Dwarka", lat: 28.5892, lng: 77.0390, city: "Delhi" },
  ],
};

export function LocationPicker() {
  const { panel, openPanel, setLocation, userEmail } = useApp();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [manualAddress, setManualAddress] = useState("");
  const [geoResults, setGeoResults] = useState<GeoResult[]>([]);
  const [geoBusy, setGeoBusy] = useState(false);
  const [detectedCity, setDetectedCity] = useState<string | null>(null);

  useEffect(() => {
    if (panel !== "location" || !userEmail) return;
    fetch("/api/addresses")
      .then((r) => (r.ok ? r.json() : { addresses: [] }))
      .then((d) => setAddresses(d.addresses));
  }, [panel, userEmail]);

  async function choose(input: { lat: number; lng: number; label: string; addressId?: number }) {
    setBusy(true);
    setMessage(null);
    try {
      const { serviceable } = await setLocation(input);
      if (serviceable) openPanel(null);
      else setMessage("Sorry, we don't deliver there yet. Try one of the areas below.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function useGps() {
    if (!navigator.geolocation) {
      return setMessage("Your browser can't share location. Pick an area below.");
    }
    setBusy(true);
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        try {
          const label = await reverseGeocode(lat, lng);
          setDetectedCity(label.city ?? null);
          choose({ lat, lng, label: label.label });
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

  async function reverseGeocode(lat: number, lng: number): Promise<{ label: string; city?: string }> {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=en`,
        { headers: { "User-Agent": "FRESIQ/1.0" } },
      );
      if (!res.ok) throw new Error("Reverse geocode failed");
      const data = await res.json();
      const addr = data.address ?? {};
      const city = addr.city || addr.town || addr.village || addr.county || "";
      const area = addr.suburb || addr.neighbourhood || addr.city_district || "";
      const label = area ? `${area}, ${city}` : city || "Current location";
      return { label, city: city || undefined };
    } catch {
      return { label: "Current location" };
    }
  }

  async function geocodeAddress() {
    const q = manualAddress.trim();
    if (!q) return;
    setGeoBusy(true);
    setGeoResults([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&accept-language=en`,
        { headers: { "User-Agent": "FRESIQ/1.0" } },
      );
      if (!res.ok) throw new Error("Geocode failed");
      const data = await res.json();
      const results: GeoResult[] = (data ?? []).slice(0, 5).map((r: NominatimResult) => ({
        lat: Number(r.lat),
        lng: Number(r.lon),
        label: r.display_name || q,
        city: r.address?.city || r.address?.town || r.address?.village || "",
      }));
      setGeoResults(results);
    } catch {
      setMessage("Could not look up that address. Try entering a nearby landmark.");
    } finally {
      setGeoBusy(false);
    }
  }

  const popularAreas = detectedCity ? CITY_AREAS[detectedCity.toLowerCase()] ?? [] : [];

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

        <div>
          <p className="eyebrow text-text-muted">Enter address manually</p>
          <div className="flex gap-2">
            <input
              value={manualAddress}
              onChange={(e) => setManualAddress(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && geocodeAddress()}
              placeholder="e.g. Connaught Place, Delhi"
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
                    onClick={() => choose({ lat: r.lat, lng: r.lng, label: r.label })}
                    disabled={busy}
                    className="w-full flex items-center justify-between rounded-md border p-3 text-left text-sm text-ink transition-colors hover:bg-surface-soft disabled:opacity-50"
                  >
                    <div>
                      <p className="font-medium">{r.label}</p>
                      {r.city && <p className="text-xs text-text-muted">{r.city}</p>}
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

        <div>
          <p className="eyebrow text-text-muted">
            {detectedCity ? `Popular areas in ${detectedCity}` : "Popular areas"}
          </p>
          {popularAreas.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {popularAreas.map((p) => (
                <button
                  key={p.label}
                  disabled={busy}
                  onClick={() => choose({ ...p })}
                  className="rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-soft disabled:opacity-50"
                >
                  {p.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-text-muted">No popular areas for your city yet. Add a custom address above.</p>
          )}
        </div>
      </div>
    </Sheet>
  );
}
