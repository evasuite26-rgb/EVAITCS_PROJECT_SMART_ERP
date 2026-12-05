import React, { useEffect, useRef, useState } from "react";

import StudentMyForm from "./StudentMyForm";
import studentPolicyService from "../services/studentPolicyService";
import "../styles/student-policy.css";

export default function StudentPolicyReviewPage() {

    const [policies, setPolicies] = useState([]);
    const [currentPolicyIndex, setCurrentPolicyIndex] = useState(0);
    const [applicationStarted, setApplicationStarted] = useState(false);
    const [savingPolicyId, setSavingPolicyId] = useState(null);
    const [saveError, setSaveError] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const policyHeaderRef = useRef(null);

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

                // Added by Shweta - 2026-12-04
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

                // Added by Shweta - 2026-12-04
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

    // Added by Shweta - 2026-12-04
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

    // Added by Shweta - 2026-12-04
    // First policy requires an explicit Next action.
    const handleNextPolicy = () => {

        if (!currentPolicy?.reviewed || currentPolicyIndex !== 0) {
            return;
        }

        setCurrentPolicyIndex(1);
    };

    // Added by Shweta - 2026-12-04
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

    if (loading) {
        return (
            <div className="policy-loading">
                Loading required policy documents...
            </div>
        );
    }

    if (error) {
        return (
            <div className="policy-error-page">
                <div className="policy-error-card">

                    <h2>Unable to continue</h2>

                    <p>{error}</p>

                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                    >
                        Try Again
                    </button>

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

    return (
        <div className="policy-entry-page">

            <div className="policy-entry-container">

                <div
                    className="policy-entry-header"
                    ref={policyHeaderRef}
                >

                    <span className="policy-eyebrow">
                        EVA IT CONSULTING SERVICES
                    </span>

                    <h1>Before You Begin</h1>

                    <p>
                        Please carefully read the following document.
                        Scroll through the complete policy and confirm
                        your review before continuing.
                    </p>

                    <div className="policy-progress">
                        Document {currentPolicyIndex + 1} of 2
                    </div>

                </div>

                <article className="policy-document-card">

                    <div className="policy-document-heading">

                        <div className="policy-number">
                            0{currentPolicyIndex + 1}
                        </div>

                        <div className="policy-document-info">

                            <h2>{currentPolicy.title}</h2>

                            <div className="policy-meta">

                                <span>
                                    Version {currentPolicy.version}
                                </span>

                                <span>
                                    Effective: {
                                        new Date(
                                            currentPolicy.effectiveAt
                                        ).toLocaleDateString()
                                    }
                                </span>

                            </div>

                        </div>

                    </div>

                    {/* Complete policy is permanently visible. */}
                    <div className="policy-document-content">

                        {currentPolicy.content}

                    </div>

                    <label className="policy-review-checkbox">

                        <input
                            type="checkbox"
                            checked={
                                currentPolicy?.reviewed === true ||
                                savingPolicyId === currentPolicy?.policyVersionId
                            }
                            disabled={
                                currentPolicy?.reviewed === true ||
                                savingPolicyId === currentPolicy?.policyVersionId
                            }
                            onChange={handlePolicyReview}
                        />

                        <span>
                            I confirm that I have read and reviewed the complete document:
                            {" "}
                            <strong>{currentPolicy?.title}</strong>
                        </span>

                    </label>

                    {saveError && (
                        <p className="policy-save-error">
                            {saveError}
                        </p>
                    )}

                </article>

                <div className="policy-entry-footer">

                    {currentPolicyIndex === 0 ? (

                        <>
                            <p>
                                You must review the Privacy Policy
                                before proceeding to the next document.
                            </p>

                            <button
                                type="button"
                                disabled={!currentPolicy?.reviewed}
                                onClick={handleNextPolicy}
                            >
                                Next: Information Security Policy →
                            </button>
                        </>

                    ) : (

                        <p>
                            After confirming that you have reviewed
                            this document, your application form
                            will open.
                        </p>

                    )}

                </div>

            </div>

        </div>
    );
}