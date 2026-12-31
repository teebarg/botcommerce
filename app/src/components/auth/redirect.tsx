import { Navigate, useLocation } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { trackCollections } from "@/lib/analytics";

export function SignInRedirect(): React.ReactNode {
    const currentPath = useLocation({ select: (l) => l.pathname });
    const [target] = useState(currentPath);

    useEffect(() => {
        if (target === "/checkout") trackCollections("col_signin_wall");
    }, [target]);

    return (
        <>
            <Navigate to="/sign-in" search={{ redirect: target }} replace />
            <div className="flex items-center justify-center p-12 text-sm text-muted-foreground" role="status">
                Redirecting to sign in…
            </div>
        </>
    );
}
