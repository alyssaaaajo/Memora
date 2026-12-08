
// Text-to-Speech Integration using Web Speech API

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window
  );
}

export function speakText(text: string): void {
  // Check browser compatibility
  if (!isSpeechSupported()) {
    throw new Error(
      "Text-to-Speech is not supported by your browser."
    );
  }

  // Prevent empty text from being spoken
  if (!text.trim()) return;

  // Stop previous speech
  window.speechSynthesis.cancel();

  // Create a speech request
  const utterance = new SpeechSynthesisUtterance(text);

  // Configure speech settings
  utterance.lang = "en-US";
  utterance.rate = 0.9;
  utterance.pitch = 1;
  utterance.volume = 1;

  // Play the speech
  window.speechSynthesis.speak(utterance);
}

export function stopSpeech(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}
