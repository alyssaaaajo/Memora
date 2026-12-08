"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { auth } from "../../initializeFirebase";
import AIExplanation from "./AIExplanation";

interface Flashcard {
  id: string;
  term: string;
  definition: string;
}

export default function FlashcardPage() {
  const { id } = useParams();
  const setId = id as string;

  const [cards, setCards] = useState<Flashcard[]>([]);
  const [setName, setSetName] = useState("");
  const [current, setCurrent] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [studyVersion, setStudyVersion] = useState(0);

  const touchStartX = useRef(0);

  /** Fetch flashcards and set information */
  useEffect(() => {
    const controller = new AbortController();

    const fetchFlashcards = async () => {
      setLoading(true);
      setError("");
      setCurrent(0);
      setFlipped(false);
      setCards([]);

      try {
        await auth.authStateReady();

        const user = auth.currentUser;

        if (!user) {
          throw new Error("Please log in first.");
        }

        const token = await user.getIdToken();

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [cardsResponse, setResponse] =
          await Promise.all([
            fetch(
              `http://localhost:5261/api/flashcardsets/${setId}/cards`,
              {
                headers,
                signal: controller.signal,
              }
            ),
            fetch(
              `http://localhost:5261/api/flashcardsets/${setId}`,
              {
                headers,
                signal: controller.signal,
              }
            ),
          ]);

        if (!cardsResponse.ok) {
          throw new Error("Failed to fetch flashcards.");
        }

        const data = await cardsResponse.json();

        const normalized = data.map(
          (c: {
            cardId?: string;
            id?: string;
            term: string;
            definition: string;
          }) => ({
            id: c.cardId || c.id || "",
            term: c.term,
            definition: c.definition,
          })
        );

        if (controller.signal.aborted) return;

        setCards(normalized);

        if (setResponse.ok) {
          const setData = await setResponse.json();

          if (controller.signal.aborted) return;

          setSetName(
            setData.name ||
              setData.title ||
              "Flashcards"
          );
        } else {
          setSetName("Flashcards");
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load flashcards."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchFlashcards();

    return () => {
      controller.abort();
    };
  }, [setId]);

  /** Navigate to next card */
  const nextCard = () => {
    setFlipped(false);

    setCurrent((prev) =>
      prev + 1 < cards.length ? prev + 1 : 0
    );
  };

  /** Navigate to previous card */
  const prevCard = () => {
    setFlipped(false);

    setCurrent((prev) =>
      prev - 1 >= 0 ? prev - 1 : cards.length - 1
    );
  };

  /** Shuffle cards */
  const shuffleCards = () => {
    setFlipped(false);
    setCurrent(0);

    const shuffled = [...cards];

    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [shuffled[i], shuffled[j]] = [
        shuffled[j],
        shuffled[i],
      ];
    }

    setCards(shuffled);

    // Reset AI explanation after shuffling
    setStudyVersion((prev) => prev + 1);
  };

  /** Swipe handlers */
  const handleTouchStart = (
    e: React.TouchEvent<HTMLDivElement>
  ) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (
    e: React.TouchEvent<HTMLDivElement>
  ) => {
    const dist =
      e.changedTouches[0].clientX -
      touchStartX.current;

    if (dist > 50) prevCard();
    if (dist < -50) nextCard();
  };

  if (loading) {
    return <p>Loading flashcards...</p>;
  }

  if (error) {
    return <p style={{ color: "red" }}>{error}</p>;
  }

  if (cards.length === 0) {
    return <p>No flashcards available.</p>;
  }

  const currentCard = cards[current];

  const progress =
    ((current + 1) / cards.length) * 100;

  return (
    <div style={pageWrapper}>
      <h2 style={title}>{setName}</h2>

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

      {/* FLASHCARD */}
      <motion.div
        style={flashcard}
        onClick={() => setFlipped(!flipped)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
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

      {/* CONTROLS */}
      <div style={buttonRow}>
        <button
          type="button"
          style={btn}
          onClick={prevCard}
        >
          ⟵ Previous
        </button>

        <button
          type="button"
          style={btn}
          onClick={shuffleCards}
        >
          🔀 Shuffle
        </button>

        <button
          type="button"
          style={btn}
          onClick={nextCard}
        >
          Next ⟶
        </button>
      </div>

      {/* GEMINI AI EXPLANATION */}
      <AIExplanation
        key={`${setId}-${current}-${currentCard.id}-${studyVersion}`}
        term={currentCard.term}
        definition={currentCard.definition}
      />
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
  paddingBottom: 20,
};

const title = {
  marginBottom: 20,
  fontSize: 26,
  fontWeight: 700,
};

const flashcard = {
  width: 700,
  maxWidth: "95%",
  height: 400,
  backgroundColor: "white",
  borderRadius: 16,
  boxShadow: "0px 6px 16px rgba(0,0,0,0.15)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  cursor: "pointer",
  transformStyle: "preserve-3d" as const,
  marginTop: 20,
  position: "relative" as const,
};

const cardText = {
  fontSize: 30,
  textAlign: "center" as const,
  lineHeight: 1.3,
  overflowWrap: "anywhere" as const,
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
  justifyContent: "center",
  flexWrap: "wrap" as const,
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