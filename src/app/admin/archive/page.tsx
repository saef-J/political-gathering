"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type ArchiveItem = {
  id: string;
  title: string;
  description: string | null;
  file_url: string;
  file_type: string | null;
  thumbnail_url: string | null;
  archive_date: string | null;
  status: string;
  created_at: string;
};

const BUCKET = "archive-files";

function getErrorMessage(error: any) {
  if (!error) return "خطأ غير معروف";

  return [
    error.message,
    error.code ? `Code: ${error.code}` : "",
    error.details ? `Details: ${error.details}` : "",
    error.hint ? `Hint: ${error.hint}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export default function ArchiveAdminPage() {
  const [items, setItems] = useState<ArchiveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [archiveDate, setArchiveDate] = useState("");
  const [status, setStatus] = useState("draft");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    checkAdmin();
  }, []);

  async function checkAdmin() {
    setLoading(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        setAuthorized(false);
        return;
      }

      const { data: admin, error } = await supabase
        .from("admin_users")
        .select("role")
        .eq("user_id", authData.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (error) throw error;

      if (!admin) {
        setAuthorized(false);
        return;
      }

      setAuthorized(true);
      await loadItems();
    } catch (error) {
      console.error("ADMIN CHECK ERROR:", error);
      alert("تعذر التحقق من صلاحيات الإدارة:\n" + getErrorMessage(error));
      setAuthorized(false);
    } finally {
      setLoading(false);
    }
  }

  async function loadItems() {
    try {
      const { data, error } = await supabase
        .from("archive_items")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setItems((data || []) as ArchiveItem[]);
    } catch (error) {
      console.error("ARCHIVE LOADING ERROR:", error);
      alert("تعذر تحميل الأرشيف:\n" + getErrorMessage(error));
    }
  }

  function getStoragePath(url: string) {
    try {
      const marker = `/object/public/${BUCKET}/`;
      const index = url.indexOf(marker);

      if (index === -1) return null;

      return decodeURIComponent(
        url.slice(index + marker.length)
      );
    } catch {
      return null;
    }
  }

  async function uploadFile(file: File) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${Date.now()}-${safeName}`;

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || "application/octet-stream",
      });

    if (error) {
      throw new Error(
        "فشل رفع الملف إلى Storage:\n" + getErrorMessage(error)
      );
    }

    const { data } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(path);

    return {
      url: data.publicUrl,
      path,
    };
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setArchiveDate("");
    setStatus("draft");
    setSelectedFile(null);
  }

  function startEdit(item: ArchiveItem) {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description || "");
    setArchiveDate(item.archive_date || "");
    setStatus(item.status);
    setSelectedFile(null);

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!title.trim()) {
      alert("يرجى إدخال عنوان الوثيقة");
      return;
    }

    if (!editingId && !selectedFile) {
      alert("يرجى اختيار ملف للأرشيف");
      return;
    }

    setSaving(true);

    let uploadedPath: string | null = null;

    try {
      const existing = editingId
        ? items.find((item) => item.id === editingId)
        : null;

      let fileUrl = existing?.file_url || "";
      let fileType = existing?.file_type || "";
      let thumbnailUrl = existing?.thumbnail_url || null;

      if (selectedFile) {
        const uploaded = await uploadFile(selectedFile);

        fileUrl = uploaded.url;
        uploadedPath = uploaded.path;
        fileType = selectedFile.type || "application/octet-stream";

        thumbnailUrl = selectedFile.type.startsWith("image/")
          ? uploaded.url
          : null;
      }

      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        file_url: fileUrl,
        file_type: fileType,
        thumbnail_url: thumbnailUrl,
        archive_date: archiveDate || null,
        status,
      };

      if (editingId) {
        const { error } = await supabase
          .from("archive_items")
          .update(payload)
          .eq("id", editingId);

        if (error) throw error;

        if (selectedFile && existing?.file_url) {
          const oldPath = getStoragePath(existing.file_url);

          if (oldPath) {
            const { error: removeError } = await supabase.storage
              .from(BUCKET)
              .remove([oldPath]);

            if (removeError) {
              console.error("OLD FILE REMOVE ERROR:", removeError);
            }
          }
        }

        alert("تم تحديث مادة الأرشيف بنجاح");
      } else {
        const { error } = await supabase
          .from("archive_items")
          .insert(payload);

        if (error) throw error;

        alert("تمت إضافة مادة الأرشيف بنجاح");
      }

      resetForm();
      await loadItems();
    } catch (error) {
      console.error("ARCHIVE SAVE ERROR:", error);

      if (uploadedPath) {
        const { error: cleanupError } = await supabase.storage
          .from(BUCKET)
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error("UPLOAD CLEANUP ERROR:", cleanupError);
        }
      }

      alert("تعذر حفظ المادة:\n" + getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item: ArchiveItem) {
    if (!confirm(`هل أنت متأكد من حذف "${item.title}"؟`)) return;

    try {
      const path = getStoragePath(item.file_url);

      if (path) {
        const { error: storageError } = await supabase.storage
          .from(BUCKET)
          .remove([path]);

        if (storageError) throw storageError;
      }

      const { error } = await supabase
        .from("archive_items")
        .delete()
        .eq("id", item.id);

      if (error) throw error;

      await loadItems();
      alert("تم حذف المادة بنجاح");
    } catch (error) {
      console.error("ARCHIVE DELETE ERROR:", error);
      alert("تعذر حذف المادة:\n" + getErrorMessage(error));
    }
  }

  async function toggleStatus(item: ArchiveItem) {
    const newStatus =
      item.status === "published" ? "draft" : "published";

    try {
      const { error } = await supabase
        .from("archive_items")
        .update({ status: newStatus })
        .eq("id", item.id);

      if (error) throw error;

      await loadItems();
    } catch (error) {
      console.error("ARCHIVE STATUS ERROR:", error);
      alert("تعذر تغيير حالة النشر:\n" + getErrorMessage(error));
    }
  }

  if (loading) {
    return (
      <main className="p-10 text-center">
        جارٍ تحميل الأرشيف...
      </main>
    );
  }

  if (!authorized) {
    return (
      <main dir="rtl" className="p-10 text-center">
        <h1 className="text-2xl font-bold">
          غير مصرح بالدخول
        </h1>
        <p className="mt-3">
          هذه الصفحة مخصصة لأعضاء الإدارة المعتمدين.
        </p>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-950 p-4 text-white md:p-8"
    >
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 border-b border-yellow-700/40 pb-6">
          <p className="mb-2 text-sm text-yellow-500">
            لوحة الإدارة
          </p>

          <h1 className="text-3xl font-bold text-yellow-400">
            إدارة الأرشيف
          </h1>

          <p className="mt-2 text-slate-400">
            إدارة الوثائق والصور والملفات التاريخية للمؤسسة
          </p>
        </header>

        <section className="mb-10 rounded-2xl border border-yellow-700/40 bg-slate-900 p-5 md:p-7">
          <h2 className="mb-6 text-xl font-bold text-yellow-400">
            {editingId ? "تعديل مادة أرشيفية" : "إضافة مادة جديدة"}
          </h2>

          <form onSubmit={saveItem} className="space-y-5">
            <div>
              <label className="mb-2 block">
                عنوان الوثيقة
              </label>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-yellow-500"
                placeholder="أدخل عنوان الوثيقة"
              />
            </div>

            <div>
              <label className="mb-2 block">
                الوصف والتفاصيل
              </label>

              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-yellow-500"
                placeholder="اكتب تفاصيل المادة الأرشيفية..."
              />
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block">
                  تاريخ الوثيقة
                </label>

                <input
                  type="date"
                  value={archiveDate}
                  onChange={(e) => setArchiveDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
                />
              </div>

              <div>
                <label className="mb-2 block">
                  حالة النشر
                </label>

                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
                >
                  <option value="draft">مسودة</option>
                  <option value="published">منشور</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block">
                ملف الأرشيف
              </label>

              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                onChange={(e) =>
                  setSelectedFile(e.target.files?.[0] || null)
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
              />

              <p className="mt-2 text-xs text-slate-400">
                PDF أو صور أو مستندات Word. عند التعديل اتركه فارغاً للاحتفاظ بالملف الحالي.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-yellow-500 px-7 py-3 font-bold text-slate-950 transition hover:bg-yellow-400 disabled:opacity-50"
              >
                {saving
                  ? "جارٍ الحفظ..."
                  : editingId
                    ? "حفظ التعديلات"
                    : "إضافة إلى الأرشيف"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-600 px-6 py-3"
                >
                  إلغاء التعديل
                </button>
              )}
            </div>
          </form>
        </section>

        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-yellow-400">
              مواد الأرشيف
            </h2>

            <span className="rounded-full bg-slate-800 px-4 py-2 text-sm">
              {items.length} مادة
            </span>
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center text-slate-400">
              لا توجد مواد في الأرشيف حالياً
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
                >
                  {item.thumbnail_url && (
                    <img
                      src={item.thumbnail_url}
                      alt={item.title}
                      className="mb-4 h-48 w-full rounded-xl object-cover"
                    />
                  )}

                  <h3 className="mb-2 text-lg font-bold">
                    {item.title}
                  </h3>

                  <p className="mb-4 whitespace-pre-wrap text-sm leading-7 text-slate-400">
                    {item.description || "لا يوجد وصف"}
                  </p>

                  <div className="mb-4 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-slate-800 px-3 py-2">
                      {item.archive_date || "بدون تاريخ"}
                    </span>

                    <span className="rounded-full bg-slate-800 px-3 py-2">
                      {item.file_type || "ملف"}
                    </span>

                    <span
                      className={`rounded-full px-3 py-2 ${
                        item.status === "published"
                          ? "bg-green-900 text-green-300"
                          : "bg-yellow-900 text-yellow-300"
                      }`}
                    >
                      {item.status === "published"
                        ? "منشور"
                        : "مسودة"}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={item.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-slate-600 px-3 py-2 text-sm"
                    >
                      فتح الملف
                    </a>

                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="rounded-lg bg-blue-700 px-3 py-2 text-sm"
                    >
                      تعديل
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleStatus(item)}
                      className="rounded-lg bg-yellow-700 px-3 py-2 text-sm"
                    >
                      {item.status === "published" ? "إخفاء" : "نشر"}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteItem(item)}
                      className="rounded-lg bg-red-800 px-3 py-2 text-sm"
                    >
                      حذف
                    </button>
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