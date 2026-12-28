"use client";

import { useEffect, useState } from "react";
import { AdminRole } from "@prisma/client";

interface UserRow {
  id: number;
  nama: string;
  email: string;
  role: AdminRole;
  aktif: boolean;
}

export function AdminUsersClient() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AdminRole>(AdminRole.PENGURUS);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/users", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { users: UserRow[] };
      setUsers(json.users);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nama, email, password, role }),
    });
    const json = (await res.json()) as { error?: string };
    setMsg(res.ok ? "Akun admin dibuat." : json.error || "Gagal.");
    if (res.ok) {
      setNama("");
      setEmail("");
      setPassword("");
      await load();
    }
  };

  const toggleActive = async (u: UserRow) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, aktif: !u.aktif }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) setMsg(json.error || "Gagal.");
    await load();
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-[12px] bg-white border border-[#E1E4DC] px-4 py-2.5 text-sm font-semibold">
          {msg}
        </div>
      )}

      <form
        onSubmit={createUser}
        className="bg-white border border-[#E1E4DC] rounded-[12px] p-5 space-y-4 max-w-xl"
      >
        <h2 className="font-bold text-sm">Tambah Akun Pengurus / Super Admin</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Nama Lengkap"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            className="h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm"
          />
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Password (min. 8 karakter)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AdminRole)}
            className="h-10 px-3 rounded-[12px] border border-[#E1E4DC] text-sm bg-white"
          >
            <option value="PENGURUS">Pengurus / Kasir</option>
            <option value="SUPER_ADMIN">Super Admin</option>
          </select>
        </div>
        <button
          type="submit"
          className="rounded-[12px] bg-[#145A45] text-white px-5 h-10 text-sm font-semibold"
        >
          Buat Akun
        </button>
      </form>

      <div className="bg-white border border-[#E1E4DC] rounded-[12px] overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F6F3] border-b border-[#E1E4DC] text-xs uppercase text-[#5A6B62]">
            <tr>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E4DC]">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3 font-semibold">{u.nama}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3 text-xs">{u.role}</td>
                <td className="px-4 py-3 text-xs">{u.aktif ? "Aktif" : "Nonaktif"}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleActive(u)}
                    className="rounded-[12px] border border-[#E1E4DC] px-3 h-8 text-xs font-semibold"
                  >
                    {u.aktif ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
