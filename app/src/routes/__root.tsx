import { HeadContent, Outlet, Scripts, createRootRouteWithContext, redirect, useLoaderData } from "@tanstack/react-router";
import { Toaster } from "sonner";
import { CartProvider } from "@/providers/cart-provider";
import { StoreProvider } from "@/providers/store-provider";
import { seo } from "@/utils/seo";
import NotFound from "@/components/generic/not-found";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { RealtimeProvider } from "@/providers/realtime-provider";
import appCss from "@/styles.css?url";
import { ThemeProvider } from "@/providers/theme-provider";
import type { QueryClient } from "@tanstack/react-query";
import { InvalidateProvider } from "@/providers/invalidate-provider";
import PageTransitionLoader from "@/components/generic/page-transition-loader";
import PWABadge from "@/PWAbadge";
import { AppSession } from "@/utils/session";
import { APP_URL } from "@/utils";
import { Analytics } from "@vercel/analytics/react";
import { useSettingsQuery } from "@/hooks/useGeneric";
import { lazy, Suspense } from "react";
import ImpersonationBanner from "@/components/impersonation-banner";
import { SafeAreaDebug } from "@/components/safe-area-debug";
import { authQueryOptions } from "@/hooks/useUser";

const PushPermission = lazy(() => import("@/components/push-permission"));

interface RouterContext extends AppSession {
    queryClient: QueryClient;
    config: Record<string, string>;
}

export const Route = createRootRouteWithContext<RouterContext>()({
    beforeLoad: async ({ context: { queryClient }, location }) => {
        if (process.env.MAINTENANCE_MODE === "true" && location.pathname !== "/maintenance") {
            throw redirect({ to: "/maintenance" });
        }
        const [session, settings] = await Promise.all([
            queryClient.ensureQueryData(authQueryOptions()),
            queryClient.ensureQueryData(useSettingsQuery()),
        ]);

        return { ...session, config: settings };
    },
    loader: async ({ context }) => {
        return {
            config: context.config ?? {},
        };
    },
    head: ({ loaderData }) => {
        const title = loaderData?.config?.shop_name ?? "";
        const description = loaderData?.config?.shop_description ?? "";

        return {
            meta: [
                { charSet: "utf-8" },
                { name: "mobile-web-app-capable", content: "yes" },
                { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
                ...seo({
                    title,
                    description,
                    url: APP_URL,
                    image: `${APP_URL}/brand.jpg`,
                }),
            ],
            links: [
                { rel: "stylesheet", href: appCss },
                { rel: "icon", href: "/favicon-32x32.png", type: "image/png" },
                { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
                { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
            ],
        };
    },
    errorComponent: (props) => {
        return (
            <RootDocument>
                <DefaultCatchBoundary {...props} />
            </RootDocument>
        );
    },
    notFoundComponent: () => <NotFound />,
    component: RootComponent,
});

function RootComponent() {
    return (
        <RootDocument>
            <PageTransitionLoader />
            <Outlet />
        </RootDocument>
    );
}

function RootDocument({ children }: { children: React.ReactNode }) {
    const loaderData = useLoaderData({ from: Route.id }) as any;
    const config = loaderData?.config ?? {};

    return (
        <html suppressHydrationWarning>
            <head>
                <HeadContent />
                <meta name="theme-color" content="#0f172a" />
                <meta name="mobile-web-app-capable" content="yes" />
                <meta name="apple-mobile-web-app-capable" content="yes" />
                <meta name="apple-mobile-web-app-status-bar-style" content="default" />
                <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
                <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
                <link rel="manifest" href="/manifest.webmanifest" />
                {import.meta.env.PROD && import.meta.env.VITE_CLARITY_ID && (
                    <script
                        dangerouslySetInnerHTML={{
                            __html: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(
                                import.meta.env.VITE_CLARITY_ID
                            )});`,
                        }}
                    />
                )}
                <script
                    dangerouslySetInnerHTML={{
                        __html: `
                        window.addEventListener('beforeinstallprompt', (e) => {
                            e.preventDefault();
                            window.deferredPrompt = e;
                            // Dispatch a custom event so React can "wake up" and see it
                            window.dispatchEvent(new CustomEvent('pwa-install-available'));
                        });
                        `,
                    }}
                />
            </head>
            <body className="min-h-screen">
                <ThemeProvider>
                    <StoreProvider config={config}>
                        <CartProvider>
                            <div className="relative">
                                <Suspense fallback={null}>
                                    <PushPermission />
                                </Suspense>
                                <RealtimeProvider url={`${import.meta.env.VITE_WS}/api/ws/`}>
                                    <InvalidateProvider>{children}</InvalidateProvider>
                                </RealtimeProvider>
                            </div>
                            <PWABadge />
                            <ImpersonationBanner />
                        </CartProvider>
                    </StoreProvider>
                </ThemeProvider>
                <Toaster
                    closeButton
                    richColors
                    duration={5000}
                    expand={false}
                    position="top-right"
                    toastOptions={{
                        style: {
                            marginTop: "var(--sat)",
                        },
                    }}
                />
                {import.meta.env.MODE !== "production" && <SafeAreaDebug />}
                {process.env.NODE_ENV === "production" && <Analytics />}
                <Scripts />
            </body>
        </html>
    );
}
