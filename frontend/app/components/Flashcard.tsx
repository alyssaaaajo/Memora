
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { Music2 } from "lucide-react";

// TTS INTEGRATION
import SpeakButton from "./SpeakButton";
import {
  speakText,
  stopSpeech,
} from "../../services/speechService";

export default function FlashcardPage() {
  const { id } = useParams();
  const setId = id as string;

  const [cards, setCards] = useState<any[]>([]);
  const [setName, setSetName] = useState("");
  const [current, setCurrent] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);

  // TTS: Automatic reading mode
  const [autoRead, setAutoRead] = useState(false);

  /** Fetch cards from backend API */
  const fetchCards = async () => {
    const res = await fetch(
      `http://localhost:5261/api/flashcardsets/${setId}/cards`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      }
    );

    if (!res.ok) {
      console.error("Failed to fetch cards");
      return;
    }

    const data = await res.json();

    const normalized = data.map((c: any) => ({
      id: c.cardId || c.id,
      term: c.term,
      definition: c.definition,
    }));

    setCards(normalized);
    setLoading(false);
  };

  /** Fetch set info */
  const fetchSetInfo = async () => {
    const res = await fetch(
      `http://localhost:5261/api/flashcardsets/${setId}`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      }
    );

    if (!res.ok) {
      console.error("Failed to fetch set info");
      return;
    }

    const data = await res.json();
    setSetName(data.name || data.title || "Flashcards");
  };

  useEffect(() => {
    fetchCards();
    fetchSetInfo();

    // TTS: Stop audio when leaving the page
    return () => {
      stopSpeech();
    };
  }, []);

  const nextCard = () => {
    stopSpeech();

    setFlipped(false);
    setCurrent((prev) =>
      prev + 1 < cards.length ? prev + 1 : 0
    );
  };

  const prevCard = () => {
    stopSpeech();

    setFlipped(false);
    setCurrent((prev) =>
      prev - 1 >= 0 ? prev - 1 : cards.length - 1
    );
  };

  const shuffleCards = () => {
    stopSpeech();

    setFlipped(false);
    setCurrent(0);
    setCards([...cards].sort(() => Math.random() - 0.5));
  };

  // TTS: Stop audio when flipping the flashcard
  const handleFlip = () => {
    stopSpeech();
    setFlipped((prev) => !prev);
  };

  /** SWIPE HANDLER */
  let touchStartX = 0;

  const handleTouchStart = (e: any) => {
    touchStartX = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: any) => {
    const dist = e.changedTouches[0].clientX - touchStartX;

    if (dist > 50) prevCard();
    if (dist < -50) nextCard();
  };

  // TTS: Automatically read the visible flashcard
  useEffect(() => {
    if (!autoRead || loading || cards.length === 0) {
      return;
    }

    const card = cards[current];

    if (!card) return;

    const text = flipped
      ? card.term
      : card.definition;

    try {
      speakText(text);
    } catch (error) {
      console.error("Auto Read failed:", error);
      setAutoRead(false);
    }

    return () => {
      stopSpeech();
    };
  }, [autoRead, current, flipped, cards, loading]);

  // TTS: Select reading mode
  const changeReadingMode = (enabled: boolean) => {
    if (autoRead === enabled) return;

    stopSpeech();
    setAutoRead(enabled);
  };

  if (loading) return <p>Loading flashcards...</p>;

  if (cards.length === 0)
    return <p>No flashcards available.</p>;

  const currentCard = cards[current];
  const progress = ((current + 1) / cards.length) * 100;

  return (
    <div
      style={pageWrapper}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <h2 style={title}>{setName}</h2>

      {/* TTS: BUBBLE TOGGLE */}
      <div style={autoReadContainer}>
        <div
          style={bubbleToggle}
          role="group"
          aria-label="Reading mode"
        >
          {/* Animated sliding bubble */}
          <motion.div
            aria-hidden="true"
            style={activeBubble}
            animate={{
              x: autoRead ? 112 : 0,
            }}
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 30,
            }}
          />

          {/* Silent Mode */}
          <button
            type="button"
            aria-pressed={!autoRead}
            onClick={() => changeReadingMode(false)}
            style={{
              ...bubbleButton,
              color: !autoRead
                ? "#ffffff"
                : "#9e7496",
            }}
            title="Disable automatic reading"
          >
            Silent
          </button>

          {/* Auto Read Mode */}
          <button
            type="button"
            aria-pressed={autoRead}
            onClick={() => changeReadingMode(true)}
            style={{
              ...bubbleButton,
              color: autoRead
                ? "#ffffff"
                : "#9e7496",
            }}
            title="Enable automatic reading"
          >
            Auto Read
            <Music2 size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div style={progressBarContainer}>
        <div
          style={{
            ...progressBarFill,
            width: `${progress}%`,
          }}
        />
      </div>

      <p style={{ fontSize: 14, marginTop: 5 }}>
        {current + 1} / {cards.length}
      </p>

      {/* FLASHCARD CONTAINER */}
      <div style={flashcardContainer}>

        {/* FLASHCARD */}
        <motion.div
          style={flashcard}
          onClick={handleFlip}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.4 }}
        >
          {!flipped ? (
            <div style={front}>
              <strong style={cardText}>
                {currentCard.definition}
              </strong>
            </div>
          ) : (
            <div style={back}>
              <strong style={cardText}>
                {currentCard.term}
              </strong>
            </div>
          )}
        </motion.div>

        {/* TTS: MANUAL SPEAKER BUTTON */}
        <div style={speakerPosition}>
          <SpeakButton
            text={
              flipped
                ? currentCard.term
                : currentCard.definition
            }
          />
        </div>

      </div>

      {/* CONTROLS */}
      <div style={buttonRow}>
        <button style={btn} onClick={prevCard}>
          ⟵ Previous
        </button>

        <button style={btn} onClick={shuffleCards}>
          🔀 Shuffle
        </button>

        <button style={btn} onClick={nextCard}>
          Next ⟶
        </button>
      </div>
    </div>
  );
}

