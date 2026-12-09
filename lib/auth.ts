import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const COOKIE_NAME = "dayflow-session";
const MAX_AGE = 60 * 60 * 24 * 7;

export type Session = {
    userId: string;
    role: string;
};

function secret() {
    const value = process.env.AUTH_SECRET;
    if(!value) throw new Error("AUTH_SECRET is not set");
    return new TextEncoder().encode(value);
}

export async function createToken(session: Session) {
    return new SignJWT({ role: session.role })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(session.userId)
        .setIssuedAt()
        .setExpirationTime(`${MAX_AGE}s`)
        .sign(secret());
}

export async function verifyToken(token: string): Promise<Session | null> {
    try{
        const { payload } = await jwtVerify(token, secret());
        if(!payload.sub || typeof payload.role !== "string") return null;
        return { userId: payload.sub, role: payload.role };
    } catch {
        return null;
    }
}

export async function setSessionCookie(session: Session) {
    const token = await createToken(session);
    const store = await cookies();
    store.set(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: MAX_AGE,
    });
}

export async function clearSessionCookie() {
    const store = await cookies();
    store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<Session | null> {
    const store = await cookies();
    const token = store.get(COOKIE_NAME)?.value;
    return token ? verifyToken(token) : null;
}

export async function requireAdmin(): Promise<
    { session: Session; error?: undefined } | { session?: undefined; error: { message: string, status: number } }
> {
    const session = await getSession();
    if (!session) return { error: { message: "Not authenticated.", status: 401 } };
    if (session.role !== "admin") return { error: { message: "Forbidden.", status: 403 } };
    return { session };
}