# Maya

**An AI chief of staff you wear. Speak your thoughts, Maya handles the rest.**

Maya is a voice-first mobile app that captures your unstructured thoughts — reminders, tasks, emails to send, things to research, feelings to process — and organizes them into categorized, actionable items.

## What Maya Does (V1)

1. **You speak** — tap the golden button and say whatever's on your mind
2. **Maya listens** — converts your voice to text (Whisper API)
3. **Maya thinks** — extracts intentions and categorizes them (Claude API)
4. **Maya organizes** — displays everything in a clean, calm interface

### Categories
- 📅 **Calendar** — events, scheduling, time-blocking
- ✉️ **Email** — messages to send, people to reach out to
- 🔍 **Research** — things to look into, compare, learn about
- 🎁 **Shopping** — purchases, gifts, orders
- 💭 **Reminders** — things not to forget
- 🤍 **Personal** — feelings, reflections, journaling

## Quick Start

### Prerequisites
- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- Expo Go app on your phone (iOS or Android)

### Setup

```bash
# Clone and install
cd maya
npm install

# Add your API keys (optional but recommended)
# Edit src/config.ts with your keys

# Start the app
npx expo start
```

Scan the QR code with Expo Go on your phone.

### API Keys

Maya works in three modes:

| Mode | Speech-to-Text | Intent Extraction | What You Need |
|------|---------------|-------------------|---------------|
| **Full** | Whisper API | Claude API | Both API keys |
| **Text-only** | Manual typing | Claude API | Anthropic key only |
| **Offline** | Manual typing | Keyword matching | No keys needed |

**To set up API keys:**

1. **OpenAI (for Whisper):** Get a key at [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
   - Add it to `src/services/speechToText.ts` (line 12)
   - Cost: ~$0.006 per minute of audio

2. **Anthropic (for Claude):** Get a key at [console.anthropic.com](https://console.anthropic.com)
   - Add it to `src/services/claudeProcessor.ts` (line 17)
   - Cost: ~$0.003 per voice note

## Project Structure

```
maya/
├── app/                          # Expo Router pages
│   ├── _layout.tsx               # Tab navigation
│   ├── index.tsx                 # Home tab
│   ├── speak.tsx                 # Speak tab
│   └── stream.tsx                # Stream tab
├── src/
│   ├── config.ts                 # API keys & app config
│   ├── theme/index.ts            # Design tokens & colors
│   ├── types/index.ts            # TypeScript types
│   ├── store/
│   │   └── useMayaStore.ts       # Zustand state management
│   ├── services/
│   │   ├── aiProcessor.ts        # V1: Keyword-based classifier (fallback)
│   │   ├── claudeProcessor.ts    # V2: Claude-powered intent extraction
│   │   └── speechToText.ts       # Whisper API transcription
│   ├── hooks/
│   │   └── useVoiceRecorder.ts   # Audio recording hook
│   ├── screens/
│   │   ├── HomeScreen.tsx        # Morning briefing + categories
│   │   ├── SpeakScreen.tsx       # Golden record button
│   │   └── StreamScreen.tsx      # Timeline of all items
│   └── components/
│       ├── CategoryTag.tsx       # Colored category labels
│       ├── BriefingCard.tsx      # Briefing summary card
│       └── CategoryGrid.tsx     # Category overview grid
├── package.json
├── app.json
├── tsconfig.json
├── babel.config.js
└── metro.config.js
```

## Roadmap

### V1 (Current) — Capture & Categorize
- [x] Voice recording
- [x] Text fallback input
- [x] Keyword-based classification
- [x] Claude-powered intent extraction
- [x] Whisper speech-to-text
- [x] Persistent local storage
- [x] Home briefing screen
- [x] Stream/timeline screen

### V2 — Act
- [ ] Google Calendar integration (auto-block events)
- [ ] Gmail integration (draft & send emails)
- [ ] Push notifications (morning briefing, evening review)
- [ ] Swipe actions (mark done, dismiss, snooze)
- [ ] Web search for research items
- [ ] Shopping links for purchase items

### V3 — Learn
- [ ] Pattern detection ("you mention cash flow anxiety every Monday")
- [ ] Proactive suggestions based on accumulated context
- [ ] Weekly reflection summaries
- [ ] Custom categories

### V4 — Wear
- [ ] Bluetooth pendant hardware prototype
- [ ] Always-on low-power listening mode
- [ ] Tap-to-speak on pendant
- [ ] Luxury hardware design partnership

## Design Philosophy

Maya is designed with whispered luxury — dark, warm, calm. Not a productivity app screaming at you with red badges. A quiet companion holding your chaos so you don't have to.

- **Dark theme** — intimate, premium, like a private space
- **Gold accents** — the pendant color, carried through the entire UI
- **Generous spacing** — luxury is space
- **Warm language** — "Maya is holding for you" not "7 TASKS OVERDUE"

## Tech Stack

- **React Native + Expo** — cross-platform, fast iteration
- **Expo Router** — file-based navigation
- **Zustand** — lightweight state management
- **AsyncStorage** — local data persistence
- **Expo AV** — audio recording
- **OpenAI Whisper** — speech-to-text
- **Anthropic Claude** — intent extraction

## License

Private — not open source.

---

*Built by a single mom who was drowning in thoughts and needed someone to hold them.*
