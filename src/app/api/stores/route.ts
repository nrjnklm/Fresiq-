import { z } from "zod";
import { fail, ok, parseBody } from "@/lib/http";
import { isAdmin, supabaseAdmin } from "@/lib/supabase/server";

const StoreTypeSchema = z.enum(["express", "longtail", "night", "pharmacy"]);

const createStoreSchema = z.object({
  name: z.string().min(1).max(100),
  type: StoreTypeSchema,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radius_m: z.number().int().positive().max(50000),
  prep_minutes: z.number().int().min(1).max(120).default(4),
  stress_level: z.number().int().min(0).max(10).default(0),
});

export async function GET() {
  const sb = supabaseAdmin();
  const { data, error } = await sb.from("stores").select("id,name,type,prep_minutes,stress_level,is_disrupted,is_active,created_at").order("name");
  if (error) return fail(500, "Could not load stores");
  return ok(data ?? []);
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return fail(401, "needs_login");
  const [body, err] = await parseBody(req, createStoreSchema);
  if (err) return err;
  const admin = supabaseAdmin();
  const { data, error } = await admin.rpc("fresi_q_create_store", {
    p_name: body.name,
    p_type: body.type,
    p_lat: body.lat,
    p_lng: body.lng,
    p_radius_m: body.radius_m,
    p_prep_minutes: body.prep_minutes,
    p_stress_level: body.stress_level,
  });
  if (error) return fail(500, "Could not create store");
  return ok(data?.[0] ?? null);
}
