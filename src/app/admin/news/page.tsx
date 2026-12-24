"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type News = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  body: string;
  cover_image_url: string | null;
  status: string;
  published_at: string | null;
  created_at: string;
  ticker_enabled: boolean | null;
};

export default function AdminNewsPage() {
  const [news, setNews] = useState<News[]>([]);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [tickerEnabled, setTickerEnabled] = useState(true);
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
      throw new Error("تعذر التحقق من الصلاحيات: " + adminError.message);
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
      setMessage("");
    } catch (error) {
      setAdminReady(false);
      setMessage(
        error instanceof Error ? error.message : "تعذر تحميل الأخبار."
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

    if (!title.trim() || !summary.trim() || !content.trim()) {
      setMessage("يرجى ملء عنوان الخبر والملخص والمحتوى.");
      return;
    }

    setLoading(true);
    setMessage("");

    let uploadedPath: string | null = null;

    try {
      await checkAdmin();

      let imageUrl: string | null = null;

      if (image) {
        const allowedTypes = [
          "image/jpeg",
          "image/png",
          "image/webp",
        ];

        if (!allowedTypes.includes(image.type)) {
          throw new Error("نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WebP.");
        }

        if (image.size > 5 * 1024 * 1024) {
          throw new Error("حجم الصورة يجب ألا يتجاوز 5 ميغابايت.");
        }

        const extension = image.name.split(".").pop()?.toLowerCase();

        if (!extension || !["jpg", "jpeg", "png", "webp"].includes(extension)) {
          throw new Error("امتداد الصورة غير صالح.");
        }

        const fileName = `${Date.now()}-${crypto.randomUUID()}.${extension}`;
        uploadedPath = `news/${fileName}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from("news-images")
          .upload(uploadedPath, image, {
            cacheControl: "3600",
            upsert: false,
            contentType: image.type,
          });

        if (uploadError) {
          throw new Error(
            `فشل رفع الصورة إلى التخزين: ${uploadError.message}`
          );
        }

        if (!uploadData?.path) {
          throw new Error("لم يرجع التخزين مسار الصورة بعد الرفع.");
        }

        const { data: publicData } = supabase.storage
          .from("news-images")
          .getPublicUrl(uploadData.path);

        imageUrl = publicData.publicUrl;

        if (!imageUrl) {
          throw new Error("تعذر إنشاء رابط الصورة.");
        }
      }

      const slug = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

      const { error: insertError } = await supabase.from("news").insert({
        title: title.trim(),
        slug,
        summary: summary.trim(),
        body: content.trim(),
        cover_image_url: imageUrl,
        status: "published",
        published_at: new Date().toISOString(),
        ticker_enabled: tickerEnabled,
      });

      if (insertError) {
        throw new Error(
          `تم رفع الصورة لكن فشل حفظ الخبر: ${insertError.message}`
        );
      }

      setTitle("");
      setSummary("");
      setContent("");
      setImage(null);
      setTickerEnabled(true);

      const input = document.getElementById(
        "news-image"
      ) as HTMLInputElement | null;

      if (input) input.value = "";

      uploadedPath = null;

      setMessage("تم نشر الخبر بنجاح.");
      await loadNews();
    } catch (error) {
      if (uploadedPath) {
        await supabase.storage
          .from("news-images")
          .remove([uploadedPath]);
      }

      setMessage(
        error instanceof Error
          ? error.message
          : "حدث خطأ غير معروف أثناء نشر الخبر."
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

  async function toggleTicker(item: News) {
    try {
      await checkAdmin();

      const { error } = await supabase
        .from("news")
        .update({ ticker_enabled: !item.ticker_enabled })
        .eq("id", item.id);

      if (error) throw error;

      setMessage(
        item.ticker_enabled
          ? "تم إخفاء الخبر من الشريط."
          : "تمت إضافة الخبر إلى الشريط."
      );

      await loadNews();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "تعذر تحديث الشريط."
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
    <main
      dir="rtl"
      className="min-h-screen w-full overflow-x-hidden bg-[#090909] p-4 text-white md:p-10"
    >
      <div className="mx-auto w-full max-w-5xl min-w-0">
        <h1 className="mb-2 text-3xl font-bold text-[#d4af37]">
          إدارة الأخبار
        </h1>

        <p className="mb-8 text-gray-400">
          إضافة الأخبار الرسمية وإدارتها ونشرها والتحكم بشريط الأخبار.
        </p>

        {message && (
          <div className="mb-6 break-words rounded-xl border border-[#8c7434] bg-[#242016] p-4 text-[#f0d778]">
            {message}
          </div>
        )}

        {pageLoading ? (
          <p className="text-gray-300">جارٍ التحقق وتحميل الأخبار...</p>
        ) : adminReady ? (
          <>
            <form
              onSubmit={saveNews}
              className="mb-10 space-y-5 rounded-2xl border border-[#8c7434] bg-[#151515] p-4 md:p-8"
            >
              <h2 className="text-xl font-bold text-[#d4af37]">
                إضافة خبر جديد
              </h2>

              <div>
                <label className="mb-2 block text-[#d4af37]">
                  عنوان الخبر
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full min-w-0 rounded-lg border border-[#66562b] bg-black p-4 outline-none"
                  placeholder="اكتب عنوان الخبر..."
                />
              </div>

              <div>
                <label className="mb-2 block text-[#d4af37]">
                  ملخص الخبر
                </label>
                <textarea
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  rows={3}
                  className="w-full min-w-0 rounded-lg border border-[#66562b] bg-black p-4 outline-none"
                  placeholder="اكتب ملخص الخبر..."
                />
              </div>

              <div>
                <label className="mb-2 block text-[#d4af37]">
                  محتوى الخبر
                </label>
                <textarea
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={7}
                  className="w-full min-w-0 rounded-lg border border-[#66562b] bg-black p-4 outline-none"
                  placeholder="اكتب تفاصيل الخبر..."
                />
              </div>

              <div>
                <label className="mb-2 block text-[#d4af37]">
                  صورة الخبر
                </label>
                <input
                  id="news-image"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setImage(e.target.files?.[0] ?? null)}
                  className="w-full min-w-0 rounded-lg border border-[#66562b] bg-black p-4"
                />
                <p className="mt-2 text-xs text-gray-500">
                  JPG وPNG وWebP، بحد أقصى 5 ميغابايت.
                </p>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#66562b] bg-black p-4">
                <input
                  type="checkbox"
                  checked={tickerEnabled}
                  onChange={(e) => setTickerEnabled(e.target.checked)}
                  className="h-5 w-5 accent-[#d4af37]"
                />
                <span className="font-bold text-[#f0d58b]">
                  إظهار هذا الخبر في شريط الأخبار المتحرك
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#d4af37] p-4 font-bold text-black disabled:opacity-50"
              >
                {loading ? "جارٍ النشر..." : "نشر الخبر"}
              </button>
            </form>

            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-[#d4af37]">
                الأخبار المنشورة والمسودات
              </h2>

              {news.length === 0 ? (
                <p className="rounded-xl border border-[#66562b] p-5 text-gray-400">
                  لا توجد أخبار حالياً.
                </p>
              ) : (
                news.map((item) => (
                  <article
                    key={item.id}
                    className="min-w-0 rounded-xl border border-[#66562b] bg-[#151515] p-4 md:p-5"
                  >
                    <h3 className="mb-2 break-words text-lg font-bold">
                      {item.title}
                    </h3>

                    <p className="mb-4 break-words text-gray-400">
                      {item.summary}
                    </p>

                    <p className="mb-3 text-sm">
                      الحالة:{" "}
                      <span className="text-[#d4af37]">
                        {item.status === "published" ? "منشور" : "مسودة"}
                      </span>
                    </p>

                    <p className="mb-4 text-sm">
                      شريط الأخبار:{" "}
                      <span className="text-[#d4af37]">
                        {item.ticker_enabled ? "ظاهر" : "مخفي"}
                      </span>
                    </p>

                    {item.cover_image_url && (
                      <img
                        src={item.cover_image_url}
                        alt={item.title}
                        className="mb-4 max-h-64 w-full rounded-lg object-cover"
                      />
                    )}

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => toggleStatus(item)}
                        className="rounded-lg bg-[#d4af37] px-5 py-2 font-bold text-black"
                      >
                        {item.status === "published"
                          ? "إخفاء الخبر"
                          : "نشر الخبر"}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleTicker(item)}
                        className="rounded-lg border border-[#d4af37] px-5 py-2 font-bold text-[#f0d58b]"
                      >
                        {item.ticker_enabled
                          ? "إزالة من الشريط"
                          : "إضافة إلى الشريط"}
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteNews(item)}
                        className="rounded-lg border border-red-600 px-5 py-2 text-red-400"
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
            className="rounded-lg bg-[#d4af37] px-6 py-3 font-bold text-black"
          >
            إعادة المحاولة
          </button>
        )}
      </div>
    </main>
  );
}
