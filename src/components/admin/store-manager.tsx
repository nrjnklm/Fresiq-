"use client";
import { useCallback, useRef, useState } from "react";
import { Sheet } from "@/components/sheet";

type StoreType = "express" | "longtail" | "night" | "pharmacy";

interface StoreRow {
  id: number;
  name: string;
  type: string;
  prep_minutes: number;
  stress_level: number;
  is_disrupted: boolean;
  is_active: boolean;
  created_at: string;
}

type Mode = "create" | "edit";

interface FormData {
  name: string;
  type: StoreType;
  lat: string;
  lng: string;
  radius_m: string;
  prep_minutes: string;
  stress_level: string;
  is_active: string;
  is_disrupted: string;
}

export function StoreManager({ stores }: { stores: StoreRow[] }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("create");
  const [editing, setEditing] = useState<StoreRow | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const initial = useRef<FormData>({
    name: "", type: "express", lat: "", lng: "", radius_m: "3500",
    prep_minutes: "4", stress_level: "0", is_active: "true", is_disrupted: "false",
  });

  const resetForm = useCallback(() => {
    initial.current = { name: "", type: "express", lat: "", lng: "", radius_m: "3500",
      prep_minutes: "4", stress_level: "0", is_active: "true", is_disrupted: "false" };
    setError(null); setMessage(null);
  }, []);

  const openCreate = useCallback(() => { setMode("create"); setEditing(null); resetForm(); setOpen(true); }, [resetForm]);

  const openEdit = useCallback((row: StoreRow) => {
    setMode("edit"); setEditing(row);
    initial.current = {
      name: row.name, type: row.type as StoreType, lat: "", lng: "", radius_m: "",
      prep_minutes: String(row.prep_minutes), stress_level: String(row.stress_level),
      is_active: String(row.is_active), is_disrupted: String(row.is_disrupted),
    };
    setError(null); setMessage(null); setOpen(true);
  }, []);

  const close = useCallback(() => { setOpen(false); setEditing(null); resetForm(); }, [resetForm]);

  const handleSubmit = useCallback(async (fd: FormData) => {
    setLoading(true); setError(null); setMessage(null);
    try {
      const body: Record<string, unknown> = {
        name: fd.name.trim(),
        type: fd.type,
        lat: Number(fd.lat),
        lng: Number(fd.lng),
        radius_m: Number(fd.radius_m),
        prep_minutes: Number(fd.prep_minutes),
        stress_level: Number(fd.stress_level),
        is_active: fd.is_active === "true",
        is_disrupted: fd.is_disrupted === "true",
      };
      const res = mode === "create"
        ? await fetch("/api/stores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        : await fetch(`/api/stores/${editing!.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Request failed");
      setMessage(mode === "create" ? "Store created." : "Store updated.");
      setTimeout(close, 800);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unexpected error");
    } finally {
      setLoading(false);
    }
  }, [editing, mode, close]);

  const toggleActive = useCallback(async (row: StoreRow) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/stores/${row.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !row.is_active }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
      setMessage(`${row.name} ${row.is_active ? "deactivated" : "activated"}.`);
      setTimeout(() => setMessage(null), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally { setLoading(false); }
  }, []);

  const typeLabel = (t: string) => ({ express: "Express", longtail: "Longtail", night: "Night", pharmacy: "Pharmacy" }[t] ?? t);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink">Stores</h2>
          <p className="text-sm text-text-muted">Add, edit, activate/deactivate stores and their delivery coverage areas.</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          {loading ? "Saving…" : "Add store"}
        </button>
      </div>

      {message && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-900">{message}</p>}
      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-900">{error}</p>}

      <div className="rounded-md border border-border bg-surface overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border bg-surface-soft">
              <th className="px-4 py-3 text-xs font-semibold text-text-muted uppercase">Name</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-muted uppercase">Type</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-muted uppercase">Prep</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-muted uppercase">Stress</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-muted uppercase text-center">Status</th>
              <th className="px-4 py-3 text-xs font-semibold text-text-muted uppercase text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {stores.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-text-muted">No stores yet. Add one to begin.</td>
              </tr>
            ) : (
              stores.map((row) => (
                <tr key={row.id} className="hover:bg-surface-soft transition-colors">
                  <td className="px-4 py-3 text-sm font-medium text-ink">{row.name}</td>
                  <td className="px-4 py-3 text-sm text-text-muted">{typeLabel(row.type)}</td>
                  <td className="px-4 py-3 text-sm text-text-muted">{row.prep_minutes} min</td>
                  <td className="px-4 py-3 text-sm text-text-muted">{row.stress_level}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-semibold ${
                      row.is_active && !row.is_disrupted
                        ? "bg-green-100 text-green-900"
                        : row.is_disrupted ? "bg-red-100 text-red-900" : "bg-amber-100 text-amber-900"
                    }`}>
                      {row.is_disrupted ? "Disrupted" : row.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-sm space-x-2">
                    <button onClick={() => openEdit(row)} className="text-[10px] font-semibold text-ink hover:underline">Edit</button>
                    <button onClick={() => toggleActive(row)} className={`text-[10px] font-semibold ${row.is_active ? "text-red-900" : "text-green-900"} hover:underline`}>
                      {row.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Sheet open={open} onClose={close} title={mode === "create" ? "Add store" : "Edit store"}>
        <StoreForm initial={initial.current} mode={mode} onSubmit={handleSubmit} loading={loading} onCancel={close} />
      </Sheet>
    </div>
  );
}

function StoreForm({ initial, mode, onSubmit, loading, onCancel }: { initial: FormData; mode: Mode; onSubmit: (fd: FormData) => void; loading: boolean; onCancel: () => void }) {
  const [fd, setFd] = useState<FormData>(initial);

  const setField = (k: keyof FormData, v: string) => setFd((p) => ({ ...p, [k]: v }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(fd); }} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-text-muted">Store name</label>
          <input name="name" defaultValue={fd.name} onChange={(e) => setField("name", e.target.value)} className="input-field" required />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-text-muted">Type</label>
          <select name="type" defaultValue={fd.type} onChange={(e) => setField("type", e.target.value as StoreType)} className="input-field">
            <option value="express">Express</option>
            <option value="longtail">Longtail</option>
            <option value="night">Night</option>
            <option value="pharmacy">Pharmacy</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-text-muted">Latitude</label>
          <input name="lat" type="number" step="any" defaultValue={fd.lat} onChange={(e) => setField("lat", e.target.value)} className="input-field" required />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-text-muted">Longitude</label>
          <input name="lng" type="number" step="any" defaultValue={fd.lng} onChange={(e) => setField("lng", e.target.value)} className="input-field" required />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-text-muted">Coverage radius (m)</label>
          <input name="radius_m" type="number" defaultValue={fd.radius_m} onChange={(e) => setField("radius_m", e.target.value)} className="input-field" required />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-text-muted">Prep time (min)</label>
          <input name="prep_minutes" type="number" defaultValue={fd.prep_minutes} onChange={(e) => setField("prep_minutes", e.target.value)} className="input-field" required />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-text-muted">Stress level (0-10)</label>
          <input name="stress_level" type="number" min="0" max="10" defaultValue={fd.stress_level} onChange={(e) => setField("stress_level", e.target.value)} className="input-field" required />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex items-center gap-2">
          <input id="is_active" type="checkbox" defaultChecked={fd.is_active === "true"} onChange={(e) => setField("is_active", String(e.target.checked))} />
          <label htmlFor="is_active" className="text-xs font-medium text-ink">Active</label>
        </div>
        <div className="flex items-center gap-2">
          <input id="is_disrupted" type="checkbox" defaultChecked={fd.is_disrupted === "true"} onChange={(e) => setField("is_disrupted", String(e.target.checked))} />
          <label htmlFor="is_disrupted" className="text-xs font-medium text-ink">Disrupted</label>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
        <button type="submit" disabled={loading} className="btn-primary">{loading ? "Saving…" : mode === "create" ? "Create store" : "Save changes"}</button>
      </div>
    </form>
  );
}
