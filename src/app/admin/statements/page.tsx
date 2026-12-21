"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Statement = {
  id: string;
  title: string;
  body: string;
  status: string;
  published_at: string | null;
  created_at: string;
  updated_at: string | null;
};

export default function AdminStatementsPage() {
  const [items, setItems] = useState<Statement[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [message, setMessage] = useState("");

  const loadStatements = useCallback(async () => {
    setPageLoading(true);

    try {
      const { data, error } = await supabase
        .from("statements")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setItems((data || []) as Statement[]);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "تعذر تحميل البيانات."
      );
    } finally {
      setPageLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatements();
  }, [loadStatements]);

  async function checkAdmin() {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;
    if (!user) throw new Error("يرجى تسجيل الدخول مجدداً.");

    const { data: admin, error } = await supabase
      .from("admin_users")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (error) throw error;
    if (!admin) throw new Error("ليس لديك صلاحية إدارة البيانات الرسمية.");
  }

  async function saveStatement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      await checkAdmin();

      const values = {
        title: title.trim(),
        body: body.trim(),
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await supabase
          .from("statements")
          .update(values)
          .eq("id", editingId);

        if (error) throw error;

        setMessage("تم تعديل البيان بنجاح.");
      } else {
        const { error } = await supabase
          .from("statements")
          .insert({
            ...values,
            status: "draft",
            published_at: null,
          });

        if (error) throw error;

        setMessage("تم حفظ البيان كمسودة بنجاح.");
      }

      resetForm();
      await loadStatements();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "حدث خطأ أثناء الحفظ."
      );
    } finally {
      setLoading(false);
    }
  }

  function editStatement(item: Statement) {
    setEditingId(item.id);
    setTitle(item.title);
    setBody(item.body);
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setBody("");
  }

  async function togglePublish(item: Statement) {
    setLoading(true);
    setMessage("");

    try {
      await checkAdmin();

      const isPublished = item.status === "published";

      const { error } = await supabase
        .from("statements")
        .update({
          status: isPublished ? "draft" : "published",
          published_at: isPublished
            ? null
            : new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", item.id);

      if (error) throw error;

      setMessage(
        isPublished ? "تم إخفاء البيان." : "تم نشر البيان بنجاح."
      );

      await loadStatements();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "تعذر تغيير حالة البيان."
      );
    } finally {
      setLoading(false);
    }
  }

  async function deleteStatement(id: string) {
    if (!window.confirm("هل أنت متأكد من حذف هذا البيان نهائياً؟")) return;

    setLoading(true);
    setMessage("");

    try {
      await checkAdmin();

      const { error } = await supabase
        .from("statements")
        .delete()
        .eq("id", id);

      if (error) throw error;

      if (editingId === id) resetForm();

      setMessage("تم حذف البيان بنجاح.");
      await loadStatements();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "تعذر حذف البيان."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#090909] text-white p-6 md:p-12"
    >
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-[#d4af37] mb-2">
          إدارة البيانات الرسمية
        </h1>

        <p className="text-gray-400 mb-8">
          إضافة البيانات الرسمية وتعديلها ونشرها وإدارتها.
        </p>

        <form
          onSubmit={saveStatement}
          className="border border-[#8c7434] rounded-2xl p-6 md:p-8 space-y-6 bg-[#151515]"
        >
          <h2 className="text-xl font-bold text-[#d4af37]">
            {editingId ? "تعديل بيان رسمي" : "إضافة بيان رسمي جديد"}
          </h2>

          <div>
            <label className="block mb-2 text-[#d4af37]">
              عنوان البيان
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[#66562b] bg-black p-4 outline-none"
              placeholder="اكتب عنوان البيان..."
            />
          </div>

          <div>
            <label className="block mb-2 text-[#d4af37]">
              نص البيان
            </label>
            <textarea
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-lg border border-[#66562b] bg-black p-4 outline-none"
              rows={10}
              placeholder="اكتب نص البيان الرسمي كاملاً..."
            />
          </div>

          {message && (
            <p className="text-[#e3c65c] font-bold break-words">
              {message}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-lg bg-[#d4af37] text-black font-bold p-4 disabled:opacity-50"
            >
              {loading
                ? "جارٍ الحفظ..."
                : editingId
                ? "حفظ التعديلات"
                : "حفظ كمسودة"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-gray-500 px-6 py-4"
              >
                إلغاء التعديل
              </button>
            )}
          </div>
        </form>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-[#d4af37] mb-5">
            البيانات الرسمية المسجلة
          </h2>

          {pageLoading ? (
            <p className="text-gray-400">جارٍ تحميل البيانات...</p>
          ) : items.length === 0 ? (
            <div className="border border-[#66562b] rounded-xl p-8 text-center text-gray-400">
              لا توجد بيانات رسمية حالياً.
            </div>
          ) : (
            <div className="space-y-5">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="border border-[#66562b] rounded-xl p-5 bg-[#151515]"
                >
                  <div className="flex flex-wrap justify-between gap-3 mb-4">
                    <h3 className="text-xl font-bold text-white">
                      {item.title}
                    </h3>

                    <span
                      className={
                        item.status === "published"
                          ? "text-green-400"
                          : "text-yellow-400"
                      }
                    >
                      {item.status === "published" ? "منشور" : "مسودة"}
                    </span>
                  </div>

                  <p className="text-gray-300 whitespace-pre-wrap leading-8">
                    {item.body}
                  </p>

                  <p className="text-xs text-gray-500 mt-4">
                    تاريخ الإضافة:{" "}
                    {new Date(item.created_at).toLocaleDateString("ar-IQ")}
                  </p>

                  <div className="flex flex-wrap gap-2 mt-5">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => editStatement(item)}
                      className="rounded-lg bg-blue-700 px-4 py-2 font-bold disabled:opacity-50"
                    >
                      تعديل
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => togglePublish(item)}
                      className="rounded-lg bg-[#d4af37] text-black px-4 py-2 font-bold disabled:opacity-50"
                    >
                      {item.status === "published" ? "إخفاء" : "نشر"}
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => deleteStatement(item.id)}
                      className="rounded-lg bg-red-700 px-4 py-2 font-bold disabled:opacity-50"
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