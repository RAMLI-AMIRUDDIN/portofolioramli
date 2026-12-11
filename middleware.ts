import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Menyegarkan sesi login untuk halaman admin.
export async function middleware(request: NextRequest) {
  // Tautan atur ulang kata sandi: bila alamat /masuk/sandi-baru belum terdaftar di Supabase,
  // Supabase mengarahkan ke Site URL (beranda) dengan ?code=. Teruskan ke halaman sandi baru.
  if (request.nextUrl.pathname === "/" && request.nextUrl.searchParams.has("code")) {
    const url = request.nextUrl.clone();
    url.pathname = "/masuk/sandi-baru";
    return NextResponse.redirect(url);
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return NextResponse.next();
  }
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // getClaims menyegarkan sesi bila perlu dan memverifikasi token (secara lokal bila kunci
  // penandatanganan asimetris), lebih cepat daripada getUser yang selalu ke server Auth.
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims && request.nextUrl.pathname.startsWith("/admin")) {
    const url = request.nextUrl.clone();
    url.pathname = "/masuk";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/masuk", "/masuk/:path*", { source: "/", has: [{ type: "query", key: "code" }] }],
};
