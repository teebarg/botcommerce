import { useState, lazy, Suspense } from "react";
import { useRouteContext, useNavigate, useRouter } from "@tanstack/react-router";
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "./generic/user-avatar";

const UserDropdownContent = lazy(() => import("./user-dropdown-content"));

export function UserDropdown() {
    const { isAuthenticated } = useRouteContext({ strict: false });
    const navigate = useNavigate();
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);

    if (!isAuthenticated) {
        // Warm up the sign-in route (and the Clerk SDK chunk) as soon as the user shows intent.
        const preloadSignIn = () => {
            void router.preloadRoute({ to: "/sign-in", search: { redirect: router.state.location.pathname } }).catch(() => {});
        };

        return (
            <Button
                onClick={() => navigate({ to: "/sign-in", search: { redirect: router.state.location.pathname } })}
                onPointerEnter={preloadSignIn}
                onFocus={preloadSignIn}
                onTouchStart={preloadSignIn}
                size="xxs"
            >
                Sign In
            </Button>
        );
    }

    return (
        <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
            <DropdownMenuTrigger asChild>
                <Button size="iconOnly">
                    <UserAvatar className="h-8 w-8" />
                </Button>
            </DropdownMenuTrigger>

            {isOpen && (
                <Suspense fallback={null}>
                    <UserDropdownContent />
                </Suspense>
            )}
        </DropdownMenu>
    );
}