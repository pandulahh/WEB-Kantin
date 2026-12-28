"use client";

import { useEffect, useState } from "react";
import { formatWibDateTime } from "@/lib/time";

interface AuditRow {
  id: number;
  aksi: string;
  target: string;
  detail: string;
  created_at: string;
  admin: { nama: string; email: string } | null;
}

export function AdminLogsClient() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    const load = async () => {
      const res = await fetch(`/api/admin/logs?q=${encodeURIComponent(q)}`, { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as { logs: AuditRow[] };
        setLogs(json.logs);
      }
    };
    load();
  }, [q]);

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Filter log aktivitas (target / detail)..."
        className="h-10 px-3.5 rounded-[12px] bg-white border border-[#E1E4DC] text-sm w-full max-w-md"
      />

      <div className="bg-white border border-[#E1E4DC] rounded-[12px] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F5F6F3] border-b border-[#E1E4DC] uppercase text-[#5A6B62]">
            <tr>
              <th className="px-4 py-3">Waktu (WIB)</th>
              <th className="px-4 py-3">Admin</th>
              <th className="px-4 py-3">Aksi</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E4DC]">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 whitespace-nowrap text-[#5A6B62]">
                  {formatWibDateTime(l.created_at)}
                </td>
                <td className="px-4 py-3 font-semibold">{l.admin?.nama || "Sistem"}</td>
                <td className="px-4 py-3 font-bold">{l.aksi}</td>
                <td className="px-4 py-3">{l.target}</td>
                <td className="px-4 py-3">{l.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
