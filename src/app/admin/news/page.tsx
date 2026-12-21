"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type News = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  image_url: string | null;
  status: string;
  published_at: string | null;
  created_at: string;
};

export default function AdminNewsPage() {
  const [news, setNews] = useState<News[]>([]);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [adminReady, setAdminReady] = useState(false);

  async function checkAdmin() {
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      throw new Error("تعذر التحقق من تسجيل الدخول: " + error.message);
    }

    if (!data.user) {
      throw new Error("سجل دخولك إلى لوحة الإدارة أولاً.");
    }

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("role")
      .eq("user_id", data.user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (adminError) {
      throw new Error("تعذر التحقق من صلاحيات الإدارة: " + adminError.message);
    }

    if (!admin) {
      throw new Error("ليس لديك صلاحية إدارة الأخبار.");
    }

    return data.user;
  }

  async function loadNews() {
    try {
      setPageLoading(true);
      await checkAdmin();

      const { data, error } = await supabase
        .from("news")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setNews((data || []) as News[]);
      setAdminReady(true);
    } catch (error) {
      setAdminReady(false);
      setMessage(
        error instanceof Error ? error.message : "حدث خطأ أثناء تحميل الأخبار."
      );
    } finally {
      setPageLoading(false);
    }
  }

  useEffect(() => {
    loadNews();
  }, []);

  async function saveNews(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      await checkAdmin();

      let imageUrl: string | null = null;

      if (image) {
        if (!image.type.startsWith("image/")) {
          throw new Error("يرجى اختيار ملف صورة صالح.");
        }

        if (image.size > 5 * 1024 * 1024) {
          throw new Error("حجم الصورة يجب ألا يتجاوز 5 ميغابايت.");
        }

        const extension = image.name.split(".").pop() || "jpg";
        const filePath = `news/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("news-images")
          .upload(filePath, image, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from("news-images")
          .getPublicUrl(filePath);

        imageUrl = data.publicUrl;
      }

      const slug =
        `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

      const { error } = await supabase.from("news").insert({
        title: title.trim(),
        slug,
        summary: summary.trim(),
        content: content.trim(),
        image_url: imageUrl,
        status: "published",
        published_at: new Date().toISOString(),
      });

      if (error) throw error;

      setTitle("");
      setSummary("");
      setContent("");
      setImage(null);

      const input = document.getElementById(
        "news-image"
      ) as HTMLInputElement | null;

      if (input) input.value = "";

      setMessage("تم نشر الخبر بنجاح.");
      await loadNews();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "حدث خطأ أثناء النشر."
      );
    } finally {
      setLoading(false);
    }
  }

  async function toggleStatus(item: News) {
    try {
      await checkAdmin();

      const nextStatus =
        item.status === "published" ? "draft" : "published";

      const { error } = await supabase
        .from("news")
        .update({
          status: nextStatus,
          published_at:
            nextStatus === "published"
              ? new Date().toISOString()
              : null,
        })
        .eq("id", item.id);

      if (error) throw error;

      setMessage("تم تحديث حالة الخبر.");
      await loadNews();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "تعذر تحديث الخبر."
      );
    }
  }

  async function deleteNews(item: News) {
    if (!window.confirm(`هل أنت متأكد من حذف الخبر: ${item.title}؟`)) {
      return;
    }

    try {
      await checkAdmin();

      const { error } = await supabase
        .from("news")
        .delete()
        .eq("id", item.id);

      if (error) throw error;

      setMessage("تم حذف الخبر.");
      await loadNews();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "تعذر حذف الخبر."
      );
    }
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#090909] text-white p-5 md:p-10">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-[#d4af37] mb-2">
          إدارة الأخبار
        </h1>

        <p className="text-gray-400 mb-8">
          إضافة الأخبار الرسمية وإدارتها ونشرها.
        </p>

        {message && (
          <div className="mb-6 rounded-xl border border-[#8c7434] bg-[#242016] p-4 text-[#f0d778]">
            {message}
          </div>
        )}

        {pageLoading ? (
          <p className="text-gray-300">جارٍ التحقق وتحميل الأخبار...</p>
        ) : adminReady ? (
          <>
            <form
              onSubmit={saveNews}
              className="border border-[#8c7434] rounded-2xl p-6 md:p-8 space-y-5 bg-[#151515] mb-10"
            >
              <h2 className="text-xl font-bold text-[#d4af37]">
                إضافة خبر جديد
              </h2>

              <div>
                <label className="block mb-2 text-[#d4af37]">عنوان الخبر</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-[#66562b] bg-black p-4 outline-none"
                  placeholder="اكتب عنوان الخبر..."
                />
              </div>

              <div>
                <label className="block mb-2 text-[#d4af37]">ملخص الخبر</label>
                <textarea
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-[#66562b] bg-black p-4 outline-none"
                  placeholder="اكتب ملخص الخبر..."
                />
              </div>

              <div>
                <label className="block mb-2 text-[#d4af37]">محتوى الخبر</label>
                <textarea
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={7}
                  className="w-full rounded-lg border border-[#66562b] bg-black p-4 outline-none"
                  placeholder="اكتب تفاصيل الخبر..."
                />
              </div>

              <div>
                <label className="block mb-2 text-[#d4af37]">صورة الخبر</label>
                <input
                  id="news-image"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setImage(e.target.files?.[0] ?? null)}
                  className="w-full rounded-lg border border-[#66562b] bg-black p-4"
                />
                <p className="text-xs text-gray-500 mt-2">
                  JPG وPNG وWebP، بحد أقصى 5 ميغابايت.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#d4af37] text-black font-bold p-4 disabled:opacity-50"
              >
                {loading ? "جارٍ النشر..." : "نشر الخبر"}
              </button>
            </form>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-[#d4af37]">
                الأخبار المنشورة والمسودات
              </h2>

              {news.length === 0 ? (
                <p className="text-gray-400 border border-[#66562b] rounded-xl p-5">
                  لا توجد أخبار حالياً.
                </p>
              ) : (
                news.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-xl border border-[#66562b] bg-[#151515] p-5"
                  >
                    <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                    <p className="text-gray-400 mb-4">{item.summary}</p>

                    <p className="text-sm mb-4">
                      الحالة:{" "}
                      <span className="text-[#d4af37]">
                        {item.status === "published" ? "منشور" : "مسودة"}
                      </span>
                    </p>

                    {item.image_url && (
                      <img
                        src={item.image_url}
                        alt={item.title}
                        className="w-full max-h-64 object-cover rounded-lg mb-4"
                      />
                    )}

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => toggleStatus(item)}
                        className="rounded-lg bg-[#d4af37] text-black px-5 py-2 font-bold"
                      >
                        {item.status === "published" ? "إخفاء الخبر" : "نشر الخبر"}
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteNews(item)}
                        className="rounded-lg border border-red-600 text-red-400 px-5 py-2"
                      >
                        حذف الخبر
                      </button>
                    </div>
                  </article>
                ))
              )}
            </section>
          </>
        ) : (
          <button
            onClick={loadNews}
            className="rounded-lg bg-[#d4af37] text-black px-6 py-3 font-bold"
          >
            إعادة المحاولة
          </button>
        )}
      </div>
    </main>
  );
}