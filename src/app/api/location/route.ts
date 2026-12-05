import { z } from "zod";
import { LOCATION_COOKIE } from "@/lib/config";
import { resolveLocation } from "@/lib/catalog";
import { fail, ok, parseBody } from "@/lib/http";
import type { DeliveryLocation } from "@/lib/types";

const LocationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  label: z.string().min(1).max(120),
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
  try {
    const res = await resolveLocation(body.lat, body.lng);
    const loc: DeliveryLocation = {
      label: body.label,
      lat: body.lat,
      lng: body.lng,
      storeId: res.store?.id ?? null,
      etaMinutes: res.etaMinutes,
      addressId: body.addressId ?? null,
      locality: body.components?.locality ?? null,
      city: body.components?.city ?? null,
      district: body.components?.district ?? null,
      state: body.components?.state ?? null,
      pincode: body.components?.pincode ?? null,
      country: body.components?.country ?? null,
    };
    const response = ok({ serviceable: res.serviceable, location: loc, store: res.store, stores: res.stores });
    response.cookies.set(LOCATION_COOKIE, encodeURIComponent(JSON.stringify(loc)), { path: "/", maxAge: 60 * 60 * 24 * 90, sameSite: "lax" });
    return response;
  } catch (e) {
    return fail(500, (e as Error).message);
  }
}
