import { z } from "zod";
import { LOCATION_COOKIE } from "@/lib/config";
import { resolveLocation, getDemoStore } from "@/lib/catalog";
import { fail, ok, parseBody } from "@/lib/http";
import type { DeliveryLocation, Store } from "@/lib/types";

const LocationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  label: z.string().min(1).max(120),
  isDemo: z.boolean().optional(),
  addressId: z.number().int().nullable().optional(),
  components: z
    .object({
      locality: z.string().nullable().optional(),
      city: z.string().nullable().optional(),
      district: z.string().nullable().optional(),
      state: z.string().nullable().optional(),
      pincode: z.string().nullable().optional(),
      country: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});

export async function POST(req: Request) {
  const [body, err] = await parseBody(req, LocationSchema);
  if (err) return err;

  let serviceable: boolean;
  let store: Store | null;
  let stores: unknown[];
  let etaMinutes: number | null;

  if (body.isDemo) {
    const demoStore = await getDemoStore();
    if (!demoStore) return fail(500, "No demo store available");
    serviceable = true;
    store = demoStore;
    stores = [demoStore];
    etaMinutes = Math.max(8, Math.round((demoStore.prep_minutes ?? 4) + (demoStore.stress_level ?? 0) * 2 + 2));
  } else {
    const res = await resolveLocation(body.lat, body.lng);
    serviceable = res.serviceable;
    store = res.store;
    stores = res.stores;
    etaMinutes = res.etaMinutes;
  }

  const loc: DeliveryLocation = {
    label: body.label,
    lat: body.lat,
    lng: body.lng,
    storeId: store?.id ?? null,
    etaMinutes,
    isDemo: body.isDemo ?? false,
    addressId: body.addressId ?? null,
    locality: body.components?.locality ?? null,
    city: body.components?.city ?? null,
    district: body.components?.district ?? null,
    state: body.components?.state ?? null,
    pincode: body.components?.pincode ?? null,
    country: body.components?.country ?? null,
  };
  const response = ok({ serviceable, location: loc, store, stores });
  response.cookies.set(LOCATION_COOKIE, encodeURIComponent(JSON.stringify(loc)), { path: "/", maxAge: 60 * 60 * 24 * 90, sameSite: "lax" });
  return response;
}
