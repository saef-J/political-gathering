"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Language = "ar" | "en";

type ContentItem = {
  id: string;
  title: string;
  summary?: string | null;
  body?: string | null;
  description?: string | null;
  content?: string | null;
  cover_image_url?: string | null;
  file_url?: string | null;
  file_type?: string | null;
  location?: string | null;
  starts_at?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  ticker_enabled?: boolean;
};

const FACEBOOK_URL = "https://www.facebook.com/share/1LqmET6NJ8/";
const PHONE_DISPLAY = "07710145460";
const PHONE_INTERNATIONAL = "+9647710145460";
const WHATSAPP_URL = "https://wa.me/9647710145460";

const translations = {
  ar: {
    topContact: "تواصل معنا",
    home: "الرئيسية",
    about: "من نحن",
    news: "الأخبار",
    statements: "البيانات الرسمية",
    events: "النشاطات والفعاليات",
    membership: "بوابة الأعضاء",
    admin: "دخول الإدارة",
    subtitle: "منصة إعلامية ومؤسسية مستقلة",
    heroTitle1: "صوت السجناء السياسيين",
    heroTitle2: "ذاكرة وطن ومسؤولية إنسانية",
    heroDescription:
      "منصة تُعنى بشؤون السجناء والمعتقلين والمحتجزين السياسيين، وتوثّق معاناتهم، وتدافع عن حقوقهم، وتُبرز تضحياتهم في مسيرة الوطن.",
    learnAbout: "تعرّف على الحشد",
    memory: "ذاكرة لا تُنسى",
    memoryDetails: "توثيق • حقوق • وفاء",
    quickAccess: "⚡ الوصول السريع",
    documents: "⇩ الوثائق والنماذج",
    faq: "؟ الأسئلة الشائعة",
    featuredNews: "أبرز الأخبار",
    showNews: "عرض الأخبار ←",
    noNews: "لا توجد أخبار منشورة حالياً.",
    loading: "جارٍ تحميل المحتوى...",
    aboutText:
      "حشد السجناء والمعتقلين والمحتجزين السياسيين منصة تُعنى بالتوثيق والإعلام والتعريف بالقضايا والحقوق، وتسعى إلى حفظ الذاكرة الوطنية وإبراز التضحيات.",
    contactUs: "تواصل معنا ←",
    platformContent: "محتوى المنصة",
    noContent: "لا توجد مواد منشورة في هذا القسم حالياً.",
    openFile: "فتح الوثيقة أو الملف",
    memberPortal: "بوابة الأعضاء",
    membershipTitle: "طلب الانتساب والتواصل",
    membershipDescription:
      "أرسل بياناتك إلى الإدارة لمراجعة طلبك. ستتم مراجعة الطلبات من خلال لوحة الإدارة، ولن تظهر بياناتك الشخصية للزوار.",
    membershipForm: "استمارة طلب العضوية",
    fullName: "الاسم الكامل *",
    fullNamePlaceholder: "أدخل الاسم الكامل",
    phone: "رقم الهاتف",
    phonePlaceholder: "07xxxxxxxxx",
    email: "البريد الإلكتروني",
    emailPlaceholder: "name@example.com",
    requestDetails: "تفاصيل الطلب",
    requestPlaceholder: "اكتب تفاصيل طلبك هنا...",
    sendRequest: "إرسال الطلب",
    sending: "جارٍ إرسال الطلب...",
    requestSuccess: "تم استلام طلبك بنجاح، وسيتم مراجعته من الإدارة.",
    requestError: "حدث خطأ أثناء إرسال الطلب.",
    footerLocation: "العراق - كربلاء المقدسة",
    copyright: "جميع الحقوق محفوظة",
    dateLocale: "ar-IQ",
    breaking: "الأخبار العاجلة",
    noBreaking: "تابع آخر أخبار ونشاطات الحشد",
    gatheringName: "حشد السجناء والمعتقلين والمحتجزين السياسيين",
    readNews: "اقرأ الخبر كاملاً",
    newsDetails: "تفاصيل الخبر",
    newsSummary: "ملخص الخبر",
    newsContent: "محتوى الخبر",
    newsDate: "تاريخ النشر",
    closeNews: "إغلاق",
    backToNews: "العودة إلى الأخبار",
    noSummary: "لا يوجد ملخص لهذا الخبر.",
    noBody: "لا يوجد محتوى إضافي لهذا الخبر.",
  },

  en: {
    topContact: "Contact us",
    home: "Home",
    about: "About us",
    news: "News",
    statements: "Official Statements",
    events: "Activities & Events",
    membership: "Members Portal",
    admin: "Admin Login",
    subtitle: "Independent Media and Institutional Platform",
    heroTitle1: "The Voice of Political Prisoners",
    heroTitle2: "A Nation's Memory and a Human Responsibility",
    heroDescription:
      "A platform dedicated to political prisoners and detainees, documenting their suffering, defending their rights, and highlighting their sacrifices.",
    learnAbout: "Learn About Us",
    memory: "A Memory That Lives On",
    memoryDetails: "Documentation • Rights • Loyalty",
    quickAccess: "⚡ Quick Access",
    documents: "⇩ Documents & Forms",
    faq: "؟ Frequently Asked Questions",
    featuredNews: "Featured News",
    showNews: "View News ←",
    noNews: "No published news available.",
    loading: "Loading content...",
    aboutText:
      "The Gathering of Political Prisoners and Detainees is a platform dedicated to documentation, media, and raising awareness of rights and issues, preserving national memory and highlighting sacrifices.",
    contactUs: "Contact Us ←",
    platformContent: "Platform Content",
    noContent: "No published content in this section yet.",
    openFile: "Open Document or File",
    memberPortal: "Members Portal",
    membershipTitle: "Membership Application & Contact",
    membershipDescription:
      "Submit your information to the administration for review. Your personal information will not be visible to visitors.",
    membershipForm: "Membership Application Form",
    fullName: "Full Name *",
    fullNamePlaceholder: "Enter your full name",
    phone: "Phone Number",
    phonePlaceholder: "07xxxxxxxxx",
    email: "Email Address",
    emailPlaceholder: "name@example.com",
    requestDetails: "Request Details",
    requestPlaceholder: "Write your request details here...",
    sendRequest: "Submit Request",
    sending: "Sending your request...",
    requestSuccess:
      "Your request has been received successfully and will be reviewed by the administration.",
    requestError: "An error occurred while submitting the request.",
    footerLocation: "Iraq - Holy Karbala",
    copyright: "All Rights Reserved",
    dateLocale: "en-US",
    breaking: "BREAKING NEWS",
    noBreaking: "Follow the latest news and activities",
    gatheringName: "Gathering of Political Prisoners, Detainees and Internees",
    readNews: "Read Full Article",
    newsDetails: "News Details",
    newsSummary: "News Summary",
    newsContent: "Full Article",
    newsDate: "Publication Date",
    closeNews: "Close",
    backToNews: "Back to News",
    noSummary: "No summary is available for this news item.",
    noBody: "No additional content is available for this news item.",
  },
};

