"use client";

import { useEffect, useRef, useState } from "react";
import {
  SlidersHorizontal,
  AudioLines,
  Check,
} from "lucide-react";

import {
  getPreferredVoice,
  isSpeechSupported,
  type VoiceGender,
} from "../../services/speechService";

import styles from "./voiceSettings.module.css";

interface VoiceSettingsProps {
  voiceGender: VoiceGender;
  onVoiceChange: (gender: VoiceGender) => void;
}

export default function VoiceSettings({
  voiceGender,
  onVoiceChange,
}: VoiceSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);

  const [available, setAvailable] = useState({
    female: false,
    male: false,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Detect available browser voices
  useEffect(() => {
    if (!isSpeechSupported()) return;

    const loadVoices = () => {
      setAvailable({
        female: Boolean(getPreferredVoice("female")),
        male: Boolean(getPreferredVoice("male")),
      });
    };

    loadVoices();

    window.speechSynthesis.addEventListener(
      "voiceschanged",
      loadVoices
    );

    return () => {
      window.speechSynthesis.removeEventListener(
        "voiceschanged",
        loadVoices
      );
    };
  }, []);

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(
          event.target as Node
        )
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutsideClick
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [isOpen]);

  const options: {
    value: VoiceGender;
    label: string;
  }[] = [
    { value: "female", label: "Female voice" },
    { value: "male", label: "Male voice" },
  ];

  return (
    <div
      className={styles.container}
      ref={containerRef}
    >
      {/* SETTINGS BUTTON */}
      <button
        ref={buttonRef}
        type="button"
        className={`${styles.settingsButton} ${
          isOpen ? styles.activeButton : ""
        }`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Voice settings"
        aria-expanded={isOpen}
        title="Voice settings"
      >
        <SlidersHorizontal size={21} />
      </button>

      {/* SETTINGS POPOVER */}
      {isOpen && (
        <div
          className={styles.popover}
          role="group"
          aria-label="Voice settings"
        >
          <div className={styles.header}>
            <AudioLines size={19} />
            <span>Voice settings</span>
          </div>

          <div className={styles.divider} />

          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={
                voiceGender === option.value
              }
              className={`${styles.voiceOption} ${
                voiceGender === option.value
                  ? styles.selected
                  : ""
              }`}
              onClick={() =>
                onVoiceChange(option.value)
              }
            >
              <span className={styles.radioCircle}>
                {voiceGender === option.value && (
                  <Check size={12} />
                )}
              </span>

              <span className={styles.optionLabel}>
                {option.label}

                {!available[option.value] && (
                  <small>
                    Default voice fallback
                  </small>
                )}
              </span>
            </button>
          ))}

          <p className={styles.description}>
            Applies to manual and automatic reading.
          </p>
        </div>
      )}
    </div>
  );
}