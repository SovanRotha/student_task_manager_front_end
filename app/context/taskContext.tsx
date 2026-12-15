
"use client";

import {
    createContext,
    useContext,
    useState,
    useCallback,
    ReactNode,
    useEffect,
    useRef,
} from "react";

import type { Task } from "../model/task/task";
import { useActivity } from "./activityContext";
import { useAuth } from "./authContext";
import { useDashboard } from "./dashboardContext";
import { useNotification } from "./notificationContext";

import {
    getAllTasks,
    getTaskById,
    createTask,
    updateTask,
    deleteTask,
} from "../service/task/task";

interface TaskContextType {
    tasks: Task[];
    loading: boolean;
    error: string | null;

    fetchTasks: () => Promise<void>;
    fetchTaskById: (id: number) => Promise<Task | null>;
    addTask: (
        task: Omit<Task, "id" | "createdAt" | "updatedAt">
    ) => Promise<Task>;
    editTask: (
        id: number,
        task: Partial<Omit<Task, "id" | "createdAt" | "updatedAt">>
    ) => Promise<Task | null>;
    removeTask: (id: number) => Promise<boolean>;
}

const TaskContext = createContext<TaskContextType | undefined>(undefined);

export function TaskContextProvider({
    children,
}: {
    children: ReactNode;
}) {
    const { logActivity } = useActivity();
    const { user } = useAuth();
    const { addNotification, fetchNotifications } = useNotification();
    const { markDashboardStale } = useDashboard();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const addNotificationRef = useRef(addNotification);
    addNotificationRef.current = addNotification;
    const pendingDeadlineAlerts = useRef(new Set<string>());

    const checkTaskDeadlines = useCallback(async (taskList: Task[]) => {
        if (!user?.id) return;
        const storageKey = `task-deadline-alerts-${user.id}`;
        let sentAlerts: string[];
        try {
            sentAlerts = JSON.parse(localStorage.getItem(storageKey) ?? "[]") as string[];
        } catch {
            sentAlerts = [];
        }

        const now = Date.now();
        const sent = new Set(sentAlerts);
        for (const task of taskList) {
            const status = task.status?.toLowerCase().replace(/[-_\s]/g, "");
            if (status === "completed" || !task.due_date && !task.dueDate) continue;

            const rawDueDate = task.due_date ?? task.dueDate;
            if (!rawDueDate) continue;
            const dueAt = /^\d{4}-\d{2}-\d{2}$/.test(rawDueDate)
                ? new Date(`${rawDueDate}T23:59:59`)
                : new Date(rawDueDate);
            const dueTime = dueAt.getTime();
            if (Number.isNaN(dueTime)) continue;

            const isOverdue = dueTime < now;
            const isAlmostDue = !isOverdue && dueTime - now <= 24 * 60 * 60 * 1000;
            if (!isOverdue && !isAlmostDue) continue;

            const alertType = isOverdue ? "overdue" : "deadline";
            const dedupeKey = `${task.id}:${dueAt.toISOString()}:${alertType}`;
            if (sent.has(dedupeKey) || pendingDeadlineAlerts.current.has(dedupeKey)) continue;

            pendingDeadlineAlerts.current.add(dedupeKey);
            try {
                await addNotificationRef.current({
                    user_id: user.id,
                    task_id: task.id,
                    title: isOverdue ? "Task overdue" : "Deadline approaching",
                    message: isOverdue
                        ? `“${task.title}” is past its deadline. Review the task and update its status.`
                        : `“${task.title}” is due within the next 24 hours. Make time to finish it.`,
                    type: alertType,
                });
                sent.add(dedupeKey);
                localStorage.setItem(storageKey, JSON.stringify([...sent]));
            } catch (err) {
                console.error(`Failed to create ${alertType} alert for task ${task.id}:`, err);
            } finally {
                pendingDeadlineAlerts.current.delete(dedupeKey);
            }
        }
    }, [user?.id]);

    // Fetch all tasks
    const fetchTasks = useCallback(async () => {
        if (!user?.id) {
            setTasks([]);
            return;
        }

        try {
            setLoading(true);
            setError(null);

            const data = await getAllTasks(user.id);
            setTasks(data);
            await checkTaskDeadlines(data);
        } catch (err) {
            setError("Failed to fetch tasks.");
            throw err;
        } finally {
            setLoading(false);
        }
    }, [checkTaskDeadlines, user?.id]);

    useEffect(() => {
        if (!user?.id) return;
        void fetchTasks().catch((err) => {
            console.error("Failed to check task deadlines:", err);
        });
        const timer = window.setInterval(() => {
            void fetchTasks().catch((err) => {
                console.error("Failed to check task deadlines:", err);
            });
        }, 5 * 60 * 1000);
        return () => window.clearInterval(timer);
    }, [fetchTasks, user?.id]);

    // Dashboard totals depend on tasks, so reload them next time it is opened.
    useEffect(() => {
        markDashboardStale();
    }, [tasks, markDashboardStale]);

    // Fetch task by ID
    const fetchTaskById = async (id: number): Promise<Task | null> => {
        return await getTaskById(id);
    };

    // Create task
    const addTask = async (
        task: Omit<Task, "id" | "createdAt" | "updatedAt">
    ): Promise<Task> => {
        try {
            setError(null);

            const newTask = await createTask(task);

            setTasks((prev) => [...prev, newTask]);
            void fetchNotifications().catch(() => undefined);
            await logActivity("task_created", `Created task "${newTask.title}"`, newTask.id);

            return newTask;
        } catch (err) {
            setError("Failed to create task.");
            throw err;
        }
    };

    // Update task
    const editTask = async (
        id: number,
        task: Partial<Omit<Task, "id" | "createdAt" | "updatedAt">>
    ): Promise<Task | null> => {
        try {
            setError(null);

            const updatedTask = await updateTask(id, task);

            if (!updatedTask) {
                setError("Failed to update task.");
                return null;
            }

            setTasks((prev) =>
                prev.map((item) =>
                    item.id === id ? updatedTask : item
                )
            );
            void fetchNotifications().catch(() => undefined);
            await logActivity("task_updated", `Updated task "${updatedTask.title}"`, id);

            return updatedTask;
        } catch (err) {
            setError("Failed to update task.");
            throw err;
        }
    };

    // Delete task
    const removeTask = async (id: number): Promise<boolean> => {
        try {
            setError(null);

            const success = await deleteTask(id);

            if (!success) {
                setError("Failed to delete task.");
                return false;
            }

            const deletedTask = tasks.find((task) => task.id === id);

            setTasks((prev) =>
                prev.filter((item) => item.id !== id)
            );
            await logActivity("task_deleted", `Deleted task "${deletedTask?.title ?? id}"`);

            return true;
        } catch (err) {
            setError("Failed to delete task.");
            throw err;
        }
    };

    return (
        <TaskContext.Provider
            value={{
                tasks,
                loading,
                error,
                fetchTasks,
                fetchTaskById,
                addTask,
                editTask,
                removeTask,
            }}
        >
            {children}
        </TaskContext.Provider>
    );
}

// Custom hook
export function useTask() {
    const context = useContext(TaskContext);

    if (!context) {
        throw new Error(
            "useTask must be used within TaskContextProvider"
        );
    }

    return context;
}
