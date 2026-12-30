import { RectangleVertical, ShareIcon, X } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/utils/cn";

const STORAGE_KEY = "ios-install-banner-count";
const DISMISSED_KEY = "ios-install-banner-dismissed";
const MAX_VIEWS = 5;

function isInStandaloneMode() {
    return "standalone" in window.navigator && (window.navigator as any).standalone;
}

/**
 * Install pill. Renders nothing unless the browser offered an install prompt and the app
 * is not already installed. Safe to mount in more than one place (it only holds local state).
 */
const GetApp: React.FC<{ className?: string }> = ({ className }) => {
    const [isStandalone, setIsStandalone] = useState<boolean>(false);
    const [installPrompt, setInstallPrompt] = useState<any>(null);

    useEffect(() => {
        setIsStandalone(window.matchMedia("(display-mode: standalone)").matches);

        if ((window as any).deferredPrompt) {
            setInstallPrompt((window as any).deferredPrompt);
        }

        const handler = (e: any) => {
            e.preventDefault();
            setInstallPrompt(e);
        };
        const manualHandler = () => {
            setInstallPrompt((window as any).deferredPrompt);
        };

        window.addEventListener("beforeinstallprompt", handler);
        window.addEventListener("pwa-install-available", manualHandler);
        return () => {
            window.removeEventListener("beforeinstallprompt", handler);
            window.removeEventListener("pwa-install-available", manualHandler);
        };
    }, []);

    const handleInstallClick = async () => {
        const prompt = installPrompt || (window as any).deferredPrompt;
        if (!prompt) return;

        prompt.prompt();
        const { outcome } = await prompt.userChoice;
        if (outcome === "accepted") {
            setInstallPrompt(null);
            (window as any).deferredPrompt = null;
        }
    };

    if (isStandalone || !installPrompt) return null;

    return (
        <button
            type="button"
            onClick={handleInstallClick}
            className={cn(
                "flex items-center gap-1.5 cursor-pointer bg-orange-100 hover:bg-orange-200 text-orange-500 transition-colors rounded-full px-3 py-1.5",
                className
            )}
        >
            <RectangleVertical size={16} />
            <span className="text-sm font-medium">Get App</span>
        </button>
    );
};

/**
 * Offline notice + iOS "Add to Home Screen" hint. Mount exactly once (store layout shell).
 */
export const AppStatusBanners: React.FC = () => {
    const [isOffline, setIsOffline] = useState(false);
    const [showIosBanner, setShowIosBanner] = useState(false);

    useEffect(() => {
        const onOnline = () => setIsOffline(false);
        const onOffline = () => setIsOffline(true);
        setIsOffline(!navigator.onLine);
        window.addEventListener("online", onOnline);
        window.addEventListener("offline", onOffline);

        // Evaluate iOS inside the effect: reading it from state here would always see the first render's `false`.
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
        if (isIOS && !isInStandaloneMode() && !window.matchMedia("(display-mode: standalone)").matches) {
            const dismissed = localStorage.getItem(DISMISSED_KEY) === "true";
            const count = Number(localStorage.getItem(STORAGE_KEY) || "0");

            if (!dismissed && count < MAX_VIEWS) {
                setShowIosBanner(true);
                localStorage.setItem(STORAGE_KEY, String(count + 1));
            }
        }

        return () => {
            window.removeEventListener("online", onOnline);
            window.removeEventListener("offline", onOffline);
        };
    }, []);

    const handleClose = () => {
        setShowIosBanner(false);
        localStorage.setItem(DISMISSED_KEY, "true");
    };

    if (isOffline) {
        return (
            <div
                role="status"
                aria-live="polite"
                style={{ paddingTop: "calc(var(--sat) + 0.25rem)" }}
                className="fixed top-0 left-0 w-full bg-destructive text-destructive-foreground pb-1 text-center text-xs font-medium z-[200]"
            >
                No internet connection. Using offline mode.
            </div>
        );
    }

    if (!showIosBanner) return null;

    return (
        <div className="fixed inset-x-4 top-[calc(var(--nav-height,4rem)+0.5rem)] z-70 rounded-2xl bg-card text-card-foreground shadow-xl border border-border overflow-hidden">
            <div className="h-1 w-full bg-gradient-action" />
            <div className="p-4">
                <div className="flex items-start gap-3">
                    <div className="shrink-0 w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <RectangleVertical className="text-primary" size={20} />
                    </div>

                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground">Add to Home Screen</p>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                            Tap <ShareIcon className="inline-block mx-0.5 align-text-bottom" /> in your browser, then{" "}
                            <span className="font-medium text-foreground">Add to Home Screen</span>.
                        </p>
                        <div className="flex gap-2 mt-3">
                            <button
                                type="button"
                                onClick={() => setShowIosBanner(false)}
                                className="text-xs text-primary font-medium px-3 py-2 rounded-lg bg-primary/10 hover:bg-primary/20 transition-colors"
                            >
                                Later
                            </button>
                            <button
                                type="button"
                                onClick={handleClose}
                                className="text-xs text-muted-foreground font-medium px-3 py-2 rounded-lg bg-muted hover:bg-muted/70 transition-colors"
                            >
                                Don't show again
                            </button>
                        </div>
                    </div>
                    <button
                        type="button"
                        aria-label="Close"
                        onClick={handleClose}
                        className="shrink-0 p-1 text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GetApp;
