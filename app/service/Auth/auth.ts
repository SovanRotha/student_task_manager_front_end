import Api from "../../service/Api/api";
import type { User } from "../../model/Auth/auth";

function getUserIdFromToken(token: string): number | undefined {
    try {
        const payloadPart = token.split(".")[1];
        if (!payloadPart) return undefined;

        const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(base64)) as Record<string, unknown>;
        const candidate = payload.user_id ?? payload.userId ?? payload.id ?? payload.sub;
        const id = typeof candidate === "number" ? candidate : Number(candidate);

        return Number.isInteger(id) && id > 0 ? id : undefined;
    } catch {
        return undefined;
    }
}

export function normalizeUser(value: unknown, token: string): User | null {
    const raw = value && typeof value === "object"
        ? value as Record<string, unknown>
        : {};
    const candidate = raw.id ?? raw.user_id ?? raw.userId ?? getUserIdFromToken(token);
    const id = typeof candidate === "number" ? candidate : Number(candidate);

    if (!Number.isInteger(id) || id <= 0) return null;

    return {
        ...raw,
        id,
        name: typeof raw.name === "string" ? raw.name : undefined,
        email: typeof raw.email === "string" ? raw.email : undefined,
        role: typeof raw.role === "string" ? raw.role : undefined,
        auth_provider: typeof raw.auth_provider === "string" ? raw.auth_provider : undefined,
        profile: typeof raw.profile === "string"
            ? raw.profile
            : typeof raw.profile_picture === "string"
                ? raw.profile_picture
                : typeof raw.avatar_url === "string"
                    ? raw.avatar_url
                    : null,
        status: typeof raw.status === "string" ? raw.status : undefined,
    } as User;
}

export function extractAuthErrorMessage(error: unknown, fallback: string): string {
    const responseError = error as {
        response?: { data?: { detail?: unknown; message?: unknown } };
        message?: string;
    };
    const detail = responseError.response?.data?.detail;

    if (typeof detail === "string" && detail.trim()) {
        return detail;
    }

    if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0] as { msg?: unknown };
        if (typeof first?.msg === "string" && first.msg.trim()) {
            return first.msg;
        }
    }

    const message = responseError.response?.data?.message;
    if (typeof message === "string" && message.trim()) {
        return message;
    }

    if (typeof responseError.message === "string" && responseError.message.trim()) {
        return responseError.message;
    }

    return fallback;
}

export const getCurrentUser = async (token?: string): Promise<User | null> => {
    const response = await Api.get(
        "/auth/me",
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
    );
    return normalizeUser(response.data, token ?? "");
};


export const updateCurrentUser = async (id: number, updates: Pick<User, "name" | "profile">): Promise<User> => {
    const response = await Api.patch<User>(`/users/${id}`, updates);
    const token = typeof window !== "undefined" ? window.localStorage.getItem("token") ?? "" : "";
    const user = normalizeUser(response.data, token);
    if (!user) throw new Error("The profile response did not include a valid user.");
    return user;
};

async function resolveUserForToken(rawUser: unknown, token: string): Promise<User | null> {
    const normalized = normalizeUser(rawUser, token);
    if (normalized?.email && normalized?.name && normalized.profile) {
        return normalized;
    }

    try {
        const currentUser = await getCurrentUser(token);
        if (currentUser) {
            return normalized
                ? { ...normalized, ...currentUser, profile: currentUser.profile ?? normalized.profile ?? null }
                : currentUser;
        }
    } catch {
        // Keep token-derived fallback if /auth/me fails transiently.
    }

    return normalized;
}

export const login = async (email: string, password: string) => {
    try {
        const response = await Api.post("/auth/login", { email, password });
        const payload = response.data as {
            token?: string;
            access_token?: string;
            user?: User;
        };
        const token = payload.token ?? payload.access_token;

        if (!token) {
            throw new Error("The login response did not include an authentication token.");
        }

        const user = await resolveUserForToken(payload.user, token);
        return { token, user };
    } catch (error) {
        console.error("Login error:", error);
        throw error;
    }
};

export const register = async (name: string, email: string, password: string, profile: string | null = null) => {
    try {
        const response = await Api.post("/register", { name, email, password, profile });
        const payload = response.data as {
            token?: string;
            access_token?: string;
            user?: unknown;
        };
        const token = payload.token ?? payload.access_token;

        // Some registration endpoints create the account without starting a
        // session. In that case the caller can send the user to sign in.
        return { token: token ?? null, user: token ? normalizeUser(payload.user, token) : null };
    } catch (error) {
        console.error("Registration error:", error);
        throw error;
    }
};

export const googleAuth = async (idToken: string) => {
    try {
        const response = await Api.post("/auth/google", { id_token: idToken });
        const payload = response.data as {
            token?: string;
            access_token?: string;
            user?: unknown;
            is_new_user?: boolean;
        };
        const token = payload.access_token ?? payload.token;

        if (!token) {
            throw new Error("The Google login response did not include an authentication token.");
        }

        const user = await resolveUserForToken(payload.user, token);
        return {
            token,
            user,
            isNewUser: Boolean(payload.is_new_user),
        };
    } catch (error) {
        console.error("Google auth error:", error);
        throw error;
    }
};

