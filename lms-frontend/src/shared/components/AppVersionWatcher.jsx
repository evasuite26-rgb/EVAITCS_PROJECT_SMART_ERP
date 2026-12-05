import { useEffect, useRef, useState } from "react";

// Added by Srishti Nigam | 04-Dec-2026
// When a new build of the portal is deployed, tabs that are already open keep running the old JavaScript until
// they are reloaded (usually only after logout / login). This quietly compares the deployed index.html with the
// one this tab loaded and, if it changed, shows a small "Refresh" bar. It never reloads by itself, so nobody
// loses a half-filled form.
const CHECK_INTERVAL_MS = 2 * 60 * 1000;

const readAssetFingerprint = (html) => {
    const assets = [];
    const pattern = /(?:src|href)=["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/gi;
    let match;

    while ((match = pattern.exec(html)) !== null) {
        assets.push(match[1]);
    }

    return assets.sort().join("|");
};

export default function AppVersionWatcher() {
    const [updateAvailable, setUpdateAvailable] = useState(false);
    const baselineRef = useRef(null);

    useEffect(() => {
        let cancelled = false;

        const check = async () => {
            if (document.visibilityState !== "visible") return;

            try {
                const response = await fetch(
                    `${process.env.PUBLIC_URL || ""}/index.html`,
                    { cache: "no-store", credentials: "same-origin" }
                );

                if (!response.ok) return;

                const html = await response.text();
                const fingerprint = readAssetFingerprint(html);

                // Not a real index.html (e.g. a proxy error page): ignore.
                if (!fingerprint || cancelled) return;

                if (baselineRef.current === null) {
                    baselineRef.current = fingerprint;
                    return;
                }

                if (fingerprint !== baselineRef.current) {
                    setUpdateAvailable(true);
                }
            } catch (error) {
                // Offline or server restarting: try again on the next tick.
            }
        };

        check();

        const intervalId = window.setInterval(check, CHECK_INTERVAL_MS);
        document.addEventListener("visibilitychange", check);

        return () => {
            cancelled = true;
            window.clearInterval(intervalId);
            document.removeEventListener("visibilitychange", check);
        };
    }, []);

    if (!updateAvailable) return null;

    return (
        <div
            role="status"
            style={{
                position: "fixed",
                left: "50%",
                bottom: 20,
                transform: "translateX(-50%)",
                zIndex: 200000,
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "10px 16px",
                background: "#0f172a",
                color: "#ffffff",
                borderRadius: 12,
                boxShadow: "0 12px 28px rgba(15, 23, 42, 0.35)",
                fontSize: 14,
            }}
        >
            <span>A new version of the portal is available.</span>
            <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                    border: "none",
                    borderRadius: 8,
                    padding: "6px 14px",
                    background: "#2563eb",
                    color: "#ffffff",
                    fontWeight: 600,
                    cursor: "pointer",
                }}
            >
                Refresh
            </button>
            <button
                type="button"
                aria-label="Dismiss"
                onClick={() => setUpdateAvailable(false)}
                style={{
                    border: "none",
                    background: "transparent",
                    color: "#94a3b8",
                    fontSize: 18,
                    cursor: "pointer",
                }}
            >
                ×
            </button>
        </div>
    );
}
