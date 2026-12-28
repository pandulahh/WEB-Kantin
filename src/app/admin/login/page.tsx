"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Login gagal.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
      setLoading(false);
    }
  };

  return (
    <div className="admin-shell min-h-screen bg-[#F5F6F3] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-[400px] rounded-[12px] bg-white border border-[#E1E4DC] p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <img src="/images/smart-k-logo.svg" alt="SMART-K" className="w-10 h-10 rounded-[12px]" />
          <div>
            <h1 className="text-xl font-bold text-[#29352F]">Login Admin SMART-K</h1>
            <p className="text-xs text-[#5A6B62]">Khusus Super Admin & Pengurus Kantin</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="adm-email" className="block text-sm font-semibold text-[#29352F] mb-1">
              Email
            </label>
            <input
              id="adm-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@bradis.sch.id"
              className="w-full h-11 px-3.5 rounded-[12px] border border-[#E1E4DC] text-sm"
            />
          </div>
          <div>
            <label htmlFor="adm-pass" className="block text-sm font-semibold text-[#29352F] mb-1">
              Password
            </label>
            <input
              id="adm-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-11 px-3.5 rounded-[12px] border border-[#E1E4DC] text-sm"
            />
          </div>

          {error && (
            <div className="rounded-[12px] bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#B3261E]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#145A45] text-white h-11 font-semibold text-sm hover:opacity-95 disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            <span>{loading ? "Memverifikasi..." : "Masuk Dashboard"}</span>
          </button>
        </form>

        <div className="border-t border-[#E1E4DC] pt-4 text-xs text-[#5A6B62] flex justify-between">
          <Link href="/" className="hover:underline">
            ← Kembali ke Website Kantin
          </Link>
        </div>
      </div>
    </div>
  );
}
