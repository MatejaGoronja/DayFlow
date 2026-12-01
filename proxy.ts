import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, verifyToken } from "@/lib/auth";

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const token = request.cookies.get(COOKIE_NAME)?.value;
    const session = token ? await verifyToken(token) : null;

    const isProtected = pathname.startsWith("/dashboard") || pathname.startsWith("/admin");
    const isAuthPage = pathname === "/login" || pathname === "/signup";

    if (isProtected && !session) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    if(pathname.startsWith("/admin") && session?.role !== "admin") {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    if(isAuthPage && session) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/dashboard/:path*", "/admin/:path*", "/login", "/signup"],
};