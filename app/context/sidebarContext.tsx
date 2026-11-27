
"use client";

import {
    createContext,
    useContext,
    useState,
    useEffect,
    ReactNode,
} from "react";

interface SidebarContextType {
    isOpen: boolean;
    toggleSidebar: () => void;
    closeSidebar: () => void;
    openSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(
    undefined
);

export function SidebarContextProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const desktopQuery = window.matchMedia("(min-width: 768px)");
        const syncSidebarToViewport = (event: MediaQueryList | MediaQueryListEvent) => {
            setIsOpen(event.matches);
        };

        syncSidebarToViewport(desktopQuery);
        desktopQuery.addEventListener("change", syncSidebarToViewport);
        return () => desktopQuery.removeEventListener("change", syncSidebarToViewport);
    }, []);

    const toggleSidebar = () => {
        setIsOpen((prev) => !prev);
    };

    const closeSidebar = () => {
        setIsOpen(false);
    };

    const openSidebar = () => {
        setIsOpen(true);
    };

    return (
        <SidebarContext.Provider
            value={{
                isOpen,
                toggleSidebar,
                closeSidebar,
                openSidebar,
            }}
        >
            {children}
        </SidebarContext.Provider>
    );
}

export function useSidebar() {
    const context = useContext(SidebarContext);

    if (!context) {
        throw new Error(
            "useSidebar must be used within SidebarContextProvider"
        );
    }

    return context;
}
