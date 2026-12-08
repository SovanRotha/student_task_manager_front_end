
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/authContext";
import { useNotification } from "../context/notificationContext";
import { useSidebar } from "../context/sidebarContext";
import { Menu } from "lucide-react";
import AddTaskModal from "../task/components/addTask";

interface HeaderProps {
    searchQuery?: string;
    onSearchChange?: (value: string) => void;
    onNewTaskClick?: () => void;
}

function Header({
    searchQuery,
    onSearchChange,
    onNewTaskClick,
}: HeaderProps) {
    const router = useRouter();

    const { user } = useAuth();
    const { notifications, fetchNotifications } = useNotification();
    const { toggleSidebar } = useSidebar();

    const [internalSearch, setInternalSearch] = useState("");
    const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);

    // Fetch notifications
    useEffect(() => {
        if (user?.id && notifications.length === 0) {
            void fetchNotifications().catch(() => undefined);
        }
    }, [user?.id, notifications.length, fetchNotifications]);

    // Count unread notifications
    const unreadCount = notifications.filter(
        (notification) => !notification.is_read
    ).length;

    // Process user profile image URL
    const profile = user?.profile?.trim();

    const profileImageSrc = profile
        ? profile.startsWith("data:image/") ||
          profile.startsWith("http://") ||
          profile.startsWith("https://")
            ? profile
            : profile.startsWith("/api/")
                ? profile
                : `/api/${profile.replace(/^\/+/, "")}`
        : null;

    // Reset avatar error when profile changes
    useEffect(() => {
        setAvatarFailed(false);
    }, [profileImageSrc]);

    // Search value
    const currentSearch =
        searchQuery !== undefined ? searchQuery : internalSearch;

    const handleSearchChange = (
        e: React.ChangeEvent<HTMLInputElement>
    ) => {
        const value = e.target.value;

        if (onSearchChange) {
            onSearchChange(value);
        } else {
            setInternalSearch(value);
        }
    };

    // User initials
    const userInitials = user?.name
        ? user.name
              .split(" ")
              .map((n: string) => n[0])
              .join("")
              .toUpperCase()
              .slice(0, 2)
        : user?.email?.[0]?.toUpperCase() || "ST";

    return (
        <>
            <header className="sticky top-0 z-30 w-full border-b border-white/70 bg-[#F6F7FB]/85 px-4 py-3 text-[#1E293B] shadow-[0_8px_24px_rgba(35,40,70,0.025)] backdrop-blur-xl sm:px-6">
                <div className="workspace-header-inner flex items-center justify-between gap-3 sm:gap-5">

                    {/* Mobile Sidebar Toggle */}
                    <button
                        type="button"
                        onClick={toggleSidebar}
                        aria-label="Toggle navigation"
                        className="rounded-xl border border-slate-200/80 bg-white p-2 text-slate-600 shadow-sm transition-all hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#5145CD] md:hidden"
                    >
                        <Menu size={20} />
                    </button>

                    {/* Search Input */}
                    <div className="relative max-w-2xl flex-1">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                            <svg
                                className="w-4 h-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2.2}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                                />
                            </svg>
                        </span>

                        <input
                            type="text"
                            value={currentSearch}
                            onChange={handleSearchChange}
                            placeholder="Search your workspace..."
                            aria-label="Search your workspace"
                            className="w-full rounded-2xl border border-slate-200/80 bg-white/85 py-2.5 pl-11 pr-4 text-sm text-[#1E293B] shadow-[0_2px_8px_rgba(35,40,70,0.025)] outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-[#6254DC]/50 focus:bg-white focus:ring-4 focus:ring-[#6254DC]/10"
                        />
                    </div>

                    {/* Right Actions */}
                    <div className="flex shrink-0 items-center gap-2 sm:gap-3">

                        {/* Notification Bell */}
                        <button
                            type="button"
                            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                            onClick={() => router.push("/notification")}
                            className="relative rounded-xl border border-slate-200/80 bg-white p-2.5 text-slate-500 shadow-sm transition-all hover:border-indigo-200 hover:bg-indigo-50 hover:text-[#5145CD]"
                        >
                            <svg
                                className="w-5 h-5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0H9"
                                />
                            </svg>

                            {unreadCount > 0 && (
                                <span                                 className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-[#F6F7FB]">
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        {/* New Task Button */}
                        <button
                            type="button"
                            onClick={() => {
                                setIsAddTaskOpen(true);
                                onNewTaskClick?.();
                            }}
                            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6254DC] to-[#5145CD] px-3.5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(98,84,220,0.22)] transition-all hover:-translate-y-0.5 hover:shadow-[0_9px_20px_rgba(98,84,220,0.28)] active:translate-y-0 active:scale-[0.98] sm:px-4"
                        >
                            <svg
                                className="w-4 h-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2.5}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 4.5v15m7.5-7.5h-15"
                                />
                            </svg>

                            <span>New Task</span>
                        </button>

                        {/* User Avatar */}
                        <button
                            type="button"
                            aria-label="User Profile"
                            className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-white bg-gradient-to-br from-violet-100 to-indigo-100 text-xs font-bold text-[#5145CD] shadow-sm ring-1 ring-indigo-100 transition-all hover:-translate-y-0.5 hover:shadow-md hover:ring-indigo-200"
                        >
                            {profileImageSrc && !avatarFailed ? (
                                <img
                                    src={profileImageSrc}
                                    alt={user?.name || "User avatar"}
                                    className="h-full w-full object-cover"
                                    onError={() => setAvatarFailed(true)}
                                />
                            ) : (
                                <span>{userInitials}</span>
                            )}
                        </button>
                    </div>
                </div>
            </header>

            {/* Add Task Modal */}
            <AddTaskModal
                isOpen={isAddTaskOpen}
                onClose={() => setIsAddTaskOpen(false)}
                placement="top"
            />
        </>
    );
}

export default Header;
