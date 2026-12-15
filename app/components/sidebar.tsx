
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useSidebar } from "../context/sidebarContext";
import { useAuth } from "../context/authContext";
import komnotLogo from "../../public/komnot-icon.png";

import {
    LayoutDashboard,
    ClipboardList,
    CalendarDays,
    Tags,
    Bell,
    Activity,
    LogOut,
    X,
    UserRound,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { useEffect, useState } from "react";

const menuItems = [
    {
        name: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
    },
    {
        name: "My Tasks",
        href: "/task",
        icon: ClipboardList,
    },
    {
        name: "Calendar",
        href: "/calendar",
        icon: CalendarDays,
    },
    {
        name: "Category",
        href: "/category",
        icon: Tags,
    },
    {
        name: "Notification",
        href: "/notification",
        icon: Bell,
        // badge: 3,
    },
    {
        name: "Activity Log",
        href: "/activity",
        icon: Activity,
    },
];

function getProfileImageSrc(profile?: string | null) {
    const value = profile?.trim();
    if (!value) return null;
    if (value.startsWith("data:image/") || value.startsWith("http://") || value.startsWith("https://") || value.startsWith("/api/")) {
        return value;
    }
    return "/api/" + (value.startsWith("/") ? value.slice(1) : value);
}

function Sidebar() {
    const pathname = usePathname();
    const router = useRouter();

    const { isOpen, isHidden, toggleSidebar, closeSidebar } = useSidebar();
    const { user, logout, updateProfile } = useAuth();
    const profileImageSrc = getProfileImageSrc(user?.profile);
    const [profileOpen, setProfileOpen] = useState(false);
    const [editingProfile, setEditingProfile] = useState(false);
    const [profileName, setProfileName] = useState("");
    const [profileImage, setProfileImage] = useState("");
    const [profileSaving, setProfileSaving] = useState(false);
    const [profileError, setProfileError] = useState("");
    const [showLargeProfileImage, setShowLargeProfileImage] = useState(false);
    const [isDesktop, setIsDesktop] = useState(false);

    useEffect(() => {
        const desktopQuery = window.matchMedia("(min-width: 768px)");
        const syncViewport = (event: MediaQueryList | MediaQueryListEvent) => setIsDesktop(event.matches);
        syncViewport(desktopQuery);
        desktopQuery.addEventListener("change", syncViewport);
        return () => desktopQuery.removeEventListener("change", syncViewport);
    }, []);

    useEffect(() => {
        if (!profileOpen) return;
        setProfileName(user?.name ?? "");
        setProfileImage(user?.profile ?? "");
        setProfileError("");
        setEditingProfile(false);
    }, [profileOpen, user]);

    // The root route is the login screen, so it should use the full viewport.
    if (isHidden || pathname === "/" || pathname === "/login" || pathname === "/register") {
        return null;
    }

    const handleNavigation = () => {
        if (window.matchMedia("(max-width: 767px)").matches) {
            closeSidebar();
        }
    };

    const handleLogout = () => {
        logout();
        closeSidebar();
        router.push("/");
    };

    const handleProfileSave = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setProfileSaving(true);
        setProfileError("");
        try {
            await updateProfile({ name: profileName.trim(), profile: profileImage.trim() || null });
            setEditingProfile(false);
        } catch (error) {
            const responseError = error as { response?: { data?: { detail?: unknown; message?: unknown } }; message?: string };
            const detail = responseError.response?.data?.detail ?? responseError.response?.data?.message;
            setProfileError(typeof detail === "string" ? detail : responseError.message ?? "Could not update your profile.");
        } finally {
            setProfileSaving(false);
        }
    };

    const handleProfileImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.currentTarget.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            setProfileError("Choose an image file.");
            event.currentTarget.value = "";
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            setProfileError("Choose an image smaller than 2 MB.");
            event.currentTarget.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") {
                setProfileImage(reader.result);
                setProfileError("");
            }
        };
        reader.onerror = () => setProfileError("Could not read that image. Please try another file.");
        reader.readAsDataURL(file);
    };

    return (
        <>
            <button
                        type="button"
                        onClick={closeSidebar}
                        aria-label="Close navigation menu"
                        tabIndex={isOpen ? 0 : -1}
                        aria-hidden={!isOpen}
                        className={`fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] transition-opacity duration-300 ease-in-out md:hidden ${
                            isOpen ? "opacity-100" : "pointer-events-none opacity-0"
                        }`}
                    />

                    <aside
                        aria-hidden={!isOpen && !isDesktop}
                        inert={!isOpen && !isDesktop}
                        className={`fixed inset-y-0 left-0 z-50 flex h-[100dvh] min-h-0 w-[276px] max-w-[calc(100vw-1rem)] flex-col overflow-y-auto overscroll-contain border-r border-slate-200/80 bg-[#FCFCFF] px-4 py-4 shadow-[16px_0_48px_rgba(27,31,66,0.13)] transition-[transform,width,padding] duration-300 ease-in-out will-change-transform sm:px-5 sm:py-5 md:sticky md:top-0 md:z-20 md:h-screen md:max-w-none md:shadow-[5px_0_24px_rgba(27,31,66,0.035)] md:shrink-0 ${
                            isOpen
                                ? "translate-x-0 md:w-[272px]"
                                : "-translate-x-full md:translate-x-0 md:w-[76px] md:overflow-y-auto md:px-2"
                        }`}
                    >
                        <div className={`mb-7 flex shrink-0 items-center justify-between border-b border-slate-200/70 px-1 pb-6 sm:mb-8 sm:px-0.5 ${isOpen ? "" : "md:flex-col md:gap-2"}`}>
                            <div className={`flex min-w-0 items-center gap-3 ${isOpen ? "" : "md:justify-center"}`}>
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[15px] bg-white shadow-[0_2px_7px_rgba(31,41,55,0.08)] ring-1 ring-slate-200/80">
                                    <Image src={komnotLogo} alt="Komnot logo" width={48} height={48} className="h-12 w-12 object-cover" />
                                </div>

                                <div className={`min-w-0 ${isOpen ? "" : "md:hidden"}`}>
                                    <h1 className="truncate text-[20px] font-extrabold tracking-[-0.045em] text-slate-900">
                                        Komnot
                                    </h1>
                                    <p className="mt-0.5 text-[12px] font-medium tracking-[0.02em] text-slate-500">
                                        Your study space
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={toggleSidebar}
                                aria-label="Close navigation menu"
                                className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-white hover:text-slate-900 md:hidden"
                            >
                                <X size={20} />
                            </button>

                            <button
                                type="button"
                                onClick={toggleSidebar}
                                aria-label={isOpen ? "Collapse sidebar" : "Expand sidebar"}
                                aria-expanded={isOpen}
                                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-white hover:text-[#5145CD] md:flex"
                            >
                                {isOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
                            </button>
                        </div>

                        <div className="min-h-0 flex-1">
                            <p className={`mb-3 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400 ${isOpen ? "" : "md:hidden"}`}>
                                Workspace
                            </p>

                            <nav aria-label="Main navigation" className="space-y-2">
                                {menuItems.map((item) => {
                                    const Icon = item.icon;
                                    const isActive =
                                        pathname === item.href ||
                                        pathname.startsWith(item.href + "/");

                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            onClick={handleNavigation}
                                            aria-current={isActive ? "page" : undefined}
                                            className={`group relative flex min-h-[50px] items-center gap-3 rounded-2xl px-3 text-[14px] font-medium transition-all duration-200 ${isOpen ? "" : "md:justify-center md:px-0"} ${
                                                isActive
                                                    ? "bg-[#EEEAFE] font-semibold text-[#5145CD] shadow-[inset_0_0_0_1px_rgba(98,84,220,0.1)]"
                                                    : "text-slate-600 hover:bg-white hover:text-slate-950 hover:shadow-[0_2px_8px_rgba(27,31,66,0.05)]"
                                            }`}
                                        >
                                            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${isActive ? "bg-white text-[#6254DC] shadow-[0_2px_6px_rgba(67,56,202,0.12)]" : "text-slate-400 group-hover:bg-slate-50 group-hover:text-slate-600"}`}>
                                                <Icon size={19} strokeWidth={isActive ? 2.2 : 1.9} />
                                            </span>

                                            <span className={`flex-1 ${isOpen ? "" : "md:hidden"}`}>{item.name}</span>

                                            {/* {item.badge && (
                                                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs text-white">
                                                    {item.badge}
                                                </span>
                                            )} */}
                                        </Link>
                                    );
                                })}
                            </nav>
                        </div>

                        <div className="mt-6 border-t border-slate-200/70 pt-4">
                            <button
                                type="button"
                                onClick={() => setProfileOpen(true)}
                                className={`mb-2 flex w-full items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-2.5 text-left shadow-[0_3px_12px_rgba(35,40,70,0.035)] transition-all duration-200 hover:border-indigo-200 hover:shadow-md ${isOpen ? "" : "md:justify-center md:px-1"}`}
                                aria-label="Open profile details"
                            >
                                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[13px] bg-gradient-to-br from-violet-100 to-indigo-100 font-bold text-[#5145CD] ring-1 ring-indigo-100">
                                    {profileImageSrc ? <img src={profileImageSrc} alt="" className="h-full w-full object-cover" /> : user?.name?.charAt(0).toUpperCase() || "U"}
                                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                                </div>

                                <div className={`min-w-0 flex-1 ${isOpen ? "" : "md:hidden"}`}>
                                    <p className="truncate text-[13px] font-bold text-slate-900">
                                        {user?.name || "Student"}
                                    </p>

                                    <p className="truncate text-[11px] text-slate-500">
                                        {user?.email || "Student Account"}
                                    </p>
                                </div>
                                <UserRound size={15} className={`ml-auto shrink-0 text-slate-400 ${isOpen ? "" : "md:hidden"}`} />
                            </button>

                            <button
                                type="button"
                                onClick={handleLogout}
                                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 ${isOpen ? "" : "md:justify-center md:px-0"}`}
                            >
                                <LogOut size={20} />
                                <span className={isOpen ? "" : "md:hidden"}>Logout</span>
                            </button>
                        </div>
                    </aside>

            {profileOpen && (
                <div
                    className="modal-overlay fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setProfileOpen(false);
                    }}
                >
                    <section role="dialog" aria-modal="true" aria-labelledby="profile-dialog-title" className="modal-panel app-surface w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
                        <div className="mb-6 flex items-start justify-between gap-4">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-[#5145CD]">Account</p>
                                <h2 id="profile-dialog-title" className="mt-1 text-2xl font-extrabold text-slate-900">Profile details</h2>
                            </div>
                            <button type="button" onClick={() => setProfileOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close profile dialog">
                                <X size={20} />
                            </button>
                        </div>

                        {editingProfile ? (
                            <form onSubmit={handleProfileSave} className="space-y-4">
                                <label className="block text-sm font-semibold text-slate-700">
                                    Name
                                    <input required minLength={2} value={profileName} onChange={(event) => setProfileName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#6C63FF]" />
                                </label>
                                <label className="block text-sm font-semibold text-slate-700">
                                    Profile picture
                                    <input type="file" accept="image/*" onChange={handleProfileImageSelect} className="mt-1.5 block w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:font-semibold file:text-[#5145CD]" />
                                </label>
                                <p className="text-xs text-slate-500">Choose an image up to 2 MB. Leave it unchanged to keep your current picture.</p>
                                {profileError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{profileError}</p>}
                                <div className="flex justify-end gap-2 pt-2">
                                    <button type="button" onClick={() => setEditingProfile(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</button>
                                    <button type="submit" disabled={profileSaving} className="rounded-xl bg-[#5145CD] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{profileSaving ? "Saving..." : "Save changes"}</button>
                                </div>
                            </form>
                        ) : (
                            <>
                                <div className="mb-5 flex items-center gap-4 rounded-2xl bg-indigo-50/70 p-4">
                                    {profileImageSrc ? (
                                        <button type="button" onClick={() => setShowLargeProfileImage(true)} aria-label="View profile picture larger" className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#5145CD]">
                                            <img src={profileImageSrc} alt="Profile picture" className="h-full w-full object-cover" />
                                        </button>
                                    ) : (
                                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-lg font-bold text-[#5145CD]">{user?.name?.charAt(0).toUpperCase() || "U"}</div>
                                    )}
                                    <div className="min-w-0">
                                        <p className="truncate text-lg font-bold text-slate-900">{user?.name || "Student"}</p>
                                        <p className="truncate text-sm text-slate-500">{user?.email || "No email available"}</p>
                                    </div>
                                </div>
                                <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-100 px-4">
                                    {[["Sign-in method", user?.auth_provider], ["Account status", user?.status], ["Member since", user?.created_at ? new Date(user.created_at).toLocaleDateString() : undefined]].map(([label, value]) => (
                                        <div key={String(label)} className="flex items-center justify-between gap-4 py-3 text-sm">
                                            <dt className="text-slate-500">{label}</dt>
                                            <dd className="truncate font-semibold text-slate-800">{value || "—"}</dd>
                                        </div>
                                    ))}
                                </dl>
                                <div className="mt-5 flex justify-end">
                                    <button type="button" onClick={() => setEditingProfile(true)} className="rounded-xl bg-[#5145CD] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#6C63FF]">Edit profile</button>
                                </div>
                            </>
                        )}
                    </section>
                </div>
            )}

            {showLargeProfileImage && profileImageSrc && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Profile picture preview"
                    className="modal-overlay fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-5 backdrop-blur-sm"
                    onClick={() => setShowLargeProfileImage(false)}
                >
                    <button type="button" onClick={() => setShowLargeProfileImage(false)} className="absolute right-5 top-5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20">
                        Close
                    </button>
                    <img src={profileImageSrc} alt="Profile picture enlarged" className="max-h-[85vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl" />
                </div>
            )}

        </>
    );
}

export default Sidebar;
