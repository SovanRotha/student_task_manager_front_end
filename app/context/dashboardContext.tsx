"use client";

import {
    createContext,
    useCallback,
    useContext,
    useState,
    type ReactNode,
} from "react";
import axios from "axios";
import type { DashboardData } from "../model/dashboard/dashboard";
import { getDashboard } from "../service/dashboard/dashboard";
import { useAuth } from "./authContext";

interface DashboardContextValue {
    dashboard: DashboardData | null;
    loading: boolean;
    error: string | null;
    /** True when tasks changed since the dashboard was last loaded. */
    isStale: boolean;
    fetchDashboard: () => Promise<void>;
    markDashboardStale: () => void;
}

const DashboardContext = createContext<DashboardContextValue | undefined>(undefined);

function getErrorMessage(err: unknown): string {
    if (!axios.isAxiosError(err)) return "Could not load dashboard.";
    const detail = err.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (detail !== undefined) return JSON.stringify(detail);
    if (err.response) return `Could not load dashboard (HTTP ${err.response.status}).`;
    return "Could not load dashboard. Check that the backend is running.";
}

export function DashboardContextProvider({ children }: { children: ReactNode }) {
    // Remember which account the data belongs to, so another account never sees it.
    const [loaded, setLoaded] = useState<{ userId: number | undefined; data: DashboardData } | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [tasksChanged, setTasksChanged] = useState(true);
    const { user } = useAuth();
    const userId = user?.id;
    const isCurrentUser = loaded !== null && loaded.userId === userId;
    const dashboard = isCurrentUser ? loaded.data : null;
    const isStale = tasksChanged || !isCurrentUser;

    const markDashboardStale = useCallback(() => setTasksChanged(true), []);

    const fetchDashboard = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getDashboard();
            setLoaded({ userId, data });
            setTasksChanged(false);
        } catch (err) {
            console.error("Failed to load dashboard:", err);
            setError(getErrorMessage(err));
            throw err;
        } finally {
            setLoading(false);
        }
    }, [userId]);

    return (
        <DashboardContext.Provider value={{ dashboard, loading, error, isStale, fetchDashboard, markDashboardStale }}>
            {children}
        </DashboardContext.Provider>
    );
}

export function useDashboard() {
    const context = useContext(DashboardContext);
    if (!context) {
        throw new Error("useDashboard must be used within DashboardContextProvider");
    }
    return context;
}
