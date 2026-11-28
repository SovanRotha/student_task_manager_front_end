
"use client";

import { useCallback, useEffect, useRef } from "react";
import Script from "next/script";

interface GoogleCredentialResponse {
    credential?: string;
}

interface GoogleAccountsId {
    initialize: (config: {
        client_id: string;
        auto_select: false;
        callback: (response: GoogleCredentialResponse) => void;
    }) => void;

    renderButton: (
        parent: HTMLElement,
        options: {
            type?: "standard" | "icon";
            theme?: "outline" | "filled_blue" | "filled_black";
            size?: "large" | "medium" | "small";
            text?: "signin_with" | "signup_with" | "continue_with" | "signin";
            shape?: "rectangular" | "pill" | "circle" | "square";
            logo_alignment?: "left" | "center";
            width?: number;
        }
    ) => void;
}

declare global {
    interface Window {
        google?: {
            accounts?: {
                id?: GoogleAccountsId;
            };
        };
    }
}

interface GoogleAuthButtonProps {
    mode: "login" | "register";
    disabled?: boolean;
    onCredential: (idToken: string) => Promise<void> | void;
    onError: (message: string) => void;
}

const GOOGLE_CLIENT_ID =
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";

export default function GoogleAuthButton({
    mode,
    disabled = false,
    onCredential,
    onError,
}: GoogleAuthButtonProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);

    const onCredentialRef = useRef(onCredential);
    const onErrorRef = useRef(onError);

    const initializedRef = useRef(false);

    // Keep callbacks updated without repeatedly initializing Google.
    useEffect(() => {
        onCredentialRef.current = onCredential;
        onErrorRef.current = onError;
    }, [onCredential, onError]);

    const renderGoogleButton = useCallback(() => {
        const container = containerRef.current;
        const googleId = window.google?.accounts?.id;

        if (!GOOGLE_CLIENT_ID || !container || !googleId) {
            return;
        }

        // Initialize Google Identity Services only once.
        if (!initializedRef.current) {
            googleId.initialize({
                client_id: GOOGLE_CLIENT_ID,

                // Do not automatically select a Google account.
                auto_select: false,

                callback: (response) => {
                    const credential = response.credential?.trim();

                    if (!credential) {
                        onErrorRef.current(
                            "Google did not return a valid ID token."
                        );
                        return;
                    }

                    // Send the ID token to the existing authentication flow.
                    void Promise.resolve(
                        onCredentialRef.current(credential)
                    ).catch(() => {
                        onErrorRef.current(
                            "Google authentication failed. Please try again."
                        );
                    });
                },
            });

            initializedRef.current = true;
        }

        // Clear previous button before rendering.
        container.innerHTML = "";

        const width = Math.min(
            400,
            Math.max(240, container.clientWidth || 360)
        );

        googleId.renderButton(container, {
            type: "standard",
            theme: "outline",
            size: "large",
            text: mode === "register" ? "signup_with" : "continue_with",
            shape: "rectangular",
            logo_alignment: "left",
            width,
        });
    }, [mode]);

    // Render the Google button when the component is ready.
    useEffect(() => {
        renderGoogleButton();
    }, [renderGoogleButton]);

    // Show a fallback if the Google Client ID is missing.
    if (!GOOGLE_CLIENT_ID) {
        const label =
            mode === "register"
                ? "Sign up with Google"
                : "Continue with Google";

        return (
            <button
                type="button"
                disabled={disabled}
                onClick={() =>
                    onErrorRef.current(
                        "Google Sign-In is not configured. Set NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.local and GOOGLE_CLIENT_ID on the backend."
                    )
                }
                className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-[#1E293B] shadow-xs transition hover:bg-slate-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
                <GoogleIcon />
                <span>{label}</span>
            </button>
        );
    }

    return (
        <div className="relative w-full">
            <Script
                src="https://accounts.google.com/gsi/client"
                strategy="afterInteractive"
                onReady={renderGoogleButton}
                onError={() =>
                    onErrorRef.current(
                        "Failed to load Google Sign-In. Please check your connection and try again."
                    )
                }
            />

            <div
                ref={containerRef}
                className={`flex min-h-[44px] w-full items-center justify-center ${
                    disabled
                        ? "pointer-events-none opacity-50"
                        : ""
                }`}
            />
        </div>
    );
}

function GoogleIcon() {
    return (
        <svg
            className="h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            aria-hidden="true"
        >
            <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
        </svg>
    );
}
