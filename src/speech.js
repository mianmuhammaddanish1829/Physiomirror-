const TEXT = {
  ready: ["Get ready for calibration", "کیلیبریشن کے لیے تیار ہو جائیں"],
  calibrate: ["Move as far as is comfortable, then return", "جتنا آرام سے ہو سکے حرکت کریں، پھر واپس آئیں"],
  calibrated: ["Calibration done. Start your repetitions", "کیلیبریشن مکمل۔ اب ورزش شروع کریں"],
  visible: ["Step back so I can see you", "تھوڑا پیچھے ہٹیں تاکہ کیمرہ آپ کو دیکھ سکے"],
  chest: ["Keep your chest up", "سینہ اوپر رکھیں"],
  trunk: ["Keep your trunk upright", "کمر سیدھی رکھیں"],
  elbow: ["Straighten your elbow", "کہنی سیدھی رکھیں"],
  side: ["Keep your elbow by your side", "کہنی کو جسم کے ساتھ رکھیں"],
  further: ["Try to move a little further, if comfortable", "اگر آرام سے ہو سکے تو تھوڑا اور حرکت کریں"],
  knee: ["Keep your knee straight", "گھٹنا سیدھا رکھیں"],
  slow: ["Move more slowly", "آہستہ حرکت کریں"],
  complete: ["Exercise complete. Well done", "ورزش مکمل ہوئی۔ شاباش"],
};

export const textFor = (key) => TEXT[key]?.[0] ?? "";

// Speaks a phrase (or a number) in English or Urdu. Urdu needs an Urdu voice on the device.
export function speak(key, lang) {
  if (lang === "off" || !window.speechSynthesis) return;
  const urdu = lang === "ur" && speechSynthesis.getVoices().find((v) => v.lang.startsWith("ur"));
  const phrase = TEXT[key]?.[urdu ? 1 : 0] ?? String(key);
  const speech = new SpeechSynthesisUtterance(phrase);
  speech.lang = urdu ? urdu.lang : "en-US";
  if (urdu) speech.voice = urdu;
  speechSynthesis.cancel();
  speechSynthesis.speak(speech);
}
