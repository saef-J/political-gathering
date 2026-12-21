import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const full_name =
      typeof body.full_name === "string"
        ? body.full_name.trim()
        : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    // التحقق من البيانات
    if (
      !full_name ||
      full_name.length < 3 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "يرجى إدخال الاسم والبريد الإلكتروني بشكل صحيح.",
        },
        { status: 400 }
      );
    }

    // إعدادات Supabase
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceKey) {
      console.error("Supabase environment variables are missing");

      return NextResponse.json(
        {
          success: false,
          error: "إعدادات الاتصال بقاعدة البيانات غير مكتملة.",
        },
        { status: 500 }
      );
    }

    // اتصال إداري بالخادم
    const adminClient = createClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // حفظ الطلب دون طلب SELECT
    const { error } = await adminClient
      .from("membership_requests")
      .insert({
        full_name,
        email,
        status: "pending",
      });

    if (error) {
      console.error("Membership request database error:", {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });

      return NextResponse.json(
        {
          success: false,
          error: "تعذر حفظ الطلب في قاعدة البيانات.",
        },
        { status: 500 }
      );
    }

    // نجاح الإرسال
    return NextResponse.json({
      success: true,
      message: "تم استلام طلب العضوية بنجاح.",
    });

  } catch (error) {
    console.error("Membership API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "حدث خطأ أثناء معالجة الطلب.",
      },
      { status: 500 }
    );
  }
}