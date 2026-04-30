// ============================================================
// Maya Configuration
// ============================================================
// Add your API keys here. These are used for:
//   - Speech-to-text (OpenAI Whisper)
//   - Intent extraction (Anthropic Claude)
//
// Without keys, Maya falls back to text input + keyword
// classification. It still works, just less magical.
// ============================================================

export const config = {
  // OpenAI API key for Whisper speech-to-text
  // Get one at: https://platform.openai.com/api-keys
  // Cost: ~$0.006 per minute of audio
  openaiApiKey: '',

  // Anthropic API key for Claude intent extraction
  // Get one at: https://console.anthropic.com
  // Cost: ~$0.003 per voice note (Haiku)
  anthropicApiKey: '',

  // App settings
  app: {
    name: 'Maya',
    maxRecordingDuration: 120, // seconds
    briefingItemCount: 4,     // items shown in morning briefing
  },
};
