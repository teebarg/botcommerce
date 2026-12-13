import { useEffect, useState } from "react";

/** Height of the on-screen keyboard overlapping the page, for as long as `node` is mounted. */
export function useKeyboardInset(node: HTMLElement | null) {
    const [inset, setInset] = useState(0);

    useEffect(() => {
        const viewport = window.visualViewport;
        if (!node || !viewport) return;

        const update = () => {
            const covered = document.documentElement.clientHeight - viewport.height - viewport.offsetTop;
            // Ignore browser toolbar changes and pinch zoom.
            setInset(viewport.scale <= 1.01 && covered > 60 ? Math.round(covered) : 0);
        };

        update();
        viewport.addEventListener("resize", update);
        viewport.addEventListener("scroll", update);
        return () => {
            viewport.removeEventListener("resize", update);
            viewport.removeEventListener("scroll", update);
            setInset(0);
        };
    }, [node]);

    // Once the drawer has resized, keep the focused field visible.
    useEffect(() => {
        const active = document.activeElement;
        if (inset && node && active && node.contains(active)) active.scrollIntoView({ block: "nearest" });
    }, [inset, node]);

    return inset;
}
