import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const secretKey = process.env.SUPABASE_SECRET_KEY!;

export async function POST(request: NextRequest) {
  try {
    if (!url || !publicKey || !secretKey) {
      return NextResponse.json(
        { error: "إعدادات Supabase غير مكتملة" },
        { status: 500 }
      );
    }

    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "يجب تسجيل الدخول أولاً" },
        { status: 401 }
      );
    }

    const token = authorization.slice(7);

    const authClient = createClient(url, publicKey, {
      global: {
        headers: { Authorization: `Bearer ${token}` },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: userData, error: userError } =
      await authClient.auth.getUser();

    if (userError || !userData.user) {
      return NextResponse.json(
        { error: "جلسة الدخول غير صالحة" },
        { status: 401 }
      );
    }

    const { data: isAdmin, error: adminError } =
      await authClient.rpc("is_site_admin");

    if (adminError || isAdmin !== true) {
      return NextResponse.json(
        { error: "ليس لديك صلاحية المدير الرئيسي" },
        { status: 403 }
      );
    }

    const body = await request.json();

    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const permissions = Array.isArray(body.permissions)
      ? body.permissions
      : [];

    const allowed = [
      "manage_news",
      "manage_statements",
      "manage_events",
      "manage_archive",
    ];

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "البريد الإلكتروني غير صحيح" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "كلمة المرور يجب أن تكون 8 أحرف على الأقل" },
        { status: 400 }
      );
    }

    if (
      permissions.length === 0 ||
      permissions.some((p: string) => !allowed.includes(p))
    ) {
      return NextResponse.json(
        { error: "اختر صلاحية صحيحة واحدة على الأقل" },
        { status: 400 }
      );
    }

    const adminClient = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: created, error: createError } =
      await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: false,
      });

    if (createError || !created.user) {
      return NextResponse.json(
        { error: createError?.message || "تعذر إنشاء الحساب" },
        { status: 400 }
      );
    }

    const rows = permissions.map((permission: string) => ({
      user_id: created.user!.id,
      permission,
    }));

    const { error: permissionError } = await adminClient
      .from("admin_permissions")
      .insert(rows);

    if (permissionError) {
      await adminClient.auth.admin.deleteUser(created.user.id);

      return NextResponse.json(
        { error: "تعذر حفظ الصلاحيات: " + permissionError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "تم إنشاء الحساب بنجاح",
      user: {
        id: created.user.id,
        email: created.user.email,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "حدث خطأ غير متوقع" },
      { status: 500 }
    );
  }
}