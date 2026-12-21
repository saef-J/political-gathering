"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Membership = {
  id: string;
  full_name: string;
  email: string;
  status: string;
  created_at: string;
};

export default function MembershipsPage() {
  const [requests, setRequests] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadRequests() {
    setLoading(true);
    setError("");

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      setError("انتهت جلسة الدخول. سجّل الدخول مجدداً.");
      setLoading(false);
      return;
    }

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id, role")
      .eq("user_id", userData.user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (adminError || !admin) {
      setError("حسابك لا يملك صلاحية إدارة طلبات العضوية.");
      setLoading(false);
      return;
    }

    const { data, error: requestsError } = await supabase
      .from("membership_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (requestsError) {
      console.error(requestsError);
      setError("تعذّر تحميل الطلبات. تحقق من صلاحية القراءة RLS.");
      setLoading(false);
      return;
    }

    setRequests((data || []) as Membership[]);
    setLoading(false);
  }

  async function updateStatus(id: string, status: "approved" | "rejected") {
    setBusyId(id);
    setError("");

    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
      setError("يرجى تسجيل الدخول مجدداً.");
      setBusyId(null);
      return;
    }

    const { data: admin } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", userData.user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!admin) {
      setError("ليس لديك صلاحية تنفيذ هذا الإجراء.");
      setBusyId(null);
      return;
    }

    const { error: updateError } = await supabase
      .from("membership_requests")
      .update({ status })
      .eq("id", id);

    if (updateError) {
      console.error(updateError);
      setError("فشل تحديث حالة الطلب. تحقق من صلاحية UPDATE في RLS.");
    } else {
      await loadRequests();
    }

    setBusyId(null);
  }

  useEffect(() => {
    loadRequests();
  }, []);

  return (
    <main dir="rtl" className="min-h-screen bg-[#090909] p-5 text-white md:p-10">
      <div className="mx-auto max-w-6xl">
        <a href="/admin/dashboard" className="text-sm text-[#d6b45b]">
          ← العودة إلى لوحة الإدارة
        </a>

        <header className="my-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#d6b45b]">
              طلبات العضوية
            </h1>
            <p className="mt-2 text-gray-400">
              متابعة طلبات الانضمام وقبولها أو رفضها
            </p>
          </div>

          <button
            onClick={loadRequests}
            className="rounded-lg border border-[#b99a4b] px-5 py-3 text-[#e8c879]"
          >
            تحديث الطلبات ↻
          </button>
        </header>

        <div className="mb-6 rounded-xl border border-[#b99a4b]/30 bg-[#151515] p-5">
          <p className="text-gray-400">إجمالي الطلبات</p>
          <p className="mt-2 text-3xl font-bold text-[#e8c879]">
            {requests.length}
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-500/40 bg-red-950/30 p-4 text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <p className="py-12 text-center text-[#d6b45b]">
            جارٍ تحميل الطلبات...
          </p>
        ) : requests.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#151515] p-10 text-center text-gray-400">
            لا توجد طلبات عضوية حالياً.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#b99a4b]/30">
            <table className="w-full min-w-[650px] text-right">
              <thead className="bg-[#201b10] text-[#e8c879]">
                <tr>
                  <th className="p-4">الاسم الكامل</th>
                  <th className="p-4">البريد الإلكتروني</th>
                  <th className="p-4">تاريخ الطلب</th>
                  <th className="p-4">الحالة</th>
                  <th className="p-4">الإجراء</th>
                </tr>
              </thead>

              <tbody>
                {requests.map((request) => (
                  <tr key={request.id} className="border-t border-white/10">
                    <td className="p-4">{request.full_name}</td>
                    <td className="p-4" dir="ltr">{request.email}</td>
                    <td className="p-4">
                      {request.created_at
                        ? new Date(request.created_at).toLocaleDateString("ar-IQ")
                        : "—"}
                    </td>
                    <td className="p-4">
                      {request.status === "approved"
                        ? "مقبول"
                        : request.status === "rejected"
                          ? "مرفوض"
                          : "قيد المراجعة"}
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        <button
                          disabled={busyId === request.id || request.status === "approved"}
                          onClick={() => updateStatus(request.id, "approved")}
                          className="rounded bg-green-800 px-3 py-2 text-sm disabled:opacity-40"
                        >
                          قبول
                        </button>

                        <button
                          disabled={busyId === request.id || request.status === "rejected"}
                          onClick={() => updateStatus(request.id, "rejected")}
                          className="rounded bg-red-900 px-3 py-2 text-sm disabled:opacity-40"
                        >
                          رفض
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}