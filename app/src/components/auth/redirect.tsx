import { Navigate, useLocation } from "@tanstack/react-router";

export function SignInRedirect(): React.ReactNode {
    const pathname = useLocation({ select: (l) => l.pathname });

    return (
        <>
            <Navigate to="/sign-in" search={{ redirect: pathname }} replace />
            <div className="flex items-center justify-center p-12 text-sm text-muted-foreground" role="status">
                Redirecting to sign in…
            </div>
        </>
    );
}