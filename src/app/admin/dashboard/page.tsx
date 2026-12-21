"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const sections = [
  {
    title: "إدارة الأخبار",
    description: "إضافة الأخبار وتعديلها وحذفها ونشرها.",
    icon: "📰",
    href: "/admin/news",
  },
  {
    title: "البيانات الرسمية",
    description: "إدارة البيانات والتصريحات الرسمية.",
    icon: "📜",
    href: "/admin/statements",
  },
  {
    title: "المؤتمرات والفعاليات",
    description: "تنظيم المؤتمرات والفعاليات ونشر تفاصيلها.",
    icon: "🏛️",
    href: "/admin/events",
  },
  {
    title: "الأرشيف",
    description: "إدارة الوثائق والصور والملفات.",
    icon: "🗂️",
    href: "/admin/archive",
  },
  {
    title: "طلبات العضوية",
    description: "متابعة طلبات الانضمام.",
    icon: "👥",
    href: "/admin/memberships",
  },
];

export default function AdminDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");

  useEffect(() => {
    let active = true;

    async function checkAdmin() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/admin");
        return;
      }

      const { data: admin, error: adminError } = await supabase
        .from("admin_users")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (adminError || !admin) {
        await supabase.auth.signOut();
        router.replace("/admin");
        return;
      }

      if (active) {
        setEmail(data.user.email ?? "");
        setLoading(false);
      }
    }

    checkAdmin();

    return () => {
      active = false;
    };
  }, [router]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/admin");
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#090909] flex items-center justify-center text-[#d6b45b]">
        جارٍ التحقق من صلاحيات الدخول...
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#090909] text-white"
    >
      <header className="border-b border-[#b99a4b]/30 bg-[#111] px-6 py-5">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#d6b45b]">
              لوحة الإدارة
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              حشد السجناء والمعتقلين والمحتجزين السياسيين
            </p>
          </div>

          <button
            onClick={logout}
            className="rounded-lg border border-[#b99a4b] px-5 py-2 text-[#d6b45b] hover:bg-[#d6b45b] hover:text-black transition"
          >
            تسجيل الخروج
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8 rounded-2xl border border-[#b99a4b]/30 bg-[#141414] p-6">
          <p className="text-gray-400 text-sm">مرحباً بك</p>
          <h2 className="mt-2 text-xl font-bold text-[#d6b45b]">
            مدير النظام
          </h2>
          <p className="mt-2 text-sm text-gray-400" dir="ltr">
            {email}
          </p>
        </div>

        <h2 className="mb-6 text-xl font-bold">
          أقسام الإدارة
        </h2>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => (
            <button
              key={section.href}
              onClick={() => router.push(section.href)}
              className="rounded-2xl border border-[#b99a4b]/25 bg-[#141414] p-6 text-right transition hover:border-[#d6b45b] hover:bg-[#1b1b1b]"
            >
              <span className="text-4xl">{section.icon}</span>
              <h3 className="mt-5 text-lg font-bold text-[#d6b45b]">
                {section.title}
              </h3>
              <p className="mt-3 text-sm leading-7 text-gray-400">
                {section.description}
              </p>
              <span className="mt-5 inline-block text-sm text-[#d6b45b]">
                فتح القسم ←
              </span>
            </button>
          ))}
        </div>
      </section>

      <footer className="border-t border-[#b99a4b]/20 py-6 text-center text-xs text-gray-500">
        جميع الحقوق محفوظة © 2026
      </footer>
    </main>
  );
}