import { Navigate, useLocation } from "@tanstack/react-router";
import { useState } from "react";

export function SignInRedirect(): React.ReactNode {
    const currentPath = useLocation({ select: (l) => l.pathname });
    const [target] = useState(currentPath);

    return (
        <>
            <Navigate to="/sign-in" search={{ redirect: target }} replace />
            <div className="flex items-center justify-center p-12 text-sm text-muted-foreground" role="status">
                Redirecting to sign in…
            </div>
        </>
    );
}