-- FRESIQ migration 0004: store activation status + admin write RPCs
-- Run after 0001 → 0002 → 0003.

-- Add activation flag to stores. Inactive stores are excluded from
-- delivery coverage (resolve_stores) and from the store picker.
alter table stores add column if not exists is_active boolean not null default true;

-- Update resolve_stores so only active, non-disrupted stores are returned.
-- The app layer (resolveLocation) also filters, but pushing this into SQL
-- keeps the coverage query correct at the database level.
--
-- PostgreSQL does not allow changing a function's return type via
-- CREATE OR REPLACE, so drop the old definition first. Dropping the
-- function also drops its grants; they are re-granted at the end of this
-- migration. This does not touch table data, RLS policies, or other functions.
drop function if exists resolve_stores(double precision, double precision);

create function resolve_stores(p_lat double precision, p_lng double precision)
returns table (id int, name text, type text, prep_minutes int, stress_level smallint,
               is_disrupted boolean, is_active boolean, distance_m double precision)
language sql stable as $$
  select s.id, s.name, s.type, s.prep_minutes, s.stress_level, s.is_disrupted,
         s.is_active,
         st_distance(s.location, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography) as distance_m
  from stores s
  where st_covers(s.service_area, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography)
    and s.is_active
    and not s.is_disrupted
  order by (s.type <> 'express'), distance_m;
$$;

-- Build a circular service-area polygon (meters) around a center point.
create or replace function service_area_circle(p_lat double precision, p_lng double precision, p_radius_m double precision)
returns geography(Polygon,4326)
language sql stable as $$
  select st_buffer(st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, p_radius_m)::geography(Polygon,4326);
$$;

-- Admin: create a store. Caller must be an admin (checked in the API route).
create or replace function fresi_q_create_store(
  p_name text, p_type text, p_lat double precision, p_lng double precision,
  p_radius_m double precision, p_prep_minutes int default 4, p_stress_level smallint default 0
)
returns table (id int, name text, type text, is_active boolean, is_disrupted boolean, prep_minutes int, stress_level smallint)
language sql stable as $$
  insert into stores (name, type, location, service_area, prep_minutes, stress_level)
  values (p_name, p_type,
          st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography,
          service_area_circle(p_lat, p_lng, p_radius_m),
          p_prep_minutes, p_stress_level)
  returning id, name, type, is_active, is_disrupted, prep_minutes, stress_level;
$$;

-- Admin: update a store. Returns the updated row or nothing if missing.
create or replace function fresi_q_update_store(
  p_id int, p_name text, p_type text, p_lat double precision, p_lng double precision,
  p_radius_m double precision, p_prep_minutes int, p_stress_level smallint, p_is_active boolean, p_is_disrupted boolean
)
returns table (id int, name text, type text, is_active boolean, is_disrupted boolean, prep_minutes int, stress_level smallint)
language sql stable as $$
  update stores
  set name = p_name, type = p_type,
      location = st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography,
      service_area = service_area_circle(p_lat, p_lng, p_radius_m),
      prep_minutes = p_prep_minutes, stress_level = p_stress_level,
      is_active = p_is_active, is_disrupted = p_is_disrupted
  where id = p_id
  returning id, name, type, is_active, is_disrupted, prep_minutes, stress_level;
$$;

-- Admin: soft-delete a store by deactivating it (keeps order history intact).
create or replace function fresi_q_deactivate_store(p_id int)
returns table (id int, is_active boolean)
language sql stable as $$
  update stores set is_active = false where id = p_id returning id, is_active;
$$;

-- RLS: public read on stores already exists ("public read stores" using true).
-- Admin mutations are performed through the service-role API routes (bypass RLS).
-- Grant execute on the write functions to authenticated roles only.
grant execute on function fresi_q_create_store(text,text,double precision,double precision,double precision,int,smallint) to authenticated;
grant execute on function fresi_q_update_store(int,text,text,double precision,double precision,double precision,int,smallint,boolean,boolean) to authenticated;
grant execute on function fresi_q_deactivate_store(int) to authenticated;
grant execute on function service_area_circle(double precision, double precision, double precision) to authenticated;
grant execute on function resolve_stores(double precision, double precision) to anon, authenticated;
