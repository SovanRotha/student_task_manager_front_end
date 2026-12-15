"use client";

import {
    createContext,
    useCallback,
    useContext,
    useState,
    type ReactNode,
    useEffect,
    useRef,
} from "react";
import type { Notification } from "../model/notification/notification";
import { useActivity } from "./activityContext";
import { useAuth } from "./authContext";
import {
    createNotification,
    deleteNotification,
    getNotificationById,
    getNotifications,
    updateNotification,
    type NotificationCreate,
    type NotificationUpdate,
} from "../service/notification/notification";

interface NotificationContextValue {
    notifications: Notification[];
    scheduledReminders: ScheduledReminder[];
    loading: boolean;
    error: string | null;
    fetchNotifications: () => Promise<void>;
    fetchNotificationById: (id: number) => Promise<Notification | null>;
    addNotification: (notification: NotificationCreate) => Promise<Notification>;
    scheduleReminder: (notification: NotificationCreate, scheduledFor: string) => void;
    editNotification: (id: number, notification: NotificationUpdate) => Promise<Notification>;
    removeNotification: (id: number) => Promise<void>;
}

interface ScheduledReminder {
    id: string;
    scheduledFor: string;
    notification: NotificationCreate;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export function NotificationContextProvider({ children }: { children: ReactNode }) {
    const { logActivity } = useActivity();
    const { user, isLoading: authLoading } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [scheduledReminders, setScheduledReminders] = useState<ScheduledReminder[]>([]);

    const scheduleReminder = useCallback((notification: NotificationCreate, scheduledFor: string) => {
        if (!user?.id) throw new Error("Sign in before scheduling a reminder.");
        const key = `scheduled-reminders-${user.id}`;
        const reminder: ScheduledReminder = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            scheduledFor,
            notification,
        };
        const stored = JSON.parse(localStorage.getItem(key) ?? "[]") as ScheduledReminder[];
        const updated = [...stored, reminder];
        localStorage.setItem(key, JSON.stringify(updated));
        setScheduledReminders(updated);
    }, [user?.id]);

    const fetchNotifications = useCallback(async () => {
        if (!user?.id) {
            setNotifications([]);
            return;
        }
        try {
            setLoading(true);
            setError(null);
            const accountNotifications = await getNotifications();
            setNotifications(accountNotifications.filter((item) => item.user_id === user.id));
        } catch (err) {
            setError("Failed to fetch notifications.");
            throw err;
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        if (authLoading) return;
        if (!user?.id) {
            setNotifications([]);
            return;
        }
        void fetchNotifications().catch((err) => {
            console.error("Failed to load notifications:", err);
        });
        // The server adds deadline reminders on its own; check for them quietly.
        const timer = window.setInterval(() => {
            void fetchNotifications().catch(() => undefined);
        }, 60 * 1000);
        return () => window.clearInterval(timer);
    }, [authLoading, fetchNotifications, user?.id]);

    useEffect(() => {
        const handleAccountNotification = (event: Event) => {
            const notification = (event as CustomEvent<Notification>).detail;
            if (notification?.user_id === user?.id) {
                setNotifications((current) => [
                    notification,
                    ...current.filter((item) => item.id !== notification.id),
                ]);
            }
        };

        window.addEventListener("account-notification-created", handleAccountNotification);
        return () => window.removeEventListener("account-notification-created", handleAccountNotification);
    }, [user?.id]);

    const fetchNotificationById = async (id: number): Promise<Notification | null> => {
        try {
            return await getNotificationById(id);
        } catch {
            return null;
        }
    };

    const addNotification = async (notification: NotificationCreate) => {
        try {
            setError(null);
            const created = await createNotification(notification);
            setNotifications((current) => [created, ...current]);
            const alertType = created.type?.toLowerCase() ?? "";
            if (
                ["deadline", "overdue", "urgent"].some((type) => alertType.includes(type)) &&
                "Notification" in window &&
                window.Notification.permission === "granted"
            ) {
                new window.Notification(created.title || "Task reminder", { body: created.message });
            }
            await logActivity("notification_created", `Created notification "${created.title || created.message}"`, created.task_id);
            return created;
        } catch (err) {
            setError("Failed to create notification.");
            throw err;
        }
    };

    const addNotificationRef = useRef(addNotification);
    addNotificationRef.current = addNotification;

    useEffect(() => {
        if (!user?.id || authLoading) {
            setScheduledReminders([]);
            return;
        }
        const key = `scheduled-reminders-${user.id}`;
        try {
            setScheduledReminders(JSON.parse(localStorage.getItem(key) ?? "[]") as ScheduledReminder[]);
        } catch {
            localStorage.removeItem(key);
            setScheduledReminders([]);
        }

        const timer = window.setInterval(() => {
            let pending: ScheduledReminder[];
            try {
                pending = JSON.parse(localStorage.getItem(key) ?? "[]") as ScheduledReminder[];
            } catch {
                pending = [];
            }
            const now = Date.now();
            const due = pending.filter((item) => new Date(item.scheduledFor).getTime() <= now);
            const remaining = pending.filter((item) => new Date(item.scheduledFor).getTime() > now);
            if (due.length === 0) return;

            localStorage.setItem(key, JSON.stringify(remaining));
            setScheduledReminders(remaining);
            due.forEach((item) => {
                void addNotificationRef.current(item.notification).then((created) => {
                    const alertType = created.type?.toLowerCase() ?? "";
                    if (
                        !["deadline", "overdue", "urgent"].some((type) => alertType.includes(type)) &&
                        "Notification" in window &&
                        window.Notification.permission === "granted"
                    ) {
                        new window.Notification(created.title || "Task reminder", { body: created.message });
                    }
                }).catch((err) => {
                    console.error("Failed to deliver reminder:", err);
                    const retry = [...(JSON.parse(localStorage.getItem(key) ?? "[]") as ScheduledReminder[]), item];
                    localStorage.setItem(key, JSON.stringify(retry));
                    setScheduledReminders(retry);
                });
            });
        }, 10_000);
        return () => window.clearInterval(timer);
    }, [authLoading, user?.id]);

    const editNotification = async (id: number, notification: NotificationUpdate) => {
        try {
            setError(null);
            const updated = await updateNotification(id, notification);
            setNotifications((current) => current.map((item) => item.id === id ? updated : item));
            await logActivity("notification_updated", `Updated notification "${updated.title || updated.message}"`, updated.task_id);
            return updated;
        } catch (err) {
            setError("Failed to update notification.");
            throw err;
        }
    };

    const removeNotification = async (id: number) => {
        try {
            setError(null);
            const deletedNotification = notifications.find((item) => item.id === id);
            await deleteNotification(id);
            setNotifications((current) => current.filter((item) => item.id !== id));
            await logActivity("notification_deleted", `Deleted notification "${deletedNotification?.title ?? id}"`, deletedNotification?.task_id);
        } catch (err) {
            setError("Failed to delete notification.");
            throw err;
        }
    };

    return (
        <NotificationContext.Provider value={{
            notifications,
            scheduledReminders,
            loading,
            error,
            fetchNotifications,
            fetchNotificationById,
            addNotification,
            scheduleReminder,
            editNotification,
            removeNotification,
        }}>
            {children}
        </NotificationContext.Provider>
    );
}

export function useNotification() {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error("useNotification must be used within NotificationContextProvider");
    }
    return context;
}
