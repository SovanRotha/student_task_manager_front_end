
"use client";

import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    ReactNode,
} from "react";

interface SidebarContextType {
    isOpen: boolean;
    isHidden: boolean;
    toggleSidebar: () => void;
    closeSidebar: () => void;
    openSidebar: () => void;
    setHidden: (hidden: boolean) => void;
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
    const [isHidden, setIsHidden] = useState(false);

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

    const setHidden = useCallback((hidden: boolean) => {
        setIsHidden(hidden);
    }, []);

    return (
        <SidebarContext.Provider
            value={{
                isOpen,
                isHidden,
                toggleSidebar,
                closeSidebar,
                openSidebar,
                setHidden,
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