export default function HomePage() {
  const [language, setLanguage] = useState<Language>("ar");
  const t = translations[language];
  const isArabic = language === "ar";

  const sections = [
    { id: "news", title: t.news, icon: "▤" },
    { id: "statements", title: t.statements, icon: "▧" },
    { id: "events", title: t.events, icon: "▦" },
  ] as const;

  const [news, setNews] = useState<ContentItem[]>([]);
  const [tickerNews, setTickerNews] = useState<ContentItem[]>([]);
  const [statements, setStatements] = useState<ContentItem[]>([]);
  const [events, setEvents] = useState<ContentItem[]>([]);

  const [activeSection, setActiveSection] = useState("news");
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentYear, setCurrentYear] = useState<number | null>(null);

  // الخبر الذي يختاره الزائر لقراءة تفاصيله
  const [selectedNews, setSelectedNews] = useState<ContentItem | null>(null);

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    message: "",
  });

  const [sending, setSending] = useState(false);
  const [formMessage, setFormMessage] = useState("");

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());

    async function loadContent() {
      setLoading(true);

      try {
        const [
          newsResult,
          tickerResult,
          statementsResult,
          eventsResult,
        ] = await Promise.all([
          supabase
            .from("news")
            .select("*")
            .eq("status", "published")
            .not("published_at", "is", null)
            .order("published_at", { ascending: false })
            .limit(6),

          supabase
            .from("news")
            .select("id,title,ticker_enabled")
            .eq("status", "published")
            .not("published_at", "is", null)
            .eq("ticker_enabled", true)
            .order("published_at", { ascending: false })
            .limit(20),

          supabase
            .from("statements")
            .select("*")
            .eq("status", "published")
            .order("published_at", { ascending: false })
            .limit(6),

          supabase
            .from("events")
            .select("*")
            .eq("status", "published")
            .order("starts_at", { ascending: false })
            .limit(6),
        ]);

        if (newsResult.error) {
          console.error("News loading error:", newsResult.error);
          setNews([]);
        } else {
          setNews(newsResult.data || []);
        }

        if (tickerResult.error) {
          console.error("Ticker loading error:", tickerResult.error);
          setTickerNews([]);
        } else {
          setTickerNews(tickerResult.data || []);
        }

        if (statementsResult.error) {
          console.error("Statements loading error:", statementsResult.error);
          setStatements([]);
        } else {
          setStatements(statementsResult.data || []);
        }

        if (eventsResult.error) {
          console.error("Events loading error:", eventsResult.error);
          setEvents([]);
        } else {
          setEvents(eventsResult.data || []);
        }
      } catch (error) {
        console.error("Content loading error:", error);
        setNews([]);
        setTickerNews([]);
        setStatements([]);
        setEvents([]);
      } finally {
        setLoading(false);
      }
    }

    loadContent();
  }, []);

  const activeItems =
    activeSection === "news"
      ? news
      : activeSection === "statements"
        ? statements
        : events;

  async function submitMembership(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setSending(true);
    setFormMessage("");

    try {
      const response = await fetch("/api/membership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || t.requestError);
      }

      setForm({
        full_name: "",
        phone: "",
        email: "",
        message: "",
      });

      setFormMessage(t.requestSuccess);
    } catch (error) {
      setFormMessage(
        error instanceof Error ? error.message : t.requestError
      );
    } finally {
      setSending(false);
    }
  }

  function formatDate(date?: string | null) {
    if (!date) return "—";
    return new Date(date).toLocaleDateString(t.dateLocale);
  }

  function getDescription(item: ContentItem) {
    return item.summary || item.description || item.body || item.content || "";
  }

  function getNewsSummary(item: ContentItem) {
    return item.summary || item.description || "";
  }

  function getNewsBody(item: ContentItem) {
    return item.body || item.content || "";
  }

  function openNews(item: ContentItem) {
    setSelectedNews(item);
    document.body.style.overflow = "hidden";
  }

  function closeNews() {
    setSelectedNews(null);
    document.body.style.overflow = "";
  }

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeNews();
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, []);

  const tickerItems = tickerNews.length
    ? tickerNews.map((item) => item.title)
    : [t.noBreaking];

  const repeatedTickerItems = [...tickerItems, ...tickerItems];

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      lang={language}
      className="min-h-screen w-full max-w-full overflow-x-clip bg-[#e8edf2] text-white"
    >
      {/* الشريط العلوي */}
      <div className="w-full max-w-full overflow-hidden border-b border-white/10 bg-[#06182b]">
        <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs text-slate-200 md:px-5">
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`font-bold transition ${
                language === "en" ? "text-[#e4c36e]" : "text-slate-200"
              }`}
            >
              EN
            </button>

            <span className="text-slate-500">|</span>

            <button
              type="button"
              onClick={() => setLanguage("ar")}
              className={`font-bold transition ${
                language === "ar" ? "text-[#e4c36e]" : "text-slate-200"
              }`}
            >
              AR
            </button>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-3 md:gap-5">
            <a
              href={`tel:${PHONE_INTERNATIONAL}`}
              dir="ltr"
              className="whitespace-nowrap transition hover:text-[#e4c36e]"
            >
              ☎ {PHONE_DISPLAY}
            </a>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              dir="ltr"
              className="whitespace-nowrap transition hover:text-[#e4c36e]"
            >
              WhatsApp
            </a>

            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              title="Facebook"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1877F2] text-base font-black text-white transition hover:scale-110"
            >
              f
            </a>
          </div>
        </div>
      </div>

      {/* رأس الموقع */}
      <header className="relative w-full max-w-full overflow-hidden border-b border-[#d6b45e]/40 bg-[#071b30]">
        <div className="absolute inset-0 opacity-20">
          <img
            src="/iraq-flag.jpg"
            alt=""
            className="h-full w-full object-cover"
          />
        </div>

        <div className="relative mx-auto flex w-full max-w-[1400px] flex-col items-center justify-center gap-3 px-4 py-7 text-center md:flex-row md:gap-8 md:px-5">
          <div className="flex h-24 w-40 shrink-0 items-center justify-center md:h-28 md:w-48">
            <img
              src="/institution-logo.png?v=2"
              alt="شعار الحشد"
              className="max-h-full max-w-full object-contain drop-shadow-xl"
            />
          </div>

          <div className="min-w-0 max-w-full">
            <h1 className="break-words text-2xl font-black leading-relaxed text-white md:text-4xl">
              {isArabic ? (
                <>
                  حشد السجناء والمعتقلين
                  <br />
                  والمحتجزين السياسيين
                </>
              ) : (
                <>
                  Gathering of Political Prisoners
                  <br />
                  and Detainees
                </>
              )}
            </h1>

            <p className="mt-2 break-words text-[10px] font-semibold tracking-[1px] text-[#e4c36e] md:text-sm md:tracking-[2px]">
              GATHERING OF POLITICAL PRISONERS, DETAINEES AND INTERNEES
            </p>
          </div>

          <div className="hidden h-20 w-1 bg-gradient-to-b from-transparent via-[#d9b65d] to-transparent md:block" />
          <div className="hidden text-5xl text-[#d9b65d] md:block">✦</div>
        </div>
      </header>

      {/* شريط التنقل */}
      <nav className="sticky top-0 z-40 w-full max-w-full border-b border-[#d9b65d]/30 bg-[#071b30]/95 shadow-xl backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-2 px-3 py-3 md:px-4">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="shrink-0 rounded-lg border border-white/20 px-4 py-2 md:hidden"
          >
            ☰ {isArabic ? "القائمة" : "Menu"}
          </button>

          <div
            className={`${
              menuOpen ? "flex" : "hidden"
            } absolute right-0 top-full w-full max-w-full flex-col border-b border-white/10 bg-[#071b30] p-3 md:static md:flex md:w-auto md:flex-row md:items-center md:gap-1 md:border-0 md:bg-transparent md:p-0`}
          >
            <a className="nav-link active" href="#">
              {t.home}
            </a>
            <a className="nav-link" href="#about">
              {t.about}
            </a>
            <a className="nav-link" href="#news">
              {t.news}
            </a>
            <a className="nav-link" href="#statements">
              {t.statements}
            </a>
            <a className="nav-link" href="#events">
              {t.events}
            </a>
            <a className="nav-link" href="#membership">
              {t.membership}
            </a>
          </div>

          <a
            href="/admin/login"
            className="shrink-0 rounded-lg border border-[#d9b65d] px-3 py-2 text-xs font-bold text-[#f0d58b] transition hover:bg-[#d9b65d] hover:text-[#071b30] sm:px-4 sm:text-sm"
          >
            {t.admin}
          </a>
        </div>
      </nav>

      {/* الواجهة الرئيسية */}
      <section className="relative w-full max-w-full overflow-hidden bg-[#071b30]">
        <div className="absolute inset-0">
          <img
            src="/iraq-flag.jpg"
            alt=""
            className="h-full w-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#06182b] via-[#06182b]/90 to-[#06182b]/40" />
        </div>

        <div className="relative mx-auto grid min-h-[350px] w-full max-w-[1400px] grid-cols-1 items-center gap-8 px-4 py-12 md:grid-cols-2 md:px-6 md:py-16">
          <div className="order-2 min-w-0 max-w-full text-center md:order-1 md:text-right">
            <p className="mb-4 break-words font-bold text-[#e4c36e]">
              {t.subtitle}
            </p>

            <h2 className="break-words text-3xl font-black leading-relaxed text-[#f0d58b] md:text-5xl">
              {t.heroTitle1}
              <br />
              {t.heroTitle2}
            </h2>

            <p className="mx-auto mt-5 max-w-2xl break-words text-base leading-9 text-slate-200 md:mx-0 md:text-lg">
              {t.heroDescription}
            </p>

            {/* شريط الأخبار العاجلة */}
            <div className="breaking-news mt-8 flex w-full min-w-0 max-w-full items-center overflow-hidden rounded-xl border border-[#d9b65d]/60 bg-[#06182b] shadow-lg">
              <div className="breaking-label shrink-0 bg-[#d9b65d] px-2 py-4 font-black text-[#071b30] sm:px-4">
                <span className="block whitespace-nowrap">
                  ⚡ {t.breaking}
                </span>
              </div>

              <div className="ticker-window min-w-0 flex-1">
                <div className="ticker-track">
                  {repeatedTickerItems.map((item, index) => (
                    <span
                      key={`${index}-${item}`}
                      className="ticker-item"
                      dir={isArabic ? "rtl" : "ltr"}
                    >
                      <span className="mx-3 text-[#e4c36e]">◆</span>
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-center md:justify-start">
              <a href="#about" className="dark-button">
                {t.learnAbout}
              </a>
            </div>
          </div>

          <div className="order-1 flex min-w-0 justify-center md:order-2">
            <div className="flag-perspective w-full max-w-lg">
              <div className="flag-card relative overflow-hidden rounded-2xl border border-[#d9b65d]/50 shadow-2xl">
                <img
                  src="/iraq-flag.jpg"
                  alt="Iraqi Flag"
                  className="h-56 w-full object-cover md:h-72"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#06182b]/90 via-transparent to-transparent" />

                <div className="absolute bottom-5 right-5 max-w-[90%]">
                  <p className="break-words text-xl font-black text-white">
                    {t.memory}
                  </p>
                  <p className="mt-1 break-words text-sm text-[#e4c36e]">
                    {t.memoryDetails}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* المحتوى الرئيسي */}
      <section className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-5 overflow-hidden px-4 py-8 lg:grid-cols-[260px_minmax(0,1fr)_320px]">
        <aside className="h-fit min-w-0 rounded-2xl border border-[#d9b65d]/40 bg-[#071b30] p-4 shadow-lg">
          <h3 className="mb-4 break-words text-lg font-black text-[#f0d58b]">
            {t.quickAccess}
          </h3>

          <a href="#membership" className="quick-link">
            {t.documents}
          </a>
          <a href="#about" className="quick-link">
            {t.faq}
          </a>
        </aside>

        {/* أبرز الأخبار */}
        <div
          id="news"
          className="min-w-0 overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-lg"
        >
          <div className="flex min-w-0 items-center justify-between gap-2 bg-[#071b30] px-4 py-4 sm:px-5">
            <h3 className="break-words font-black text-[#f0d58b]">
              {t.featuredNews}
            </h3>
            <a
              href="#content-sections"
              className="shrink-0 text-sm text-white"
            >
              {t.showNews}
            </a>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-500">
              {t.loading}
            </div>
          ) : news.length > 0 ? (
            <div className="grid min-w-0 grid-cols-1 gap-0 md:grid-cols-2">
              {news.slice(0, 2).map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => openNews(item)}
                  className="news-card-button min-w-0 border-b border-slate-200 p-4 text-start text-slate-900 transition hover:bg-slate-50"
                  aria-label={`${t.readNews}: ${item.title}`}
                >
                  {item.cover_image_url && (
                    <img
                      src={item.cover_image_url}
                      alt={item.title}
                      className="mb-3 h-44 w-full rounded-xl object-cover"
                    />
                  )}

                  <h4 className="break-words text-lg font-black leading-8">
                    {item.title}
                  </h4>

                  <p className="mt-2 line-clamp-3 break-words text-sm leading-6 text-slate-600">
                    {getDescription(item)}
                  </p>

                  <p className="mt-3 text-xs text-slate-400">
                    {formatDate(item.published_at || item.created_at)}
                  </p>

                  <span className="mt-4 inline-flex rounded-lg bg-[#09213a] px-4 py-2 text-sm font-bold text-[#f0d58b]">
                    {t.readNews} ←
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-10 text-center text-slate-500">
              {t.noNews}
            </div>
          )}
        </div>

        {/* نبذة */}
        <aside
          id="about"
          className="h-fit min-w-0 rounded-2xl border border-[#d9b65d]/40 bg-[#071b30] p-5 shadow-lg"
        >
          <h3 className="mb-3 text-lg font-black text-[#f0d58b]">
            {t.about}
          </h3>

          <p className="break-words text-sm leading-8 text-slate-200">
            {t.aboutText}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noreferrer"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1877F2] text-lg font-black text-white"
              aria-label="Facebook"
            >
              f
            </a>

            <a
              href={`tel:${PHONE_INTERNATIONAL}`}
              dir="ltr"
              className="text-sm font-bold text-[#f0d58b]"
            >
              ☎ {PHONE_DISPLAY}
            </a>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-bold text-[#f0d58b]"
            >
              WhatsApp
            </a>
          </div>

          <a
            href="#membership"
            className="mt-5 inline-block text-sm font-bold text-[#f0d58b]"
          >
            {t.contactUs}
          </a>
        </aside>
      </section>

      {/* روابط الأقسام */}
      <section className="mx-auto w-full max-w-[1400px] overflow-hidden px-4 pb-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => {
                setActiveSection(section.id);
                document
                  .getElementById("content-sections")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className="min-w-0 rounded-xl border border-[#d9b65d]/40 bg-[#071b30] p-5 text-center transition hover:-translate-y-1 hover:border-[#f0d58b] hover:bg-[#102b46]"
            >
              <span className="block text-3xl text-[#f0d58b]">
                {section.icon}
              </span>
              <span className="mt-3 block break-words font-bold text-white">
                {section.title}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* الأقسام المرتبطة بقاعدة البيانات */}
      <section
        id="content-sections"
        className="w-full max-w-full overflow-hidden bg-white py-10 text-slate-900"
      >
        <div className="mx-auto w-full max-w-[1400px] px-4">
          <div className="mb-6 flex min-w-0 flex-wrap items-center justify-between gap-3">
            <h2 className="break-words text-2xl font-black text-[#09213a]">
              {t.platformContent}
            </h2>

            <div className="flex max-w-full flex-wrap gap-2">
              {sections.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  className={`rounded-lg px-4 py-2 text-sm font-bold ${
                    activeSection === section.id
                      ? "bg-[#09213a] text-[#f0d58b]"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {section.title}
                </button>
              ))}
            </div>
          </div>

          <h3 className="mb-5 break-words text-xl font-black text-[#a17a25]">
            {sections.find((s) => s.id === activeSection)?.title}
          </h3>

          {loading ? (
            <p className="py-10 text-center text-slate-500">
              {t.loading}
            </p>
          ) : activeItems.length === 0 ? (
            <p className="rounded-xl bg-slate-100 p-8 text-center text-slate-500">
              {t.noContent}
            </p>
          ) : (
            <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {activeItems.map((item) => (
                <article
                  key={item.id}
                  onClick={() => {
                    if (activeSection === "news") openNews(item);
                  }}
                  onKeyDown={(e) => {
                    if (
                      activeSection === "news" &&
                      (e.key === "Enter" || e.key === " ")
                    ) {
                      e.preventDefault();
                      openNews(item);
                    }
                  }}
                  role={activeSection === "news" ? "button" : undefined}
                  tabIndex={activeSection === "news" ? 0 : undefined}
                  className={`min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-lg ${
                    activeSection === "news"
                      ? "cursor-pointer hover:-translate-y-1 hover:border-[#d9b65d] focus:outline-none focus:ring-2 focus:ring-[#c99b3c]"
                      : "hover:-translate-y-1"
                  }`}
                >
                  {item.cover_image_url && (
                    <img
                      src={item.cover_image_url}
                      alt={item.title}
                      className="h-48 w-full object-cover"
                    />
                  )}

                  <div className="min-w-0 p-5">
                    <h4 className="break-words text-lg font-black leading-8 text-[#09213a]">
                      {item.title}
                    </h4>

                    <p className="mt-2 line-clamp-4 break-words text-sm leading-7 text-slate-600">
                      {getDescription(item)}
                    </p>

                    {item.location && (
                      <p className="mt-3 break-words text-sm text-slate-500">
                        📍 {item.location}
                      </p>
                    )}

                    <p className="mt-3 text-xs text-slate-400">
                      {formatDate(
                        item.published_at ||
                          item.starts_at ||
                          item.created_at
                      )}
                    </p>

                    {activeSection === "news" && (
                      <span className="mt-4 inline-flex rounded-lg bg-[#09213a] px-4 py-2 text-sm font-bold text-[#f0d58b]">
                        {t.readNews} ←
                      </span>
                    )}

                    {item.file_url && (
                      <a
                        href={item.file_url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="mt-4 inline-block rounded-lg bg-[#09213a] px-4 py-2 text-sm font-bold text-[#f0d58b]"
                      >
                        {t.openFile}
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* نافذة قراءة الخبر بالكامل */}
      {selectedNews && (
        <div
          className="news-detail-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeNews();
          }}
          role="presentation"
        >
          <article
            className="news-detail-modal"
            dir={isArabic ? "rtl" : "ltr"}
            lang={language}
            role="dialog"
            aria-modal="true"
            aria-labelledby="news-detail-title"
          >
            <div className="news-detail-topbar">
              <span>{t.newsDetails}</span>

              <button
                type="button"
                onClick={closeNews}
                className="news-close-button"
                aria-label={t.closeNews}
              >
                ×
              </button>
            </div>

            {selectedNews.cover_image_url && (
              <div className="news-detail-image-wrap">
                <img
                  src={selectedNews.cover_image_url}
                  alt={selectedNews.title}
                  className="news-detail-image"
                />
              </div>
            )}

            <div className="news-detail-content">
              <p className="news-detail-date">
                {t.newsDate}:{" "}
                {formatDate(
                  selectedNews.published_at || selectedNews.created_at
                )}
              </p>

              <h2 id="news-detail-title" className="news-detail-title">
                {selectedNews.title}
              </h2>

              <section className="news-summary-section">
                <h3>{t.newsSummary}</h3>
                <p>
                  {getNewsSummary(selectedNews) || t.noSummary}
                </p>
              </section>

              <section className="news-body-section">
                <h3>{t.newsContent}</h3>
                <p>
                  {getNewsBody(selectedNews) || t.noBody}
                </p>
              </section>

              {selectedNews.location && (
                <p className="news-detail-location">
                  📍 {selectedNews.location}
                </p>
              )}

              {selectedNews.file_url && (
                <a
                  href={selectedNews.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="news-detail-file"
                >
                  {t.openFile} ↗
                </a>
              )}

              <button
                type="button"
                onClick={closeNews}
                className="news-back-button"
              >
                ← {t.backToNews}
              </button>
            </div>
          </article>
        </div>
      )}

      {/* طلب العضوية */}
      <section
        id="membership"
        className="w-full max-w-full overflow-hidden bg-[#071b30] py-14"
      >
        <div className="mx-auto grid w-full max-w-[1100px] grid-cols-1 gap-8 px-4 md:grid-cols-2 md:px-5">
          <div className="min-w-0">
            <p className="font-bold text-[#d9b65d]">
              {t.memberPortal}
            </p>

            <h2 className="mt-3 break-words text-3xl font-black leading-relaxed text-white">
              {t.membershipTitle}
            </h2>

            <p className="mt-4 break-words leading-8 text-slate-300">
              {t.membershipDescription}
            </p>
          </div>

          <form
            onSubmit={submitMembership}
            className="min-w-0 rounded-2xl border border-[#d9b65d]/40 bg-white p-4 text-slate-900 shadow-xl sm:p-6"
          >
            <h3 className="mb-5 break-words text-xl font-black text-[#09213a]">
              {t.membershipForm}
            </h3>

            <label className="form-label">{t.fullName}</label>
            <input
              required
              value={form.full_name}
              onChange={(e) =>
                setForm({ ...form, full_name: e.target.value })
              }
              className="form-input"
              placeholder={t.fullNamePlaceholder}
            />

            <label className="form-label">{t.phone}</label>
            <input
              value={form.phone}
              onChange={(e) =>
                setForm({ ...form, phone: e.target.value })
              }
              className="form-input"
              placeholder={t.phonePlaceholder}
            />

            <label className="form-label">{t.email}</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
              className="form-input"
              placeholder={t.emailPlaceholder}
            />

            <label className="form-label">{t.requestDetails}</label>
            <textarea
              rows={4}
              value={form.message}
              onChange={(e) =>
                setForm({ ...form, message: e.target.value })
              }
              className="form-input"
              placeholder={t.requestPlaceholder}
            />

            <button
              disabled={sending}
              className="mt-4 w-full rounded-lg bg-[#09213a] px-5 py-3 font-black text-[#f0d58b] transition hover:bg-[#143958] disabled:opacity-50"
            >
              {sending ? t.sending : t.sendRequest}
            </button>

            {formMessage && (
              <p className="mt-4 break-words rounded-lg bg-slate-100 p-3 text-center text-sm">
                {formMessage}
              </p>
            )}
          </form>
        </div>
      </section>

      {/* التذييل */}
      <footer className="w-full max-w-full overflow-hidden border-t border-[#d9b65d]/30 bg-[#041321] px-4 py-8 text-center">
        <h3 className="break-words font-black text-[#f0d58b]">
          {isArabic
            ? "حشد السجناء والمعتقلين والمحتجزين السياسيين"
            : "Gathering of Political Prisoners, Detainees and Internees"}
        </h3>

        <p className="mt-3 text-sm text-slate-300">
          {t.footerLocation}
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-5 text-sm">
          <a
            href={FACEBOOK_URL}
            target="_blank"
            rel="noreferrer"
            className="text-[#f0d58b] hover:text-white"
          >
            Facebook
          </a>

          <a
            href={`tel:${PHONE_INTERNATIONAL}`}
            dir="ltr"
            className="text-[#f0d58b] hover:text-white"
          >
            {PHONE_DISPLAY}
          </a>

          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="text-[#f0d58b] hover:text-white"
          >
            WhatsApp
          </a>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          {t.copyright} ©️ {currentYear ?? ""}
        </p>
      </footer>

      <style jsx global>{`
        html,
        body {
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
        }

        *,
        *::before,
        *::after {
          box-sizing: border-box;
        }

        img {
          max-width: 100%;
        }

        .nav-link {
          display: block;
          max-width: 100%;
          border-radius: 9px;
          padding: 11px 14px;
          color: #f1f5f9;
          font-size: 13px;
          font-weight: 700;
          transition: 0.2s;
        }

        .nav-link:hover,
        .nav-link.active {
          background: #e2bd63;
          color: #071b30;
        }

        .dark-button {
          display: inline-block;
          max-width: 100%;
          border: 1px solid #8293a7;
          border-radius: 9px;
          background: #102b46;
          padding: 13px 23px;
          color: white;
          font-weight: 800;
        }

        .quick-link {
          display: block;
          max-width: 100%;
          margin-top: 9px;
          border: 1px solid #344b62;
          border-radius: 9px;
          background: #102b46;
          padding: 12px;
          color: white;
          font-size: 13px;
          font-weight: 700;
          transition: 0.2s;
        }

        .quick-link:hover {
          border-color: #e2bd63;
          color: #f0d58b;
        }

        .form-label {
          display: block;
          margin: 14px 0 7px;
          font-size: 13px;
          font-weight: 800;
          color: #102b46;
        }

        .form-input {
          display: block;
          width: 100%;
          max-width: 100%;
          min-width: 0;
          border: 1px solid #d5dce5;
          border-radius: 8px;
          background: #f8fafc;
          padding: 12px;
          color: #102b46;
          outline: none;
        }

        .form-input:focus {
          border-color: #c99b3c;
          box-shadow: 0 0 0 3px #c99b3c22;
        }

        .breaking-news {
          min-height: 54px;
          max-width: 100%;
        }

        .breaking-label {
          position: relative;
          z-index: 2;
          display: flex;
          height: 100%;
          align-items: center;
          align-self: stretch;
          font-size: 13px;
        }

        .ticker-window {
          min-width: 0;
          overflow: hidden;
          white-space: nowrap;
        }

        .ticker-track {
          display: flex;
          width: max-content;
          align-items: center;
          animation: tickerMove 18s linear infinite;
          will-change: transform;
        }

        .ticker-item {
          display: inline-flex;
          flex-shrink: 0;
          align-items: center;
          padding: 15px 12px;
          color: #f8e7b5;
          font-size: 14px;
          font-weight: 700;
        }

        .ticker-window:hover .ticker-track {
          animation-play-state: paused;
        }

        @keyframes tickerMove {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }

        .flag-perspective {
          perspective: 1200px;
        }

        .flag-card {
          transform-style: preserve-3d;
          animation: flagWave 4s linear infinite;
          will-change: transform;
        }

        @keyframes flagWave {
          0% {
            transform: rotateY(0deg) rotateX(2deg);
          }
          25% {
            transform: rotateY(90deg) rotateX(-2deg);
          }
          50% {
            transform: rotateY(180deg) rotateX(2deg);
          }
          75% {
            transform: rotateY(270deg) rotateX(-2deg);
          }
          100% {
            transform: rotateY(360deg) rotateX(2deg);
          }
        }

        /* نافذة تفاصيل الخبر */
        .news-detail-backdrop {
          position: fixed;
          inset: 0;
          z-index: 100;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow-y: auto;
          padding: 20px;
          background: rgba(2, 10, 19, 0.88);
          backdrop-filter: blur(7px);
        }

        .news-detail-modal {
          position: relative;
          width: 100%;
          max-width: 1000px;
          max-height: 94vh;
          overflow-y: auto;
          border: 1px solid rgba(217, 182, 93, 0.65);
          border-radius: 18px;
          background: #ffffff;
          color: #10243a;
          box-shadow: 0 25px 90px rgba(0, 0, 0, 0.55);
          animation: newsModalIn 0.25s ease-out;
        }

        @keyframes newsModalIn {
          from {
            opacity: 0;
            transform: translateY(18px) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .news-detail-topbar {
          position: sticky;
          top: 0;
          z-index: 5;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          min-height: 58px;
          padding: 10px 20px;
          border-bottom: 1px solid rgba(217, 182, 93, 0.4);
          background: #071b30;
          color: #f0d58b;
          font-size: 15px;
          font-weight: 900;
        }

        .news-close-button {
          display: flex;
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(240, 213, 139, 0.5);
          border-radius: 50%;
          background: transparent;
          color: #f0d58b;
          font-size: 28px;
          line-height: 1;
          transition: 0.2s;
        }

        .news-close-button:hover {
          background: #d9b65d;
          color: #071b30;
        }

        .news-detail-image-wrap {
          display: flex;
          width: 100%;
          min-height: 180px;
          max-height: 600px;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          background: #101c29;
        }

        .news-detail-image {
          display: block;
          width: 100%;
          max-height: 600px;
          object-fit: contain;
        }

        .news-detail-content {
          padding: 28px clamp(18px, 5vw, 55px) 40px;
        }

        .news-detail-date {
          margin-bottom: 12px;
          color: #9a762d;
          font-size: 14px;
          font-weight: 800;
        }

        .news-detail-title {
          margin: 0 0 28px;
          color: #09213a;
          font-size: clamp(25px, 4vw, 38px);
          font-weight: 900;
          line-height: 1.8;
          overflow-wrap: anywhere;
        }

        .news-summary-section,
        .news-body-section {
          margin-top: 22px;
          border-radius: 12px;
          padding: 20px;
        }

        .news-summary-section {
          border: 1px solid #e7d5a8;
          background: #fbf8f0;
        }

        .news-body-section {
          border: 1px solid #e1e6ed;
          background: #f7f9fc;
        }

        .news-summary-section h3,
        .news-body-section h3 {
          margin: 0 0 12px;
          color: #9a762d;
          font-size: 20px;
          font-weight: 900;
        }

        .news-summary-section p,
        .news-body-section p {
          margin: 0;
          color: #26384b;
          font-size: clamp(17px, 2vw, 20px);
          font-weight: 500;
          line-height: 2.2;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .news-detail-location {
          margin-top: 20px;
          color: #475569;
          font-size: 16px;
        }

        .news-detail-file {
          display: inline-flex;
          margin-top: 20px;
          border-radius: 8px;
          background: #09213a;
          padding: 12px 18px;
          color: #f0d58b;
          font-weight: 800;
          text-decoration: none;
        }

        .news-back-button {
          display: block;
          width: 100%;
          margin-top: 30px;
          border: 1px solid #d9b65d;
          border-radius: 10px;
          background: #09213a;
          padding: 15px 20px;
          color: #f0d58b;
          font-size: 16px;
          font-weight: 900;
          transition: 0.2s;
        }

        .news-back-button:hover {
          background: #143958;
        }

        @media (max-width: 640px) {
          .breaking-label {
            padding-left: 9px;
            padding-right: 9px;
            font-size: 11px;
          }

          .ticker-item {
            font-size: 12px;
          }

          .nav-link {
            padding: 12px;
          }

          .news-detail-backdrop {
            align-items: flex-start;
            padding: 8px;
          }

          .news-detail-modal {
            max-height: 96vh;
            border-radius: 13px;
          }

          .news-detail-topbar {
            min-height: 52px;
            padding: 8px 14px;
          }

          .news-detail-image-wrap {
            max-height: 420px;
          }

          .news-detail-image {
            max-height: 420px;
          }

          .news-detail-content {
            padding: 20px 15px 28px;
          }

          .news-detail-title {
            margin-bottom: 20px;
            font-size: 25px;
            line-height: 1.8;
          }

          .news-summary-section,
          .news-body-section {
            margin-top: 16px;
            padding: 16px;
          }

          .news-summary-section h3,
          .news-body-section h3 {
            font-size: 18px;
          }

          .news-summary-section p,
          .news-body-section p {
            font-size: 17px;
            line-height: 2.1;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .flag-card,
          .ticker-track,
          .news-detail-modal {
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}
