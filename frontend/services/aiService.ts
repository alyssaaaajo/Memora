import { auth } from "../initializeFirebase";

interface ExplainFlashcardResponse {
  explanation: string;
}

export async function explainFlashcard(
  term: string,
  definition: string
): Promise<string> {
  await auth.authStateReady();

  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please log in first.");
  }

  const idToken = await user.getIdToken();

  const response = await fetch(
    "http://localhost:5261/api/ai/explain",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        term,
        definition,
      }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.message ||
        `Unable to generate explanation (${response.status}).`
    );
  }

  const data: ExplainFlashcardResponse = await response.json();

  return data.explanation;
}