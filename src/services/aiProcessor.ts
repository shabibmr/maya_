import { MayaItem, CategoryType } from '../types';

// ============================================================
// Maya AI Service
// ============================================================
// This is the brain of Maya. It takes raw text (from voice
// transcription or typed input) and extracts structured
// intentions with categories and action summaries.
//
// V1: Uses a local heuristic classifier (no API needed)
// V2: Swap in Claude/GPT API for much better extraction
// ============================================================

const CATEGORY_KEYWORDS: Record<CategoryType, string[]> = {
  calendar: [
    'schedule', 'block', 'meeting', 'appointment', 'calendar',
    'book', 'reserve', 'saturday', 'sunday', 'monday', 'tuesday',
    'wednesday', 'thursday', 'friday', 'tomorrow', 'next week',
    'playdate', 'drop off', 'pick up', 'dinner', 'lunch',
    'birthday', 'party', 'event',
  ],
  email: [
    'email', 'reply', 'respond', 'write to', 'send', 'message',
    'follow up', 'investor', 'reach out', 'draft', 'mail',
  ],
  research: [
    'research', 'look into', 'find out', 'investigate', 'explore',
    'learn about', 'study', 'analyze', 'compare', 'review',
    'figure out', 'understand',
  ],
  shopping: [
    'buy', 'order', 'purchase', 'gift', 'shop', 'get a',
    'need to get', 'registry', 'wedding', 'present',
  ],
  reminder: [
    'remind', 'remember', 'don\'t forget', 'need to', 'have to',
    'should', 'must', 'important', 'deadline', 'due',
  ],
  personal: [
    'feeling', 'feel', 'stressed', 'overwhelmed', 'happy',
    'grateful', 'worried', 'anxious', 'tired', 'lonely',
    'thinking about', 'reflecting', 'journal', 'thought',
  ],
};

function classifyCategory(text: string): CategoryType {
  const lower = text.toLowerCase();
  let bestCategory: CategoryType = 'reminder'; // default
  let bestScore = 0;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        score += keyword.split(' ').length; // multi-word matches score higher
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = category as CategoryType;
    }
  }

  return bestCategory;
}

function generateActionSummary(text: string, category: CategoryType): string {
  // V1: Simple extraction. V2: Use LLM for proper summarization
  const summaryMap: Record<CategoryType, string> = {
    calendar: 'Ready to add to your calendar',
    email: 'Draft prepared for your review',
    research: 'Research brief being prepared',
    shopping: 'Options being gathered for you',
    reminder: 'Maya will remind you',
    personal: 'Saved to your reflections',
  };
  return summaryMap[category];
}

function generateId(): string {
  return `maya-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function processInput(rawText: string): MayaItem {
  const category = classifyCategory(rawText);
  const actionSummary = generateActionSummary(rawText, category);

  return {
    id: generateId(),
    rawText: rawText.trim(),
    category,
    actionSummary,
    status: 'ready',
    statusDetail: actionSummary,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// ============================================================
// V2 API Integration (uncomment when ready)
// ============================================================
// export async function processInputWithAI(rawText: string): Promise<MayaItem[]> {
//   const response = await fetch('https://api.anthropic.com/v1/messages', {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({
//       model: 'claude-sonnet-4-20250514',
//       max_tokens: 1000,
//       system: `You are Maya, a personal AI chief of staff. Extract actionable intentions from the user's spoken thoughts. For each distinct intention, return a JSON array of objects with: { "rawText": "the relevant part", "category": "calendar|email|research|shopping|reminder|personal", "actionSummary": "what Maya will do about it", "statusDetail": "current status" }. Be warm but concise.`,
//       messages: [{ role: 'user', content: rawText }],
//     }),
//   });
//   const data = await response.json();
//   // Parse and return MayaItem[]
// }
