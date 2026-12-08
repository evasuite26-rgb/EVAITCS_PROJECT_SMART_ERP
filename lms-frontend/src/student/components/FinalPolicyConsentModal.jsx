import React, { useMemo, useState } from "react";
import { parsePolicy, toTitle } from "../utils/policyFormat";
import "../styles/final-consent.css";

// Policy text rendered as readable sections (display only, stored text unchanged).
function PolicyText({ content }) {
    const sections = useMemo(() => parsePolicy(content), [content]);

    return (
        <div className="fc-text">
            {sections.map((s) => (
                <section className="fc-sec" key={s.key}>
                    {s.number && (
                        <h4>
                            <span>{s.number}</span>
                            {toTitle(s.title)}
                        </h4>
                    )}
                    {s.blocks.map((b, j) =>
                        b.type === "ul" ? (
                            <ul key={j}>
                                {b.items.map((it, k) => <li key={k}>{it}</li>)}
                            </ul>
                        ) : (
                            <p key={j}>{b.text}</p>
                        )
                    )}
                </section>
            ))}
        </div>
    );
}

const formatDate = (value) => {
    const d = new Date(value);
    return Number.isNaN(d.getTime())
        ? "—"
        : d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
};

export default function FinalPolicyConsentModal({
    policies,
    onConfirm,
    onClose,
    loading = false
}) {

    const [accepted, setAccepted] = useState(false);

    if (!policies || policies.length !== 2) {
        return null;
    }

    return (
        <div className="fc-overlay" role="presentation">

            <div
                className="fc-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="final-consent-title"
            >

                <div className="fc-header">
                    <div className="fc-header-icon">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 3l8 3v6c0 4.5-3.2 8.3-8 9-4.8-.7-8-4.5-8-9V6l8-3z" /><path d="M9 12l2 2 4-4" />
                        </svg>
                    </div>
                    <div>
                        <span className="fc-eyebrow">Final application review</span>
                        <h2 id="final-consent-title">Review &amp; Confirm Your Consent</h2>
                        <p>
                            Please check the policy versions below. Your agreement will be
                            permanently recorded along with the version details.
                        </p>
                    </div>
                </div>

                <div className="fc-docs">

                    {policies.map((policy, index) => (
                        <details
                            name="final-policy-snapshot"
                            open={index === 0}
                            className="fc-doc"
                            key={policy.policyVersionId}
                        >

                            <summary>
                                <span className="fc-doc-no">{index + 1}</span>
                                <div className="fc-doc-info">
                                    <strong>{policy.title}</strong>
                                    <span>Version {policy.version} · Effective {formatDate(policy.effectiveAt)}</span>
                                </div>
                                <span className="fc-doc-toggle" aria-hidden="true" />
                            </summary>

                            <div className="fc-doc-body">
                                <PolicyText content={policy.content} />
                            </div>

                        </details>
                    ))}

                </div>

                <label className={`fc-check ${loading ? "disabled" : ""}`}>
                    <input
                        type="checkbox"
                        checked={accepted}
                        onChange={event => setAccepted(event.target.checked)}
                        disabled={loading}
                    />
                    <span>
                        I confirm that I have reviewed both documents, understand the
                        information provided, and agree to the applicable Privacy Policy
                        and Information Security &amp; Data Handling Policy.
                    </span>
                </label>

                <div className="fc-actions">
                    <button
                        type="button"
                        className="fc-btn fc-btn-ghost"
                        onClick={onClose}
                        disabled={loading}
                    >
                        Go Back
                    </button>

                    <button
                        type="button"
                        className="fc-btn fc-btn-primary"
                        disabled={!accepted || loading}
                        onClick={onConfirm}
                    >
                        {loading ? "Submitting..." : "Agree & Submit Application"}
                    </button>
                </div>

                <p className="fc-note">
                    Your acceptance will be linked to the displayed policy versions,
                    timestamps and available request audit information.
                </p>

            </div>

        </div>
    );
}
