"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function TestDatabase() {
  const [status, setStatus] = useState("لم يتم الاختبار بعد");
  const [loading, setLoading] = useState(false);

  async function testConnection() {
    setLoading(true);
    setStatus("جاري الاتصال...");

    const { error } = await supabase.auth.getSession();

    if (error) {
      setStatus("فشل الاتصال: " + error.message);
    } else {
      setStatus("تم الاتصال بـ Supabase بنجاح!");
    }

    setLoading(false);
  }

  return (
    <main className="min-h-screen bg-black text-white flex flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-bold text-yellow-500">
        S​​upabase Connection Test
      </h1>

      <p>{status}</p>

      <button
        onClick={testConnection}
        disabled={loading}
        className="bg-yellow-500 text-black px-8 py-3 rounded-lg font-bold"
      >
        {loading ? "جاري الاختبار..." : "اختبار الاتصال"}
      </button>
    </main>
  );
}