"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
    createTelegramLink,
    disconnectTelegram,
    getTelegramStatus,
    type TelegramStatus,
} from "../service/telegram/telegram";

const POLL_INTERVAL_MS = 3_000;
const POLL_TIMEOUT_MS = 3 * 60_000;

export default function TelegramConnect() {
    const [status, setStatus] = useState<TelegramStatus | null>(null);
    const [waiting, setWaiting] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);

    const stopPolling = useCallback(() => {
        if (pollTimer.current) clearInterval(pollTimer.current);
        pollTimer.current = null;
        setWaiting(false);
    }, []);

    useEffect(() => {
        getTelegramStatus().then(setStatus).catch(() => setStatus(null));
        return stopPolling;
    }, [stopPolling]);

    const connect = async () => {
        setError(null);
        setBusy(true);
        // Open the tab during the click so popup blockers allow it, then point it at the bot.
        const tab = window.open("", "_blank");
        try {
            const url = await createTelegramLink();
            if (tab) tab.location.href = url;
            else window.location.href = url;

            setWaiting(true);
            const startedAt = Date.now();
            if (pollTimer.current) clearInterval(pollTimer.current);
            pollTimer.current = setInterval(async () => {
                try {
                    const next = await getTelegramStatus();
                    if (next.linked) {
                        setStatus(next);
                        stopPolling();
                    }
                } catch {
                    /* keep polling */
                }
                if (Date.now() - startedAt > POLL_TIMEOUT_MS) stopPolling();
            }, POLL_INTERVAL_MS);
        } catch {
            tab?.close();
            setError("Couldn't create a Telegram link. Please try again.");
        } finally {
            setBusy(false);
        }
    };

    const disconnect = async () => {
        setError(null);
        setBusy(true);
        try {
            await disconnectTelegram();
            setStatus((current) => (current ? { ...current, linked: false } : current));
        } catch {
            setError("Couldn't disconnect Telegram. Please try again.");
        } finally {
            setBusy(false);
        }
    };

    if (!status?.configured) return null;

    return (
        <section className="bg-white rounded-2xl p-4 sm:px-5 shadow-sm border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 shrink-0 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center text-lg" aria-hidden="true">
                    ✈
                </div>
                <div>
                    <h2 className="font-jakarta text-base font-bold text-[#1E293B]">Telegram alerts</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                        {status.linked
                            ? "Connected. Task, category and deadline alerts are sent to your Telegram."
                            : waiting
                              ? "Press Start in the Telegram chat that just opened. This updates automatically."
                              : "Get your task and deadline alerts in your own Telegram chat."}
                    </p>
                    {error && <p role="alert" className="text-xs font-semibold text-red-600 mt-1">{error}</p>}
                </div>
            </div>

            {status.linked ? (
                <button
                    type="button"
                    onClick={() => void disconnect()}
                    disabled={busy}
                    className="shrink-0 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                    Disconnect
                </button>
            ) : (
                <button
                    type="button"
                    onClick={() => void connect()}
                    disabled={busy}
                    className="shrink-0 rounded-xl bg-sky-500 hover:bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors disabled:opacity-50"
                >
                    {waiting ? "Open Telegram again" : "Connect Telegram"}
                </button>
            )}
        </section>
    );
}
