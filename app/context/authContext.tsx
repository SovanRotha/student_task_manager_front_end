
"use client";

import {
    createContext,
    useContext,
    useState,
    useEffect,
    ReactNode,
} from "react";

import {
    getCurrentUser,
    googleAuth as googleAuthService,
    login as loginService,
    register as registerService,
    normalizeUser,
    updateCurrentUser,
} from "../service/Auth/auth";

import Api from "../service/Api/api";
import { User } from "../model/Auth/auth";
import { createNotification } from "../service/notification/notification";

interface AuthContextType {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (name: string, email: string, password: string, profile?: string | null) => Promise<boolean>;
    loginWithGoogle: (idToken: string) => Promise<{ isNewUser: boolean }>;
    updateProfile: (updates: { name: string; profile: string | null }) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthContextProvider = ({
    children,
}: {
    children: ReactNode;
}) => {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const applySession = (nextToken: string, nextUser: User | null) => {
        setUser(nextUser);
        setToken(nextToken);

        localStorage.setItem("token", nextToken);
        if (nextUser) {
            localStorage.setItem("user", JSON.stringify(nextUser));
        } else {
            localStorage.removeItem("user");
        }

        Api.defaults.headers.common["Authorization"] = `Bearer ${nextToken}`;
    };

    const notifyAccount = async (account: User | null, title: string, message: string) => {
        if (!account?.id) return;
        try {
            const notification = await createNotification({
                user_id: account.id,
                title,
                message,
                type: "account",
            });
            window.dispatchEvent(new CustomEvent("account-notification-created", { detail: notification }));
        } catch (error) {
            // Account alerts are best effort and must never prevent sign-in.
            console.error("Failed to create account notification:", error);
        }
    };

    const logout = () => {
        setUser(null);
        setToken(null);

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        delete Api.defaults.headers.common["Authorization"];
    };

    const updateProfile = async (updates: { name: string; profile: string | null }) => {
        if (!user?.id) throw new Error("Your user session is unavailable. Please sign in again.");
        const updatedUser = await updateCurrentUser(user.id, updates);
        const nextUser = { ...user, ...updatedUser };
        setUser(nextUser);
        localStorage.setItem("user", JSON.stringify(nextUser));
    };


    // Restore authentication when refreshing the browser
    useEffect(() => {
        let active = true;

        const restoreSession = async () => {
            await Promise.resolve();
            if (!active) return;

            const savedToken = localStorage.getItem("token");
            const savedUser = localStorage.getItem("user");
            let restoredUser: User | null = null;

            if (savedToken) {
                setToken(savedToken);
                Api.defaults.headers.common["Authorization"] =
                    `Bearer ${savedToken}`;
            }

            if (savedUser) {
                try {
                    restoredUser = JSON.parse(savedUser) as User;
                    setUser(restoredUser);
                } catch {
                    localStorage.removeItem("user");
                    restoredUser = normalizeUser(null, savedToken ?? "");
                    setUser(restoredUser);
                }
            } else if (savedToken) {
                restoredUser = normalizeUser(null, savedToken);
                setUser(restoredUser);
                if (restoredUser) localStorage.setItem("user", JSON.stringify(restoredUser));
            }

            setIsLoading(false);

            if (savedToken && (!restoredUser?.email || !restoredUser?.name)) {
                try {
                    const freshUser = await getCurrentUser(savedToken);
                    if (active && freshUser) {
                        setUser(freshUser);
                        localStorage.setItem("user", JSON.stringify(freshUser));
                    }
                } catch (error: unknown) {
                    const status = (error as { response?: { status?: number } }).response?.status;
                    if (active && status === 401) {
                        logout();
                    }
                }
            }
        };

        void restoreSession();

        return () => {
            active = false;
        };
    }, []);

    const login = async (email: string, password: string) => {
        const data = await loginService(email, password);
        applySession(data.token, data.user);
        await notifyAccount(data.user, "Successful sign in", "You signed in to your Komnot account.");
    };

    const register = async (
        name: string,
        email: string,
        password: string,
        profile: string | null = null
    ): Promise<boolean> => {
        const data = await registerService(name, email, password, profile);

        if (!data.token) return false;

        applySession(data.token, data.user);
        await notifyAccount(data.user, "Welcome to Komnot", "Your account is ready. Start by adding your first task.");
        return true;
    };

    const loginWithGoogle = async (idToken: string): Promise<{ isNewUser: boolean }> => {
        const data = await googleAuthService(idToken);
        applySession(data.token, data.user);
        await notifyAccount(
            data.user,
            data.isNewUser ? "Welcome to Komnot" : "Successful sign in",
            data.isNewUser
                ? "Your account is ready. Start by adding your first task."
                : "You signed in to your Komnot account."
        );
        return { isNewUser: data.isNewUser };
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isAuthenticated: !!token,
                isLoading,
                login,
                register,
                loginWithGoogle,
                updateProfile,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used within AuthContextProvider"
        );
    }

    return context;
};