/* ===================== */
/*        STYLES         */
/* ===================== */

const pageWrapper = {
  display: "flex",
  flexDirection: "column" as const,
  alignItems: "center",
  paddingTop: 40,
};

const title = {
  marginBottom: 20,
  fontSize: 26,
  fontWeight: 700,
};

// Flashcard and speaker container
const flashcardContainer = {
  position: "relative" as const,
  marginTop: 20,
};

// Manual speaker button position
const speakerPosition = {
  position: "absolute" as const,
  top: 16,
  right: 16,
  zIndex: 10,
};

const flashcard = {
  width: 700,
  height: 400,
  backgroundColor: "white",
  borderRadius: 16,
  boxShadow: "0px 6px 16px rgba(0,0,0,0.15)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  cursor: "pointer",
  transformStyle: "preserve-3d" as const,
  position: "relative" as const,
};

const cardText = {
  fontSize: 30,
  textAlign: "center" as const,
  lineHeight: 1.3,
};

const front = {
  backfaceVisibility: "hidden" as const,
  position: "absolute" as const,
  padding: 60,
};

const back = {
  backfaceVisibility: "hidden" as const,
  transform: "rotateY(180deg)",
  position: "absolute" as const,
  padding: 30,
};

const buttonRow = {
  display: "flex",
  gap: 15,
  marginTop: 30,
};

const btn = {
  padding: "12px 22px",
  background: "#4A1942",
  color: "white",
  border: "none",
  borderRadius: 10,
  cursor: "pointer",
  fontSize: 15,
  fontWeight: 600,
};

/* Progress Bar */

const progressBarContainer = {
  width: "80%",
  height: 10,
  background: "#eee",
  borderRadius: 5,
  overflow: "hidden",
  marginTop: 10,
};

const progressBarFill = {
  height: "100%",
  background: "#4A1942",
  transition: "0.3s",
};

/* ===================== */
/* TTS: BUBBLE TOGGLE    */
/* ===================== */

// Positions the toggle above the progress bar
const autoReadContainer = {
  width: "80%",
  display: "flex",
  justifyContent: "flex-end",
  marginBottom: 12,
};

// Outer light pink capsule
const bubbleToggle = {
  position: "relative" as const,
  display: "inline-flex",
  alignItems: "center",
  padding: 5,
  backgroundColor: "#faeaf6",
  borderRadius: 50,
  isolation: "isolate" as const,
};

// Animated purple bubble
const activeBubble = {
  position: "absolute" as const,
  top: 5,
  bottom: 5,
  left: 5,
  width: 112,
  backgroundColor: "#b47bad",
  borderRadius: 50,
  zIndex: 0,
  pointerEvents: "none" as const,
};

// Silent and Auto Read buttons
const bubbleButton = {
  position: "relative" as const,
  zIndex: 1,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 5,
  width: 112,
  height: 38,
  padding: 0,
  backgroundColor: "transparent",
  border: "none",
  borderRadius: 50,
  cursor: "pointer",
  fontSize: 14,
  fontWeight: 600,
  fontFamily: "inherit",
  whiteSpace: "nowrap" as const,
  transition: "color 0.2s ease",
};
