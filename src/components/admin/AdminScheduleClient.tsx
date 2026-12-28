"use client";

import { useEffect, useState } from "react";
import { OverrideType } from "@prisma/client";

interface StoreHourRow {
  hari: number;
  nama_hari: string;
  buka: string;
  tutup: string;
  libur: boolean;
}

interface OverrideRow {
  id: number;
  tanggal: string;
  tipe: OverrideType;
  buka: string | null;
  tutup: string | null;
  keterangan: string;
}

interface PickupSlotRow {
  id: number;
  nama: string;
  jam_mulai: string;
  jam_selesai: string;
  aktif: boolean;
}

export function AdminScheduleClient() {
  const [specialOpen, setSpecialOpen] = useState(false);
  const [hours, setHours] = useState<StoreHourRow[]>([]);
  const [overrides, setOverrides] = useState<OverrideRow[]>([]);
  const [slots, setSlots] = useState<PickupSlotRow[]>([]);

  const [newOv, setNewOv] = useState({
    tanggal: "",
    tipe: OverrideType.TUTUP as OverrideType,
    keterangan: "",
  });

  const load = async () => {
    const res = await fetch("/api/admin/schedule", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as {
        status: { specialOpenToday: boolean };
        storeHours: StoreHourRow[];
        overrides: OverrideRow[];
        pickupSlots: PickupSlotRow[];
      };
      setSpecialOpen(json.status.specialOpenToday);
      setHours(json.storeHours);
      setOverrides(json.overrides);
      setSlots(json.pickupSlots);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const patchSchedule = async (payload: Record<string, unknown>) => {
    await fetch("/api/admin/schedule", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      {/* Buka Khusus Toggle (SCH-06) */}
      <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-sm">Buka Khusus Hari Ini</h2>
          <p className="text-xs text-[#5A6B62]">
            Aktifkan untuk membuka pemesanan hari ini di luar jam operasional atau hari libur.
          </p>
        </div>
        <button
          type="button"
          onClick={() => patchSchedule({ action: "toggle_special_open", value: !specialOpen })}
          className={`rounded-[12px] px-4 h-9 text-xs font-bold ${
            specialOpen ? "bg-[#24A879] text-white" : "border border-[#E1E4DC] text-[#29352F]"
          }`}
        >
          {specialOpen ? "Buka Khusus: AKTIF" : "Aktifkan Buka Khusus"}
        </button>
      </div>

      {/* Store Hours Mon-Sun (SCH-01) */}
      <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 space-y-3">
        <h2 className="font-bold text-sm">Jam Operasional Mingguan</h2>
        <div className="divide-y divide-[#E1E4DC]">
          {hours.map((h) => (
            <div key={h.hari} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="font-semibold w-24">{h.nama_hari}</span>
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={h.buka}
                  onChange={(e) =>
                    patchSchedule({
                      action: "update_store_hour",
                      hari: h.hari,
                      buka: e.target.value,
                      tutup: h.tutup,
                      libur: h.libur,
                    })
                  }
                  className="h-9 px-2 rounded-[12px] border border-[#E1E4DC] text-xs"
                />
                <span>–</span>
                <input
                  type="time"
                  value={h.tutup}
                  onChange={(e) =>
                    patchSchedule({
                      action: "update_store_hour",
                      hari: h.hari,
                      buka: h.buka,
                      tutup: e.target.value,
                      libur: h.libur,
                    })
                  }
                  className="h-9 px-2 rounded-[12px] border border-[#E1E4DC] text-xs"
                />
                <label className="flex items-center gap-1.5 text-xs ml-2">
                  <input
                    type="checkbox"
                    checked={h.libur}
                    onChange={(e) =>
                      patchSchedule({
                        action: "update_store_hour",
                        hari: h.hari,
                        buka: h.buka,
                        tutup: h.tutup,
                        libur: e.target.checked,
                      })
                    }
                  />
                  <span>Libur</span>
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Overrides / Holidays (SCH-05) */}
      <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 space-y-4">
        <h2 className="font-bold text-sm">Hari Libur & Pengecualian Tanggal</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newOv.tanggal) return;
            patchSchedule({ action: "add_override", ...newOv });
            setNewOv({ tanggal: "", tipe: OverrideType.TUTUP, keterangan: "" });
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            type="date"
            required
            value={newOv.tanggal}
            onChange={(e) => setNewOv({ ...newOv, tanggal: e.target.value })}
            className="h-9 px-3 rounded-[12px] border border-[#E1E4DC] text-xs"
          />
          <select
            value={newOv.tipe}
            onChange={(e) => setNewOv({ ...newOv, tipe: e.target.value as OverrideType })}
            className="h-9 px-3 rounded-[12px] border border-[#E1E4DC] text-xs bg-white"
          >
            <option value="TUTUP">Libur / Tutup</option>
            <option value="BUKA">Buka Khusus</option>
          </select>
          <input
            type="text"
            placeholder="Keterangan (misal: Libur Semester)"
            value={newOv.keterangan}
            onChange={(e) => setNewOv({ ...newOv, keterangan: e.target.value })}
            className="h-9 px-3 rounded-[12px] border border-[#E1E4DC] text-xs flex-1 min-w-[180px]"
          />
          <button
            type="submit"
            className="rounded-[12px] bg-[#145A45] text-white px-4 h-9 text-xs font-semibold"
          >
            Simpan Tanggal
          </button>
        </form>

        {overrides.length > 0 && (
          <ul className="divide-y divide-[#E1E4DC] text-xs">
            {overrides.map((ov) => (
              <li key={ov.id} className="py-2 flex justify-between items-center">
                <span>
                  <strong>{ov.tanggal.slice(0, 10)}</strong> • {ov.tipe} ({ov.keterangan || "-"})
                </span>
                <button
                  type="button"
                  onClick={() => patchSchedule({ action: "delete_override", id: ov.id })}
                  className="text-[#B3261E] font-semibold"
                >
                  Hapus
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Pickup Slots */}
      <div className="bg-white border border-[#E1E4DC] rounded-[12px] p-4 space-y-3">
        <h2 className="font-bold text-sm">Slot Waktu Pengambilan (Istirahat)</h2>
        <div className="divide-y divide-[#E1E4DC] text-sm">
          {slots.map((s) => (
            <div key={s.id} className="py-2.5 flex justify-between items-center">
              <span>{s.nama}</span>
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={s.aktif}
                  onChange={(e) =>
                    patchSchedule({ action: "toggle_pickup_slot", id: s.id, aktif: e.target.checked })
                  }
                />
                <span>{s.aktif ? "Aktif" : "Nonaktif"}</span>
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
