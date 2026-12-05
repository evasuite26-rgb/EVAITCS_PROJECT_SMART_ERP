
import React, { useState } from "react";
import "../styles/student-policy.css";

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
        <div
            className="final-consent-overlay"
            role="presentation"
        >

            <div
                className="final-consent-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="final-consent-title"
            >

                <div className="final-consent-header">

                    <span className="policy-eyebrow">
                        FINAL APPLICATION REVIEW
                    </span>

                    <h2 id="final-consent-title">
                        Review & Confirm Your Consent
                    </h2>

                    <p>
                        Please inspect the exact policy versions applicable
                        to this application. Your agreement will be
                        permanently recorded with the relevant version
                        information.
                    </p>

                </div>

                <div className="final-consent-documents">

                 {policies.map((policy, index) => (
    <details
        name="final-policy-snapshot"
        open={index === 0}
        className="final-consent-document"
        key={policy.policyVersionId}
    >

                            <summary>
                                <div>
                                    <strong>{policy.title}</strong>

                                    <span>
                                        Version {policy.version}
                                    </span>
                                </div>

                                <span>View snapshot</span>
                            </summary>

                            <div className="final-consent-content">

                                <div>
                                    Effective: {
                                        new Date(
                                            policy.effectiveAt
                                        ).toLocaleDateString()
                                    }
                                </div>

                                <div>
                                    SHA-256: {policy.contentSha256}
                                </div>

                                <pre>
                                    {policy.content}
                                </pre>

                            </div>

                        </details>

                    ))}

                </div>

                <label className="final-consent-checkbox">

                    <input
                        type="checkbox"
                        checked={accepted}
                        onChange={event =>
                            setAccepted(event.target.checked)
                        }
                        disabled={loading}
                    />

                    <span>
                        I confirm that I have reviewed both documents,
                        understand the information provided, and agree
                        to the applicable Privacy Policy and Information
                        Security & Data Handling Policy.
                    </span>

                </label>

                <div className="final-consent-actions">

                    <button
                        type="button"
                        className="consent-cancel"
                        onClick={onClose}
                        disabled={loading}
                    >
                        Go Back
                    </button>

                    <button
                        type="button"
                        className="consent-confirm"
                        disabled={!accepted || loading}
                        onClick={onConfirm}
                    >
                        {loading
                            ? "Submitting..."
                            : "Agree & Submit Application"}
                    </button>

                </div>

                <p className="consent-audit-note">
                    Your acceptance will be associated with the displayed
                    policy versions, timestamps and available request
                    audit information.
                </p>

            </div>

        </div>
    );
}
