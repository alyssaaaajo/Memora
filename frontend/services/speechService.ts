export type VoiceGender = "male" | "female";

export function isSpeechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window
  );
}

// Find a voice based on the user's preference
export function getPreferredVoice(
  gender: VoiceGender
): SpeechSynthesisVoice | undefined {
  if (!isSpeechSupported()) return undefined;

  const voices = window.speechSynthesis
    .getVoices()
    .filter((voice) =>
      voice.lang.toLowerCase().startsWith("en")
    );

  const femaleNames = [
    "zira",
    "samantha",
    "jenny",
    "aria",
    "hazel",
    "susan",
    "karen",
    "moira",
    "google uk english female",
  ];

  const maleNames = [
    "david",
    "mark",
    "guy",
    "daniel",
    "alex",
    "fred",
    "george",
    "google uk english male",
  ];

  const preferredNames =
    gender === "female" ? femaleNames : maleNames;

  return voices.find((voice) =>
    preferredNames.some((name) =>
      voice.name.toLowerCase().includes(name)
    )
  );
}

// Read text using the selected voice
export function speakText(
  text: string,
  gender: VoiceGender = "female"
): void {
  if (!isSpeechSupported()) {
    throw new Error(
      "Text-to-Speech is not supported by your browser."
    );
  }

  if (!text.trim()) return;

  window.speechSynthesis.cancel();

  const utterance =
    new SpeechSynthesisUtterance(text);

  const selectedVoice = getPreferredVoice(gender);

  if (selectedVoice) {
    utterance.voice = selectedVoice;
    utterance.lang = selectedVoice.lang;
  } else {
    utterance.lang = "en-US";
  }

  utterance.rate = 0.9;
  utterance.pitch = 1;
  utterance.volume = 1;

  window.speechSynthesis.speak(utterance);
}

export function stopSpeech(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}