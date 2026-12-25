// Android's web view has no speech voices, so pass spoken lines to the phone's own text-to-speech.
(function () {
  if (!window.AndroidSpeech || 'speechSynthesis' in window) return;
  window.SpeechSynthesisUtterance = function (text) { this.text = text; this.lang = 'en-US'; this.pitch = 1; this.rate = 1; };
  window.speechSynthesis = {
    getVoices: function () { return AndroidSpeech.languages().split(',').filter(Boolean).map(function (l) { return { lang: l }; }); },
    speak: function (u) { AndroidSpeech.speak(u.text, u.lang, u.pitch, u.rate); },
    cancel: function () { AndroidSpeech.stop(); }
  };
  // Voices load a moment after the app starts.
  setTimeout(function () { if (speechSynthesis.onvoiceschanged) speechSynthesis.onvoiceschanged(); }, 1500);
})();
