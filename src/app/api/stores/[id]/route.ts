import { z } from "zod";
import { fail, ok, parseBody } from "@/lib/http";
import { isAdmin, supabaseAdmin } from "@/lib/supabase/server";

const StoreTypeSchema = z.enum(["express", "longtail", "night", "pharmacy"]);

const updateStoreSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  type: StoreTypeSchema.optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  radius_m: z.number().int().positive().max(50000).optional(),
  prep_minutes: z.number().int().min(1).max(120).optional(),
  stress_level: z.number().int().min(0).max(10).optional(),
  is_active: z.boolean().optional(),
  is_disrupted: z.boolean().optional(),
});

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const storeId = Number((await params).id);
  if (!Number.isFinite(storeId)) return fail(400, "Invalid store id");
  const sb = supabaseAdmin();
  const { data, error } = await sb.from("stores").select("id,name,type,prep_minutes,stress_level,is_disrupted,is_active,created_at").eq("id", storeId).maybeSingle();
  if (error) return fail(500, "Could not load store");
  if (!data) return fail(404, "Store not found");
  return ok(data);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return fail(401, "needs_login");
  const storeId = Number((await params).id);
  if (!Number.isFinite(storeId)) return fail(400, "Invalid store id");
  const [body, err] = await parseBody(req, updateStoreSchema);
  if (err) return err;

  const sb = supabaseAdmin();
  const { data: existing } = await sb.from("stores").select("name,type,location,prep_minutes,stress_level,is_active,is_disrupted").eq("id", storeId).maybeSingle();
  if (!existing) return fail(404, "Store not found");

  let lat = body.lat;
  let lng = body.lng;
  if ((lat === undefined || lng === undefined) && existing.location) {
    const coords = (existing.location as { coordinates: number[] }).coordinates;
    if (coords) { lng = coords[0]; lat = coords[1]; }
  }
  if (lat === undefined || lng === undefined) return fail(400, "Store location missing");

  const radius_m = body.radius_m ?? 3500;
  const { data, error } = await sb.rpc("fresi_q_update_store", {
    p_id: storeId,
    p_name: body.name ?? existing.name,
    p_type: body.type ?? existing.type,
    p_lat: lat,
    p_lng: lng,
    p_radius_m: radius_m,
    p_prep_minutes: body.prep_minutes ?? existing.prep_minutes,
    p_stress_level: body.stress_level ?? existing.stress_level,
    p_is_active: body.is_active ?? existing.is_active,
    p_is_disrupted: body.is_disrupted ?? existing.is_disrupted,
  });
  if (error) return fail(500, "Could not update store");
  return ok(data?.[0] ?? null);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return fail(401, "needs_login");
  const storeId = Number((await params).id);
  if (!Number.isFinite(storeId)) return fail(400, "Invalid store id");
  const sb = supabaseAdmin();
  const { data, error } = await sb.rpc("fresi_q_deactivate_store", { p_id: storeId });
  if (error) return fail(500, "Could not deactivate store");
  if (!data?.length) return fail(404, "Store not found");
  return ok({ id: storeId, is_active: false });
}
