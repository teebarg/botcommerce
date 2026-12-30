import type React from "react";
import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { Home, LayoutGrid, User } from "lucide-react";
import StoreMenuComp from "./store-mobile-menu-drawer";
import { CartComponent } from "@/components/store/cart/cart-component";
import { TAB_ITEM_CLASS, TabIcon } from "./TabIcon";

interface NavLink {
    icon: React.ElementType;
    label: string;
    href: string;
    exact?: boolean;
}

const NAV: NavLink[] = [
    { icon: Home, label: "Home", href: "/", exact: true },
    { icon: LayoutGrid, label: "Shop", href: "/collections" },
];

const ButtonNav = () => {
    const navRef = useRef<HTMLElement>(null);

    // Publish the nav's real height (safe-area included) so the quick-order dock and floating
    // collection controls can position themselves directly above it.
    useEffect(() => {
        const el = navRef.current;
        if (!el) return;
        const root = document.documentElement;
        const update = () => root.style.setProperty("--bottom-nav-h", `${el.offsetHeight}px`);
        update();
        const observer = new ResizeObserver(update);
        observer.observe(el);
        return () => {
            observer.disconnect();
            root.style.removeProperty("--bottom-nav-h");
        };
    }, []);

    return (
        <nav
            ref={navRef}
            aria-label="Main"
            className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border/60 bg-background/95 shadow-[0_-6px_24px_rgba(0,0,0,0.05)] backdrop-blur-xl transition-transform duration-300 motion-reduce:transition-none [html[data-chrome-hidden]_&]:translate-y-full"
            style={{ paddingBottom: `calc(var(--sab) + 8px)` }}
        >
            <ul className="flex items-stretch justify-around px-2 pt-2">
                {NAV.map(({ icon: Icon, label, href, exact }) => (
                    <li key={href} className="min-w-0 flex-1">
                        <Link to={href} activeOptions={{ exact }} preload={false} className={TAB_ITEM_CLASS}>
                            <TabIcon>
                                <Icon className="h-[22px] w-[22px]" strokeWidth={1.9} />
                            </TabIcon>
                            {label}
                        </Link>
                    </li>
                ))}
                <li className="min-w-0 flex-1">
                    <CartComponent variant="tab" />
                </li>
                <li className="min-w-0 flex-1">
                    <Link to="/account" preload={false} className={TAB_ITEM_CLASS}>
                        <TabIcon>
                            <User className="h-[22px] w-[22px]" strokeWidth={1.9} />
                        </TabIcon>
                        Account
                    </Link>
                </li>
                <li className="min-w-0 flex-1">
                    <StoreMenuComp />
                </li>
            </ul>
        </nav>
    );
};

export default ButtonNav;
