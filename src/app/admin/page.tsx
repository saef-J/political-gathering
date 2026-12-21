"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const tables = [
  "news",
  "statements",
  "events",
  "archive_items",
] as const;

type Table = (typeof tables)[number];

type Row = {
  id: string;
  title: string;
  body?: string;
  status?: string;
  full_name?: string;
  email?: string;
  created_at?: string;
};

export default function AdminPage() {
  const [session, setSession] = useState<any>(null);
  const [section, setSection] = useState<Table>("news");
  const [rows, setRows] = useState<Row[]>([]);
  const [requests, setRequests] = useState<Row[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange((_event, currentSession) => {
        setSession(currentSession);
      });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function load() {
    const { data, error } = await supabase
      .from(section)
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setRows((data || []) as Row[]);
    }

    const result = await supabase
      .from("membership_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (result.error) {
      setError(result.error.message);
    } else {
      setRequests((result.data || []) as Row[]);
    }
  }

  useEffect(() => {
    if (session) load();
  }, [session, section]);

  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const form = new FormData(e.currentTarget);

    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });

    if (error) setError(error.message);
  }

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const { error } = await supabase.from(section).insert({
      title,
      body,
      status: "published",
    });

    if (error) {
      setError(error.message);
    } else {
      setTitle("");
      setBody("");
      load();
    }
  }

  async function remove(id: string) {
    if (!confirm("هل تريد حذف هذا العنصر؟")) return;

    const { error } = await supabase
      .from(section)
      .delete()
      .eq("id", id);

    if (error) setError(error.message);
    else load();
  }

  async function review(
    id: string,
    status: "approved" | "rejected"
  ) {
    const { error } = await supabase
      .from("membership_requests")
      .update({ status })
      .eq("id", id);

    if (error) setError(error.message);
    else load();
  }

  return (
    <main dir="rtl">
      <header>
        <a href="/">← العودة للموقع</a>
        <h1>لوحة إدارة المنصة</h1>
      </header>

      {!session ? (
        <form className="login" onSubmit={login}>
          <h2>تسجيل دخول الإدارة</h2>

          <input
            name="email"
            type="email"
            placeholder="البريد الإلكتروني"
            required
          />

          <input
            name="password"
            type="password"
            placeholder="كلمة المرور"
            required
          />

          <button>دخول</button>

          {error && <p className="error">{error}</p>}
        </form>
      ) : (
        <div className="panel">
          <div className="bar">
            <b>إدارة المحتوى</b>
            <button onClick={() => supabase.auth.signOut()}>
              تسجيل الخروج
            </button>
          </div>

          <div className="tabs">
            {tables.map((t) => (
              <button
                className={section === t ? "active" : ""}
                key={t}
                onClick={() => setSection(t)}
              >
                {(
                  {
                    news: "الأخبار",
                    statements: "البيانات",
                    events: "المؤتمرات والفعاليات",
                    archive_items: "الأرشيف",
                  } as any
                )[t]}
              </button>
            ))}
          </div>

          <form className="editor" onSubmit={add}>
            <h2>إضافة محتوى جديد</h2>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="العنوان"
              required
            />

            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="النص أو التفاصيل"
              rows={5}
            />

            <button>نشر المحتوى</button>
          </form>

          <h2>المحتوى المنشور</h2>

          {rows.map((r) => (
            <article className="item" key={r.id}>
              <div>
                <b>{r.title}</b>
                <p>{r.body}</p>
              </div>

              <button
                className="danger"
                onClick={() => remove(r.id)}
              >
                حذف
              </button>
            </article>
          ))}

          <h2>طلبات العضوية</h2>

          {requests.map((r) => (
            <article className="item" key={r.id}>
              <div>
                <b>{r.full_name}</b>
                <p>
                  {r.email} • {r.status}
                </p>
              </div>

              <div>
                <button onClick={() => review(r.id, "approved")}>
                  قبول
                </button>

                <button
                  className="danger"
                  onClick={() => review(r.id, "rejected")}
                >
                  رفض
                </button>
              </div>
            </article>
          ))}

          {error && <p className="error">{error}</p>}
        </div>
      )}

      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          background: #090b0e;
          color: #eee;
          font-family: Arial, Tahoma;
        }

        main {
          min-height: 100vh;
          padding: 25px 6%;
          background:
            radial-gradient(
              ellipse at top,
              #58421d33,
              transparent 45%
            ),
            #090b0e;
        }

        header {
          border-bottom: 1px solid #b9954c;
          padding-bottom: 20px;
        }

        header a {
          color: #d9bd78;
          text-decoration: none;
        }

        h1,
        h2 {
          color: #e8c879;
        }

        .login,
        .editor {
          max-width: 650px;
          margin: 35px auto;
          padding: 25px;
          background: #171a1e;
          border: 1px solid #9b7a42;
          border-radius: 9px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        input,
        textarea {
          padding: 13px;
          background: #090b0e;
          color: white;
          border: 1px solid #756443;
          border-radius: 6px;
        }

        button {
          padding: 10px 15px;
          background: #c69d4c;
          color: #17130b;
          border: 0;
          border-radius: 6px;
          cursor: pointer;
          font-weight: bold;
        }

        .panel {
          max-width: 1100px;
          margin: 25px auto;
        }

        .bar,
        .item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
        }

        .tabs {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin: 20px 0;
        }

        .tabs button {
          background: #24272b;
          color: #e8c879;
          border: 1px solid #80673c;
        }

        .tabs button.active {
          background: #c69d4c;
          color: #17130b;
        }

        .item {
          padding: 16px;
          margin: 10px 0;
          background: #171a1e;
          border: 1px solid #55482e;
          border-radius: 7px;
        }

        .item p {
          color: #aaa;
          white-space: pre-wrap;
        }

        .danger {
          background: #8c3434;
          color: white;
        }

        .error {
          background: #522727;
          padding: 12px;
          border-radius: 6px;
        }
      `}</style>
    </main>
  );
}