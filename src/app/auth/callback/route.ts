import { createServerSupabase } from "@/lib/supabase/server";

export const runtime = "nodejs";

// 매직링크 콜백: ?code= 를 세션으로 교환 후 redirect
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const redirect = url.searchParams.get("redirect") ?? "/";

  if (code) {
    const supabase = await createServerSupabase();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return Response.redirect(new URL(redirect, url.origin));
}
