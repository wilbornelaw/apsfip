import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PUBLIC_PATHS = new Set<string>(["/", "/login", "/help"]);

function isProtectedPath(pathname: string) {
  return pathname.startsWith("/app") || pathname.startsWith("/admin");
}

function isAdminPath(pathname: string) {
  return pathname.startsWith("/admin");
}

function redirectTo(request: NextRequest, pathname: string) {
  const url = new URL(pathname, request.url);
  return NextResponse.redirect(url);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Let static assets through.
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/robots") ||
    pathname.startsWith("/sitemap") ||
    pathname.startsWith("/assets") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Always create a response we can attach refreshed auth cookies to.
  const response = NextResponse.next({ request: { headers: request.headers } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Redirect signed-in users away from /login.
  if (pathname === "/login" && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_banned")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.is_banned) return response;

    return profile?.role === "admin"
      ? redirectTo(request, "/admin")
      : redirectTo(request, "/app");
  }

  // Public routes remain public.
  if (PUBLIC_PATHS.has(pathname) || pathname.startsWith("/login/")) {
    return response;
  }

  // Protected routes require authentication.
  if (isProtectedPath(pathname)) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_banned")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.is_banned) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("banned", "1");
      return NextResponse.redirect(loginUrl);
    }

    // /admin additionally requires admin role.
    if (isAdminPath(pathname)) {
      if (profile?.role !== "admin") return redirectTo(request, "/app");
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!api).*)"],
};
