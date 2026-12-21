"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Page() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      const { data: admin, error: adminError } = await supabase
        .from("admin_users")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (adminError || !admin) {
        await supabase.auth.signOut();
        setMessage("هذا الحساب لا يمتلك صلاحية الإدارة.");
        return;
      }

      router.push("/admin/dashboard");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "حدث خطأ أثناء الدخول."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" className="min-h-screen flex items-center justify-center bg-[#080808] px-5">
      <div className="w-full max-w-md rounded-2xl border border-[#b89545]/40 bg-[#111] p-8">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#c6a45c] text-3xl text-[#c6a45c]">
            ✦
          </div>
          <h1 className="text-2xl font-bold text-[#d5b56b]">لوحة الإدارة</h1>
          <p className="mt-3 text-sm leading-7 text-gray-400">
            حشد السجناء والمعتقلين والمحتجزين السياسيين
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-gray-300">البريد الإلكتروني</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[#333] bg-[#080808] px-4 py-3 text-white outline-none focus:border-[#c6a45c]"
              placeholder="البريد الإلكتروني"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">كلمة المرور</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-[#333] bg-[#080808] px-4 py-3 text-white outline-none focus:border-[#c6a45c]"
              placeholder="كلمة المرور"
            />
          </div>

          {message && (
            <p className="rounded-lg bg-red-950/40 p-3 text-sm text-red-400">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#b89545] py-3 font-bold text-black hover:bg-[#d5b56b] disabled:opacity-50"
          >
            {loading ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-gray-600">
          نظام الإدارة الرسمي © 2026
        </p>
      </div>
    </main>
  );
}