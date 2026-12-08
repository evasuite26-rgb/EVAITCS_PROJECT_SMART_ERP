/*
 * StudentPolicyReviewPage
 * ----------------------------------------------------------------------
 * Policy acknowledgement step shown before the student application form.
 *
 * Redesigned by Srishti Nigam - 2026-12-07
 *  - Enterprise document-viewer layout (app bar, step tracker, contents rail,
 *    document viewer, sticky acknowledgement bar).
 *  - Policy text is parsed into sections for display only; the stored text
 *    and its SHA-256 are never modified, so the audit trail stays valid.
 *  - Business logic (API calls, ordering, resume, review save) is unchanged.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";

import StudentMyForm from "./StudentMyForm";
import studentPolicyService from "../services/studentPolicyService";
import evaLogo from "../../assets/eva logo.png";
import "../styles/student-policy.css";
import "../styles/student-policy-review.css";

/* ------------------------------------------------------------------ */
/* Policy text -> structured sections (stored text is NOT modified,    */
/* so the SHA-256 recorded for the audit trail stays valid).           */
/* Added by Srishti Nigam - 2026-12-07                                 */
/* ------------------------------------------------------------------ */
const HEADING_RE = /^(\d+)\.\s+(.+)$/;
const BULLET_RE = /^\s*[-•*]\s+(.*)$/;

function parsePolicy(content = "") {
    const lines = String(content).replace(/\r/g, "").split("\n");
    const sections = [];
    let current = null;
    let paragraph = [];
    let list = null;

    const ensure = () => {
        if (!current) {
            current = { key: "intro", number: null, title: "Overview", blocks: [] };
            sections.push(current);
        }
        return current;
    };
    const flushParagraph = () => {
        if (paragraph.length) {
            ensure().blocks.push({ type: "p", text: paragraph.join(" ") });
            paragraph = [];
        }
    };
    const flushList = () => {
        if (list) {
            ensure().blocks.push({ type: "ul", items: list });
            list = null;
        }
    };

    lines.forEach((raw) => {
        const line = raw.trim();

        if (!line) {
            flushParagraph();
            flushList();
            return;
        }

        const heading = line.match(HEADING_RE);
        if (heading && heading[2] === heading[2].toUpperCase()) {
            flushParagraph();
            flushList();
            current = {
                key: `s-${heading[1]}`,
                number: heading[1],
                title: heading[2],
                blocks: []
            };
            sections.push(current);
            return;
        }

        const bullet = raw.match(BULLET_RE);
        if (bullet) {
            flushParagraph();
            list = list || [];
            list.push(bullet[1].trim());
            return;
        }

        // Preamble lines (company name, title, version) are shown in the header already.
        if (!current) {
            return;
        }

        flushList();
        paragraph.push(line);
    });

    flushParagraph();
    flushList();

    // Fallback: no numbered headings found -> show whole text as plain paragraphs.
    if (!sections.length) {
        const blocks = String(content)
            .split(/\n{2,}/)
            .map((t) => t.trim())
            .filter(Boolean)
            .map((text) => ({ type: "p", text }));
        return [{ key: "all", number: null, title: "Document", blocks }];
    }

    return sections;
}

// Turns "INFORMATION WE MAY COLLECT" into "Information We May Collect" (display only).
const SMALL_WORDS = new Set(["and", "of", "the", "to", "for", "in", "on", "or", "a", "an", "at", "by"]);
const ACRONYMS = new Set(["EVA", "IT", "ID", "IP", "FAQ"]);
const toTitle = (text = "") =>
    text
        .split(" ")
        .map((w, i) => {
            if (ACRONYMS.has(w)) return w;
            const lower = w.toLowerCase();
            return i > 0 && SMALL_WORDS.has(lower)
                ? lower
                : lower.charAt(0).toUpperCase() + lower.slice(1);
        })
        .join(" ");

// Added by Srishti Nigam - 2026-12-07
// Small inline icons (no extra icon library needed).
const Icon = {
    shield: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3l8 3v6c0 4.5-3.2 8.3-8 9-4.8-.7-8-4.5-8-9V6l8-3z" /><path d="M9 12l2 2 4-4" />
        </svg>
    ),
    lock: (
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" />
        </svg>
    ),
    small: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" />
        </svg>
    )
};

