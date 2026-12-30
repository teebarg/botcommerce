import { useEffect } from "react";
import { useOverlayTriggerState } from "react-stately";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Link, useLocation, useRouteContext } from "@tanstack/react-router";
import { cn } from "@/utils/cn";
import type React from "react";
import { CreditCard, Heart, Home, LayoutGrid, MenuIcon, User2, User as UserIcon } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserDropdown } from "@/components/user-dropdown";
import GetApp from "@/components/get-app";
import { TAB_ITEM_CLASS, TabIcon } from "./TabIcon";

interface NavLinkProp {
    href: string;
    title: string;
    icon?: React.ReactNode;
    className?: string;
}

const NavLink: React.FC<NavLinkProp> = ({ href = "", title, icon, className }) => {
    return (
        <div className={cn("flex items-center gap-2 text-sm", className)}>
            {icon}
            <Link to={href}>{title}</Link>
        </div>
    );
};

const StoreMenuComp: React.FC = () => {
    const location = useLocation();
    const pathname = location.pathname;
    const state = useOverlayTriggerState({});
    const { isAuthenticated, isAdmin } = useRouteContext({ strict: false });

    useEffect(() => {
        state.close();
    }, [pathname]);

    return (
        <Drawer open={state.isOpen} onOpenChange={state.setOpen}>
            <DrawerTrigger asChild>
                <button type="button" data-status={state.isOpen ? "active" : undefined} className={TAB_ITEM_CLASS}>
                    <TabIcon>
                        <MenuIcon className="h-[22px] w-[22px]" strokeWidth={1.9} />
                    </TabIcon>
                    More
                </button>
            </DrawerTrigger>
            <DrawerContent aria-describedby={undefined} className="drawer-safe">
                <DrawerHeader className="sr-only">
                    <DrawerTitle>Menu</DrawerTitle>
                </DrawerHeader>
                <div className="flex flex-col py-4 px-4 flex-1">
                    <div className="space-y-3">
                        <NavLink href="/" icon={<Home className="h-6 w-6" />} title="Home" />
                        <NavLink href="/account/profile" icon={<UserIcon className="h-6 w-6" />} title="Profile" />
                        <NavLink href="/collections" icon={<LayoutGrid className="h-6 w-6" />} title="Collections" />
                        <NavLink href="/checkout" icon={<CreditCard className="h-6 w-6" />} title="Checkout" />
                        {isAuthenticated && <NavLink href="/wishlist" icon={<Heart className="h-6 w-6" />} title="Favorites" />}
                        {isAdmin && <NavLink href="/admin" icon={<User2 className="h-6 w-6" />} title="Admin" />}
                    </div>

                    <Separator className="my-8" />

                    <div className="space-y-3">
                        <NavLink href="/about" title="About" />
                        <NavLink href="/contact-us" title="Contact Us" />
                        <NavLink href="/card" title="Business Card" />
                    </div>
                    <div className="mt-8">
                        <ThemeToggle />
                    </div>
                    <div className="mt-4 mb-2 block md:hidden">
                        <UserDropdown />
                    </div>
                    <GetApp className="mt-4 self-start" />
                </div>
            </DrawerContent>
        </Drawer>
    );
};

export default StoreMenuComp;
