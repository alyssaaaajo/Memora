"use client";

import { useState } from "react";
import {
  Sparkles,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import { explainFlashcard } from "../../services/aiService";
import styles from "./aiExplanation.module.css";

interface AIExplanationProps {
  term: string;
  definition: string;
}

export default function AIExplanation({
  term,
  definition,
}: AIExplanationProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [explanation, setExplanation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateExplanation = async () => {
    if (loading) return;

    setLoading(true);
    setError("");
    setExplanation("");

    try {
      const result = await explainFlashcard(term, definition);
      setExplanation(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate an explanation."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    setIsOpen(true);

    if (!explanation && !loading && !error) {
      void generateExplanation();
    }
  };

  return (
    <div className={styles.container}>
      <button
        type="button"
        className={styles.toggleButton}
        onClick={handleToggle}
        aria-expanded={isOpen}
      >
        <span className={styles.buttonContent}>
          <Sparkles size={20} />

          {isOpen
            ? "Hide AI Explanation"
            : "Explain with AI"}
        </span>

        {isOpen ? (
          <ChevronUp size={20} />
        ) : (
          <ChevronDown size={20} />
        )}
      </button>

      {isOpen && (
        <div
          className={styles.panel}
          aria-busy={loading}
        >
          <div className={styles.panelHeader}>
            <div className={styles.tutorTitle}>
              <Sparkles size={20} />
              <span>Memora AI Tutor</span>
            </div>

            <span className={styles.poweredBy}>
              Powered by Gemini
            </span>
          </div>

          {loading && (
            <div
              className={styles.loadingContainer}
              role="status"
            >
              <LoaderCircle
                size={30}
                className={styles.spinner}
              />

              <p>Generating your explanation...</p>

              <span>
                Making this flashcard easier to understand.
              </span>
            </div>
          )}

          {error && (
            <div className={styles.errorContainer}>
              <p role="alert">{error}</p>

              <button
                type="button"
                className={styles.retryButton}
                onClick={generateExplanation}
                disabled={loading}
              >
                <RefreshCw size={15} />
                Try Again
              </button>
            </div>
          )}

          {explanation && !loading && (
            <div className={styles.explanation}>
              {explanation}
            </div>
          )}

          <div className={styles.disclaimer}>
            AI-generated explanations may contain
            inaccuracies. Always verify important
            information with your study materials.
          </div>
        </div>
      )}
    </div>
  );
}