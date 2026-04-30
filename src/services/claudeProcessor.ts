import { MayaItem } from '../types';
import { CategoryType } from '../theme';

// ============================================================
// Maya AI Brain — Claude-Powered Intent Extraction
// ============================================================
// 
// This replaces the keyword-based classifier with Claude.
// It handles:
//   - Multiple intents in a single voice note
//   - Nuanced categorization
//   - Natural action summaries
//   - Context-aware status descriptions
//
// Setup: Keys are loaded from device storage via Settings screen.
// Cost: ~$0.003 per voice note (Claude Haiku) or ~$0.015 (Sonnet)
// ============================================================

import AsyncStorage from '@react-native-async-storage/async-storage';

async function getAnthropicKey(): Promise<string> {
  const key = await AsyncStorage.getItem('maya-anthropic-key');
  return key || '';
}

const SYSTEM_PROMPT = `You are Maya, a personal AI chief of staff. You receive raw, unstructured thoughts from a person who is speaking freely — often while cooking, commuting, or falling asleep.

Your job is to extract every distinct actionable intention from their words and categorize each one.

Categories (choose carefully):
- calendar: Events WITH a specific date/time mentioned — meetings, dinners, appointments, playdates, birthdays WITH dates. Key signals: "tomorrow", "Saturday", "next Thursday", "at 3pm", "block my calendar"
- reminder: Things to remember or do that do NOT have a specific date/time — "remind me to book yoga", "don't forget to call mom", "I need to renew my passport". These are tasks/to-dos without a scheduled time.
- email: Sending messages, replying, reaching out, following up WITH a specific person mentioned — "email Shabib", "reply to the client", "message my team"
- research: Looking into topics, comparing options, learning about something, finding information — "research competitors", "look into pricing", "find out about pollen allergies"
- shopping: Buying, ordering, gifts, registries, purchases — "buy a gift for dad", "order groceries", "find a dress for the wedding"
- personal: Feelings, reflections, venting, journaling, emotional processing — NOT actionable, just held safely

CRITICAL RULES for categorization:
1. If someone says "remind me to X" — ALWAYS categorize as "reminder", even if X involves scheduling. The intent is to be reminded, not to calendar it.
2. If someone says "block my calendar" or gives a specific date/time — that's "calendar"
3. If someone says "draft a post" or "write something" — that's "research" (Maya will write it as part of the research brief)
4. EVERY distinct intention in one ramble must be extracted as a SEPARATE item. Do NOT merge them.
5. Never skip or drop any intention — if they mentioned it, extract it.

For each extracted intention, provide:
- rawText: The relevant portion of what they said (their words, not yours)
- category: One of the categories above
- actionSummary: A short, warm description of what the person needs
- statusDetail: What Maya will do about it

Respond ONLY with a JSON array. No markdown, no backticks, no explanation. Just the array.

Example input: "remind me to book yoga, block my calendar tomorrow at 5pm for dinner, and email Shabib about the project"

Example output:
[
  {
    "rawText": "remind me to book yoga",
    "category": "reminder",
    "actionSummary": "Book yoga",
    "statusDetail": "Reminder being set"
  },
  {
    "rawText": "block my calendar tomorrow at 5pm for dinner",
    "category": "calendar",
    "actionSummary": "Dinner — tomorrow at 5pm",
    "statusDetail": "Adding to your calendar"
  },
  {
    "rawText": "email Shabib about the project",
    "category": "email",
    "actionSummary": "Email Shabib about the project",
    "statusDetail": "Draft being prepared"
  }
]`;

function generateId(): string {
  return `maya-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// ============================================================
// Robust JSON extraction — handles Claude adding preamble text
// ============================================================
function extractJsonArray(text: string): any[] | null {
  try {
    // Try direct parse first
    const cleaned = text.replace(/```json|```/g, '').trim();
    const direct = JSON.parse(cleaned);
    if (Array.isArray(direct)) return direct;
  } catch {}

  try {
    // Find the first [ and last ] and parse what's between
    const start = text.indexOf('[');
    const end = text.lastIndexOf(']');
    if (start !== -1 && end !== -1 && end > start) {
      const jsonStr = text.substring(start, end + 1);
      const parsed = JSON.parse(jsonStr);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}

  try {
    // Try finding a JSON object wrapped in array brackets
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1) {
      const jsonStr = '[' + text.substring(start, end + 1) + ']';
      const parsed = JSON.parse(jsonStr);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}

  return null;
}

// ============================================================
// Main processing function
// ============================================================
export async function processWithClaude(rawText: string): Promise<MayaItem[]> {
  const ANTHROPIC_API_KEY = await getAnthropicKey();
  
  if (!ANTHROPIC_API_KEY) {
    return [makeErrorItem(rawText, 'No API key. Add your Anthropic key in Settings to enable smart categorization.')];
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 2000,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: rawText }],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Claude API error:', error);
      // Check for rate limit specifically
      const isRateLimit = error.includes('rate_limit') || error.includes('overloaded');
      return [makeErrorItem(rawText, isRateLimit
        ? 'Maya is overloaded right now. Your thought is saved. Try again in a moment.'
        : 'Maya could not process this. Your thought is saved — try again.')];
    }

    const data = await response.json();
    const content = data.content?.[0]?.text || '';

    if (!content) {
      return [makeErrorItem(rawText, 'Maya did not respond. Your thought is saved.')];
    }

    // Robustly extract JSON array from Claude's response
    const parsed = extractJsonArray(content);

    if (!parsed || parsed.length === 0) {
      return [makeErrorItem(rawText, 'Maya could not organize this thought. Try speaking in shorter chunks.')];
    }

    // Convert to MayaItems
    return parsed.map((item: any) => ({
      id: generateId(),
      rawText: item.rawText || rawText,
      category: validateCategory(item.category),
      actionSummary: item.actionSummary || item.rawText,
      status: 'ready' as const,
      statusDetail: item.statusDetail || 'Captured by Maya',
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
  } catch (error) {
    console.error('Claude processing failed:', error);
    return [makeErrorItem(rawText, 'Something went wrong. Your thought is saved — try again.')];
  }
}

// Creates a personal item that holds the raw text safely instead of miscategorizing
function makeErrorItem(rawText: string, reason: string): MayaItem {
  return {
    id: generateId(),
    rawText,
    category: 'personal',
    actionSummary: 'Thought saved — could not be organized',
    status: 'ready' as const,
    statusDetail: reason,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function validateCategory(cat: string): CategoryType {
  const valid: CategoryType[] = ['calendar', 'email', 'research', 'shopping', 'reminder', 'personal'];
  return valid.includes(cat as CategoryType) ? (cat as CategoryType) : 'reminder';
}