export default function StudentPolicyReviewPage() {

    const [policies, setPolicies] = useState([]);
    const [currentPolicyIndex, setCurrentPolicyIndex] = useState(0);
    const [applicationStarted, setApplicationStarted] = useState(false);
    const [savingPolicyId, setSavingPolicyId] = useState(null);
    const [saveError, setSaveError] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Added by Srishti Nigam - 2026-12-07
    // Reading tracking (works with any scroll container)
    const [reachedEnd, setReachedEnd] = useState(false);

    const policyHeaderRef = useRef(null);
    const endRef = useRef(null);

    useEffect(() => {

        let mounted = true;

        const loadPolicies = async () => {

            try {

                setLoading(true);
                setError("");

                const response =
                    await studentPolicyService.getActivePolicies();

                if (!mounted) return;

                const data = response.data?.policies || response.data;

                if (!Array.isArray(data) || data.length !== 2) {
                    throw new Error(
                        "Both required policies are currently unavailable."
                    );
                }

                // Always display Privacy Policy before Information Security Policy.
                const orderedPolicies = [
                    data.find(p => p.policyCode === "PRIVACY_POLICY"),
                    data.find(
                        p => p.policyCode === "INFORMATION_SECURITY_POLICY"
                    )
                ];

                if (orderedPolicies.some(policy => !policy)) {
                    throw new Error(
                        "The required policy documents are incomplete."
                    );
                }

                setPolicies(orderedPolicies);

                // Resume from the first policy not yet reviewed.
                const nextUnreviewedIndex =
                    orderedPolicies.findIndex(policy => !policy.reviewed);

                if (nextUnreviewedIndex === -1) {
                    setApplicationStarted(true);
                } else {
                    setCurrentPolicyIndex(nextUnreviewedIndex);
                }

            } catch (err) {

                console.error("Policy loading failed:", err);

                setError(
                    err.response?.data?.detail ||
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load policy documents."
                );

            } finally {

                if (mounted) {
                    setLoading(false);
                }
            }
        };

        loadPolicies();

        return () => {
            mounted = false;
        };

    }, []);

    const currentPolicy = policies[currentPolicyIndex];

    // Added by Srishti Nigam - 2026-12-07
    // Structured sections and estimated reading time for the current policy.
    const sections = useMemo(
        () => parsePolicy(currentPolicy?.content),
        [currentPolicy?.content]
    );

    // Added by Srishti Nigam - 2026-12-07
    // Reset reading state whenever the document changes.
    useEffect(() => {
        setReachedEnd(false);
        setSaveError("");
    }, [currentPolicyIndex]);

    // Added by Srishti Nigam - 2026-12-07
    // Detect the end of the document (container-agnostic) to unlock confirmation.
    useEffect(() => {
        const node = endRef.current;
        if (!node || typeof IntersectionObserver === "undefined") {
            setReachedEnd(true);
            return undefined;
        }
        const observer = new IntersectionObserver(
            ([entry]) => { if (entry.isIntersecting) setReachedEnd(true); },
            { threshold: 0.1 }
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [currentPolicyIndex, sections.length, loading, applicationStarted]);

    const handlePolicyReview = async (event) => {

        if (!event.target.checked || !currentPolicy) {
            return;
        }

        if (currentPolicy.reviewed || savingPolicyId) {
            return;
        }

        const policyId = currentPolicy.policyVersionId;

        try {

            setSavingPolicyId(policyId);
            setSaveError("");

            await studentPolicyService.recordReview(
                currentPolicy.policyVersionId,
                currentPolicy.contentSha256
            );

            setPolicies(previous =>
                previous.map(policy =>
                    policy.policyVersionId === policyId
                        ? { ...policy, reviewed: true }
                        : policy
                )
            );

            // Second policy accepted: open the application.
            if (currentPolicyIndex === 1) {
                setApplicationStarted(true);
            }

        } catch (err) {

            console.error("Policy review save failed:", err);

            setSaveError(
                err.response?.data?.detail ||
                err.response?.data?.message ||
                "Unable to save your policy review. Please try again."
            );

        } finally {

            setSavingPolicyId(null);
        }
    };

    // First policy requires an explicit Next action.
    const handleNextPolicy = () => {

        if (!currentPolicy?.reviewed || currentPolicyIndex !== 0) {
            return;
        }

        setCurrentPolicyIndex(1);
    };

    // Scroll to the top after the next policy has rendered.
    useEffect(() => {

        if (currentPolicyIndex === 1) {

            requestAnimationFrame(() => {

                policyHeaderRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

            });
        }

    }, [currentPolicyIndex]);

    // Added by Srishti Nigam - 2026-12-07: loading, error and hand-off states
    if (loading) {
        return (
            <div className="pr-page">
                <div className="pr-state">
                    <div className="pr-state-card">
                        <div className="pr-spinner" />
                        <h2>Loading documents</h2>
                        <p>Preparing the required policy documents…</p>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="pr-page">
                <div className="pr-state">
                    <div className="pr-state-card">
                        <h2>Unable to continue</h2>
                        <p>{error}</p>
                        <button
                            type="button"
                            className="pr-btn"
                            onClick={() => window.location.reload()}
                        >
                            Try Again
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (applicationStarted) {
        return (
            <StudentMyForm
                initialPolicies={policies}
            />
        );
    }

    if (!currentPolicy) {
        return null;
    }

    // Added by Srishti Nigam - 2026-12-07
    // Derived UI state for the acknowledgement bar.
    const isSaving = savingPolicyId === currentPolicy.policyVersionId;
    const isReviewed = currentPolicy.reviewed === true;
    const canTick = reachedEnd && !isSaving && !isReviewed;
    const stateClass = isReviewed ? "done" : reachedEnd ? "ready" : "locked";

    return (
        <div className="pr-page">

            {/* Added by Srishti Nigam - 2026-12-07: top application bar */}
            <header className="pr-topbar">
                <div className="pr-topbar-inner">
                    <div className="pr-brand">
                        <img src={evaLogo} alt="EVA IT Consulting Services" />
                        <span className="pr-brand-divider" />
                        <div className="pr-brand-text">
                            <strong>EVA IT Consulting Services</strong>
                            <span>Applicant onboarding</span>
                        </div>
                    </div>
                    <div className="pr-topbar-right">
                        <span className="pr-badge neutral">{Icon.small} Secure portal</span>
                        <span className="pr-badge">Step {currentPolicyIndex + 1} of 2</span>
                    </div>
                </div>
            </header>

            <main className="pr-wrap">

                {/* Compact page heading */}
                <div className="pr-pagehead" ref={policyHeaderRef}>
                    <h1>Policy Acknowledgement</h1>
                    <p>Read both policies to the end and confirm to continue to your application.</p>
                </div>

                {/* Added by Srishti Nigam - 2026-12-07: step tracker */}
                <div className="pr-tracker" aria-label="Progress">
                    {policies.map((p, i) => (
                        <div
                            key={p.policyVersionId}
                            className={`pr-track-step ${p.reviewed ? "done" : i === currentPolicyIndex ? "active" : ""}`}
                        >
                            <div className="pr-track-no">{p.reviewed ? "✓" : i + 1}</div>
                            <span className="pr-track-name">{p.title}</span>
                        </div>
                    ))}
                </div>

                <div className="pr-layout">

                    {/* Added by Srishti Nigam - 2026-12-07: document viewer */}
                    <article className="pr-doc">

                        <div className="pr-doc-head">
                            <div className="pr-doc-title">
                                <div className="pr-doc-icon">
                                    {currentPolicyIndex === 0 ? Icon.shield : Icon.lock}
                                </div>
                                <div>
                                    <small>Document {currentPolicyIndex + 1} of 2</small>
                                    <h2>{currentPolicy.title}</h2>
                                </div>
                            </div>
                            <span className={`pr-status ${isReviewed ? "ok" : ""}`}>
                                {isReviewed ? "✓ Reviewed" : "Review required"}
                            </span>
                        </div>

                        <div className="pr-body">
                            <div className="pr-body-inner">
                                {sections.map((s, i) => (
                                    <section
                                        key={s.key}
                                        id={`pr-${currentPolicyIndex}-${s.key}`}
                                        data-idx={i}
                                        className={`pr-section${/CONTACT/.test(s.title) ? " pr-section-contact" : ""}`}
                                    >
                                        {s.number && (
                                            <h3 className="pr-sec-title">
                                                <span className="pr-sec-no">{s.number}</span>
                                                {toTitle(s.title)}
                                            </h3>
                                        )}
                                        {s.blocks.map((b, j) =>
                                            b.type === "ul" ? (
                                                <ul
                                                    className={`pr-list${b.items.length >= 4 && b.items.every(it => it.length < 80) ? " pr-list-grid" : ""}`}
                                                    key={j}
                                                >
                                                    {b.items.map((it, k) => <li key={k}>{it}</li>)}
                                                </ul>
                                            ) : (
                                                <p key={j} className={i === 0 && j === 0 ? "pr-lead" : ""}>{b.text}</p>
                                            )
                                        )}
                                    </section>
                                ))}

                                <div className="pr-end" ref={endRef}>End of policy</div>
                            </div>
                        </div>

                        {/* Added by Srishti Nigam - 2026-12-07: sticky acknowledgement bar */}
                        <div className={`pr-accept ${stateClass}`}>

                            <p className="pr-hint">
                                {isReviewed
                                    ? "✓ You have reviewed this document."
                                    : reachedEnd
                                        ? "✓ You have reached the end of the policy. You can now confirm."
                                        : "↓ Scroll to the end of the policy to enable confirmation."}
                            </p>

                            <div className="pr-accept-row">
                                <label className={`pr-check ${canTick || isReviewed ? "" : "disabled"}`}>
                                    <input
                                        type="checkbox"
                                        checked={isReviewed || isSaving}
                                        disabled={!canTick}
                                        onChange={handlePolicyReview}
                                    />
                                    <span>
                                        I confirm that I have read and reviewed the complete document:{" "}
                                        <strong>{currentPolicy.title}</strong>
                                        {isSaving && " (saving…)"}
                                    </span>
                                </label>

                                {currentPolicyIndex === 0 && (
                                    <button
                                        type="button"
                                        className="pr-btn"
                                        disabled={!isReviewed}
                                        onClick={handleNextPolicy}
                                    >
                                        Next: Information Security Policy →
                                    </button>
                                )}
                            </div>

                            {saveError && <p className="pr-error">{saveError}</p>}

                            <p className="pr-audit">
                                {currentPolicyIndex === 0
                                    ? "You must review the Privacy Policy before proceeding to the next document. "
                                    : "After you confirm this document, your application form will open. "}
                                Your acknowledgement is recorded with the document version and a timestamp.
                            </p>

                        </div>

                    </article>

                </div>
            </main>
        </div>
    );
}
