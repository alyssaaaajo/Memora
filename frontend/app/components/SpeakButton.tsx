"use client";

import { Volume2 } from "lucide-react";
import {
  speakText,
  type VoiceGender,
} from "../../services/speechService";

import styles from "./speakButton.module.css";

interface SpeakButtonProps {
  text: string;
  voiceGender?: VoiceGender;
}

export default function SpeakButton({
  text,
  voiceGender = "female",
}: SpeakButtonProps) {
  const handleSpeak = (
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();

    try {
      speakText(text, voiceGender);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Unable to play speech."
      );
    }
  };

  return (
    <button
      type="button"
      className={styles.speakButton}
      onClick={handleSpeak}
      title="Listen to flashcard"
      aria-label="Listen to flashcard"
      disabled={!text.trim()}
    >
      <Volume2 size={22} />
    </button>
  );
}