"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AdminLogin() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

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
        throw new Error("هذا الحساب لا يمتلك صلاحية الإدارة.");
      }

      router.replace("/admin/dashboard");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "حدث خطأ أثناء تسجيل الدخول."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#090909] flex items-center justify-center p-5"
    >
      <div className="w-full max-w-md bg-[#171717] border border-[#38301c] rounded-2xl p-8 shadow-2xl">

        <div className="text-center mb-8">
          <div className="text-5xl text-[#D4AF37] mb-4">✦</div>

          <h1 className="text-2xl font-bold text-[#D4AF37]">
            لوحة الإدارة
          </h1>

          <p className="text-gray-400 text-sm mt-3 leading-7">
            حشد السجناء والمعتقلين والمحتجزين السياسيين
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">

          <div>
            <label className="block text-gray-300 mb-2 text-sm">
              البريد الإلكتروني
            </label>

            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="أدخل البريد الإلكتروني"
              className="w-full bg-[#242424] border border-[#444] rounded-lg p-3 text-white outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-2 text-sm">
              كلمة المرور
            </label>

            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="أدخل كلمة المرور"
              className="w-full bg-[#242424] border border-[#444] rounded-lg p-3 text-white outline-none focus:border-[#D4AF37]"
            />
          </div>

          {message && (
            <p className="text-red-400 text-sm text-center">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#D4AF37] hover:bg-[#e6c65c] disabled:opacity-50 text-black font-bold rounded-lg py-3 transition"
          >
            {loading ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
          </button>

        </form>

        <p className="text-center text-gray-600 text-xs mt-8">
          نظام الإدارة الرسمي
        </p>

      </div>
    </main>
  );
}