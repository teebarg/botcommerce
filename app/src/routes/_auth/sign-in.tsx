import { ClerkLoading, ClerkProvider, SignIn } from "@clerk/tanstack-react-start";
import { createFileRoute, useSearch } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/sign-in")({
    validateSearch: (search) => ({
        redirect: (search.redirect as string) || "/",
    }),
    component: RouteComponent,
});

function SignInSkeleton() {
    return (
        <div className="w-full max-w-[400px] animate-pulse rounded-xl border border-border bg-card p-8" aria-hidden="true">
            <div className="mx-auto mb-3 h-6 w-40 rounded bg-muted" />
            <div className="mx-auto mb-8 h-4 w-56 rounded bg-muted" />
            <div className="mb-3 h-10 w-full rounded-md bg-muted" />
            <div className="mb-6 h-10 w-full rounded-md bg-muted" />
            <div className="mb-3 h-4 w-20 rounded bg-muted" />
            <div className="mb-6 h-10 w-full rounded-md bg-muted" />
            <div className="h-10 w-full rounded-md bg-muted" />
        </div>
    );
}

function RouteComponent() {
    const { redirect } = useSearch({ from: "/_auth/sign-in" });
    return (
        <ClerkProvider>
            <div className="flex justify-center p-6">
                <ClerkLoading>
                    <SignInSkeleton />
                </ClerkLoading>
                <SignIn routing="hash" forceRedirectUrl={`/auth/callback?redirect=${redirect || "/"}`} />
            </div>
        </ClerkProvider>
    );
}
