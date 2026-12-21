"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type EventItem = {
  id: string;
  title: string;
  description: string;
  location: string;
  starts_at: string;
  cover_image_url: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

const emptyForm = {
  title: "",
  description: "",
  location: "",
  starts_at: "",
  cover_image_url: "",
  status: "draft",
};

export default function EventsAdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkAdmin();
  }, []);

  async function checkAdmin() {
    setLoading(true);

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      setMessage("يرجى تسجيل الدخول أولاً.");
      setLoading(false);
      return;
    }

    const { data: admin, error } = await supabase
      .from("admin_users")
      .select("user_id, role")
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (error || !admin || admin.role !== "admin") {
      setMessage("ليس لديك صلاحية إدارة الفعاليات.");
      setLoading(false);
      return;
    }

    setAuthorized(true);
    await loadEvents();
  }

  async function loadEvents() {
    setLoading(true);

    const { data, error } = await supabase
      .from("events")
      .select("*")
      .order("starts_at", { ascending: false });

    if (error) {
      setMessage("تعذر تحميل الفعاليات: " + error.message);
    } else {
      setEvents((data || []) as EventItem[]);
      setMessage("");
    }

    setLoading(false);
  }

  function updateField(
    field: keyof typeof emptyForm,
    value: string
  ) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setImageFile(null);

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  }

  function editEvent(event: EventItem) {
    setEditingId(event.id);

    setForm({
      title: event.title || "",
      description: event.description || "",
      location: event.location || "",
      starts_at: event.starts_at
        ? new Date(event.starts_at).toISOString().slice(0, 16)
        : "",
      cover_image_url: event.cover_image_url || "",
      status: event.status || "draft",
    });

    setImageFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function uploadImage(): Promise<string | null> {
    if (!imageFile) return form.cover_image_url || null;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(imageFile.type)) {
      throw new Error("نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WebP.");
    }

    if (imageFile.size > 5 * 1024 * 1024) {
      throw new Error("حجم الصورة يجب ألا يتجاوز 5 ميغابايت.");
    }

    const extension = imageFile.name.split(".").pop() || "jpg";
    const fileName = `events/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.${extension}`;

    const { error } = await supabase.storage
      .from("news-images")
      .upload(fileName, imageFile, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from("news-images")
      .getPublicUrl(fileName);

    return data.publicUrl;
  }

  async function saveEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!form.title.trim()) {
      setMessage("اكتب عنوان الفعالية.");
      return;
    }

    if (!form.starts_at) {
      setMessage("حدد موعد الفعالية.");
      return;
    }

    setSaving(true);

    try {
      const imageUrl = await uploadImage();

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        starts_at: new Date(form.starts_at).toISOString(),
        cover_image_url: imageUrl,
        status: form.status,
        updated_at: new Date().toISOString(),
      };

      let error;

      if (editingId) {
        const result = await supabase
          .from("events")
          .update(payload)
          .eq("id", editingId);

        error = result.error;
      } else {
        const result = await supabase
          .from("events")
          .insert(payload);

        error = result.error;
      }

      if (error) throw error;

      setMessage(
        editingId
          ? "تم تحديث الفعالية بنجاح."
          : "تمت إضافة الفعالية بنجاح."
      );

      resetForm();
      await loadEvents();
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "حدث خطأ غير معروف.";

      setMessage("تعذر حفظ الفعالية: " + errorMessage);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(event: EventItem) {
    const newStatus =
      event.status === "published" ? "draft" : "published";

    const { error } = await supabase
      .from("events")
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", event.id);

    if (error) {
      setMessage("تعذر تغيير حالة الفعالية: " + error.message);
      return;
    }

    setMessage(
      newStatus === "published"
        ? "تم نشر الفعالية."
        : "تم إخفاء الفعالية."
    );

    await loadEvents();
  }

  async function deleteEvent(event: EventItem) {
    const confirmed = window.confirm(
      `هل أنت متأكد من حذف الفعالية "${event.title}"؟`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("events")
      .delete()
      .eq("id", event.id);

    if (error) {
      setMessage("تعذر حذف الفعالية: " + error.message);
      return;
    }

    if (editingId === event.id) resetForm();

    setMessage("تم حذف الفعالية.");
    await loadEvents();
  }

  if (loading) {
    return (
      <main dir="rtl" className="min-h-screen bg-[#101010] text-white flex items-center justify-center">
        <p className="text-[#e5c65b] text-xl">جاري تحميل الفعاليات...</p>
      </main>
    );
  }

  if (!authorized) {
    return (
      <main dir="rtl" className="min-h-screen bg-[#101010] text-white p-8">
        <div className="max-w-3xl mx-auto border border-[#b99b45] rounded-2xl p-6">
          <h1 className="text-2xl text-[#e5c65b] font-bold mb-4">
            إدارة المؤتمرات والفعاليات
          </h1>
          <p>{message || "لا يمكن الوصول إلى هذه الصفحة."}</p>
        </div>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#101010] text-white px-4 py-10"
    >
      <div className="max-w-5xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-[#e5c65b]">
            إدارة المؤتمرات والفعاليات
          </h1>
          <p className="text-gray-300 mt-3">
            إضافة وتنظيم المؤتمرات والفعاليات وتعديلها ونشرها.
          </p>
        </header>

        {message && (
          <div className="mb-6 rounded-xl border border-[#b99b45] bg-[#29251b] p-4 text-[#f2d778]">
            {message}
          </div>
        )}

        <form
          onSubmit={saveEvent}
          className="rounded-2xl border border-[#b99b45] bg-[#252525] p-6 md:p-8 mb-10 space-y-5"
        >
          <h2 className="text-2xl font-bold text-[#e5c65b]">
            {editingId ? "تعديل الفعالية" : "إضافة فعالية جديدة"}
          </h2>

          <div>
            <label className="block text-[#e5c65b] mb-2">
              عنوان الفعالية
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
              placeholder="اكتب عنوان المؤتمر أو الفعالية"
              className="w-full rounded-xl border border-[#b99b45] bg-[#101010] p-4 text-white outline-none focus:ring-2 focus:ring-[#e5c65b]"
            />
          </div>

          <div>
            <label className="block text-[#e5c65b] mb-2">
              وصف الفعالية
            </label>
            <textarea
              rows={5}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="اكتب تفاصيل الفعالية..."
              className="w-full rounded-xl border border-[#b99b45] bg-[#101010] p-4 text-white outline-none focus:ring-2 focus:ring-[#e5c65b]"
            />
          </div>

          <div>
            <label className="block text-[#e5c65b] mb-2">
              مكان الفعالية
            </label>
            <input
              value={form.location}
              onChange={(e) => updateField("location", e.target.value)}
              placeholder="مثلاً: المسرح الوطني - بغداد"
              className="w-full rounded-xl border border-[#b99b45] bg-[#101010] p-4 text-white outline-none focus:ring-2 focus:ring-[#e5c65b]"
            />
          </div>

          <div>
            <label className="block text-[#e5c65b] mb-2">
              تاريخ ووقت الفعالية
            </label>
            <input
              required
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => updateField("starts_at", e.target.value)}
              className="w-full rounded-xl border border-[#b99b45] bg-[#101010] p-4 text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[#e5c65b] mb-2">
              صورة الفعالية
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-[#b99b45] bg-[#101010] p-4 text-white"
            />
            <p className="text-xs text-gray-400 mt-2">
              JPG أو PNG أو WebP، بحد أقصى 5 ميغابايت.
            </p>

            {form.cover_image_url && !imageFile && (
              <img
                src={form.cover_image_url}
                alt="صورة الفعالية الحالية"
                className="mt-4 h-40 w-full max-w-sm rounded-xl object-cover border border-[#b99b45]"
              />
            )}

            {imageFile && (
              <p className="text-sm text-green-400 mt-2">
                الصورة المختارة: {imageFile.name}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[#e5c65b] mb-2">
              حالة الفعالية
            </label>
            <select
              value={form.status}
              onChange={(e) => updateField("status", e.target.value)}
              className="w-full rounded-xl border border-[#b99b45] bg-[#101010] p-4 text-white"
            >
              <option value="draft">مسودة - مخفية</option>
              <option value="published">منشورة</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#e5c65b] px-8 py-4 font-bold text-black hover:bg-yellow-300 disabled:opacity-50"
            >
              {saving
                ? "جاري الحفظ..."
                : editingId
                ? "حفظ التعديلات"
                : "إضافة الفعالية"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-gray-500 px-8 py-4 hover:bg-gray-700"
              >
                إلغاء التعديل
              </button>
            )}
          </div>
        </form>

        <section>
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="text-2xl font-bold text-[#e5c65b]">
              الفعاليات المسجلة ({events.length})
            </h2>

            <button
              type="button"
              onClick={loadEvents}
              className="rounded-lg border border-[#b99b45] px-4 py-2 text-[#e5c65b] hover:bg-[#29251b]"
            >
              تحديث القائمة
            </button>
          </div>

          {events.length === 0 ? (
            <div className="rounded-xl border border-[#b99b45] bg-[#252525] p-8 text-center text-gray-300">
              لا توجد فعاليات حالياً.
            </div>
          ) : (
            <div className="space-y-5">
              {events.map((event) => (
                <article
                  key={event.id}
                  className="rounded-2xl border border-[#b99b45] bg-[#252525] p-5"
                >
                  <div className="flex flex-col md:flex-row gap-5">
                    {event.cover_image_url && (
                      <img
                        src={event.cover_image_url}
                        alt={event.title}
                        className="w-full md:w-48 h-40 object-cover rounded-xl"
                      />
                    )}

                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                        <h3 className="text-xl font-bold text-[#e5c65b]">
                          {event.title}
                        </h3>

                        <span
                          className={`rounded-full px-3 py-1 text-xs ${
                            event.status === "published"
                              ? "bg-green-900 text-green-300"
                              : "bg-gray-700 text-gray-300"
                          }`}
                        >
                          {event.status === "published"
                            ? "منشورة"
                            : "مسودة / مخفية"}
                        </span>
                      </div>

                      <p className="text-gray-300 whitespace-pre-wrap mb-3">
                        {event.description}
                      </p>

                      <p className="text-sm text-gray-400 mb-2">
                        المكان: {event.location || "غير محدد"}
                      </p>

                      <p className="text-sm text-gray-400">
                        الموعد:{" "}
                        {new Date(event.starts_at).toLocaleString("ar-IQ")}
                      </p>

                      <div className="flex flex-wrap gap-2 mt-5">
                        <button
                          type="button"
                          onClick={() => editEvent(event)}
                          className="rounded-lg bg-blue-700 px-4 py-2 hover:bg-blue-600"
                        >
                          تعديل
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleStatus(event)}
                          className="rounded-lg bg-[#a88627] px-4 py-2 text-black hover:bg-[#d4b64b]"
                        >
                          {event.status === "published"
                            ? "إخفاء"
                            : "نشر"}
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteEvent(event)}
                          className="rounded-lg bg-red-800 px-4 py-2 hover:bg-red-700"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}