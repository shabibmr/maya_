import { Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Calendar from 'expo-calendar';
import {
  MayaItem, ActionData, CalendarAction, EmailAction,
  ResearchAction, ShoppingAction,
} from '../types';

// ============================================================
// Maya Action Engine
// ============================================================
// Takes a categorized MayaItem and executes the appropriate
// action: creates calendar events, drafts emails, runs research,
// finds shopping options.
// ============================================================

// ============================================================
// Robust JSON extraction - handles Claude adding preamble text
// ============================================================
function extractJson(text: string): any {
  try {
    const cleaned = text.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {}
  try {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1) return JSON.parse(text.substring(start, end + 1));
  } catch {}
  return {};
}


async function getAnthropicKey(): Promise<string> {
  const key = await AsyncStorage.getItem('maya-anthropic-key');
  return key || '';
}

async function callClaude(systemPrompt: string, userMessage: string): Promise<string> {
  const apiKey = await getAnthropicKey();
  if (!apiKey) throw new Error('No Anthropic API key');

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 4000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Claude API error: ${err}`);
  }

  const data = await response.json();
  return data.content?.[0]?.text || '';
}

// ============================================================
// CALENDAR HELPERS
// ============================================================
async function getDefaultCalendarId(): Promise<string | null> {
  const { status } = await Calendar.requestCalendarPermissionsAsync();
  if (status !== 'granted') {
    console.log('[Maya] Calendar permission denied');
    return null;
  }

  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);

  // Log all calendars for debugging
  console.log('[Maya] Available calendars:', calendars.map(c => ({
    id: c.id,
    title: c.title,
    source: c.source?.name,
    owner: c.ownerAccount,
    primary: c.isPrimary,
    writable: c.allowsModifications,
    type: c.type,
  })));

  // Priority 1: Google calendar with user's email (most common on Android)
  const googleCal = calendars.find((c) =>
    c.allowsModifications &&
    c.ownerAccount &&
    c.ownerAccount.includes('@') &&
    (c.source?.name === 'Google' || c.type === 'com.google')
  );
  if (googleCal) {
    console.log(`[Maya] Using Google calendar: ${googleCal.title} (${googleCal.ownerAccount})`);
    return googleCal.id;
  }

  // Priority 2: Primary calendar
  const primaryCal = calendars.find((c) => c.isPrimary && c.allowsModifications);
  if (primaryCal) {
    console.log(`[Maya] Using primary calendar: ${primaryCal.title}`);
    return primaryCal.id;
  }

  // Priority 3: Any calendar with an email owner (likely synced)
  const syncedCal = calendars.find((c) =>
    c.allowsModifications &&
    c.ownerAccount &&
    c.ownerAccount.includes('@')
  );
  if (syncedCal) {
    console.log(`[Maya] Using synced calendar: ${syncedCal.title} (${syncedCal.ownerAccount})`);
    return syncedCal.id;
  }

  // Priority 4: Any writable calendar
  const writableCal = calendars.find((c) => c.allowsModifications);
  if (writableCal) {
    console.log(`[Maya] Using writable calendar: ${writableCal.title}`);
    return writableCal.id;
  }

  console.log('[Maya] No suitable calendar found');
  return null;
}

// ============================================================
// CALENDAR ACTION
// ============================================================
export async function executeCalendarAction(item: MayaItem): Promise<CalendarAction> {
  const prompt = `Extract calendar event details from this spoken thought. Return ONLY a JSON object with:
{
  "title": "Event title",
  "date": "YYYY-MM-DD or null if unclear",
  "time": "HH:MM in 24h format or null",
  "duration": 60,
  "location": "location or null"
}

Today's date is ${new Date().toISOString().split('T')[0]}.
Day of week: ${new Date().toLocaleDateString('en-US', { weekday: 'long' })}.

If they say "tomorrow" figure out tomorrow's date. If they say "Saturday" figure out the next Saturday's date. If they say "next Thursday" figure out the date.
If no time is specified, default to "09:00".
If no duration specified, default to 60 minutes.
No markdown, no backticks, just the JSON object.`;

  try {
    const result = await callClaude(prompt, item.rawText);
    const parsed = extractJson(result);

    const eventDate = parsed.date || new Date().toISOString().split('T')[0];
    const eventTime = parsed.time || '09:00';
    const durationMin = parsed.duration || 60;

    // Build start and end dates
    const startDate = new Date(`${eventDate}T${eventTime}:00`);
    const endDate = new Date(startDate.getTime() + durationMin * 60 * 1000);

    // Try to create event directly on device calendar
    let eventCreated = false;
    let eventId: string | undefined;

    try {
      const calendarId = await getDefaultCalendarId();
      if (calendarId) {
        eventId = await Calendar.createEventAsync(calendarId, {
          title: parsed.title || item.actionSummary,
          startDate: startDate,
          endDate: endDate,
          location: parsed.location || undefined,
          notes: `Created by Maya from: "${item.rawText}"`,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
        eventCreated = true;
        console.log(`[Maya] Calendar event created: ${eventId}`);
      }
    } catch (calError) {
      console.error('[Maya] Direct calendar creation failed:', calError);
    }

    return {
      type: 'calendar',
      title: parsed.title || item.actionSummary,
      date: eventDate,
      time: eventTime,
      duration: durationMin,
      location: parsed.location,
      calendarUrl: eventCreated ? undefined : `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(parsed.title || item.actionSummary)}&dates=${eventDate.replace(/-/g, '')}T${eventTime.replace(/:/g, '')}00/${endDate.toISOString().replace(/[-:]/g, '').split('.')[0]}`,
      eventCreated,
      eventId,
    } as CalendarAction;
  } catch (error) {
    console.error('Calendar action failed:', error);
    return {
      type: 'calendar',
      title: item.actionSummary,
      calendarUrl: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(item.actionSummary)}`,
    };
  }
}

// ============================================================
// EMAIL ACTION
// ============================================================
export async function executeEmailAction(item: MayaItem): Promise<EmailAction> {
  const prompt = `You need to draft an email based on this spoken thought. The person spoke this casually and wants Maya to write the email for them.

IMPORTANT: You MUST write a complete email body. Never leave the body empty.

Return ONLY a JSON object with these exact fields:
{
  "to": "the recipient's name or email if mentioned, otherwise empty string",
  "subject": "a clear email subject line",
  "body": "The complete email body. Include a greeting (Hi [name],), the main message (2-4 sentences), and a sign-off (Best, [leave blank for user to add name]). The email should sound natural and human, like the person wrote it themselves."
}

The spoken thought was about: "${item.rawText}"

Write the email NOW. Do not leave any field empty. The body MUST contain at least 2 sentences.
No markdown, no backticks, just the JSON object.`;

  try {
    const result = await callClaude(prompt, item.rawText);
    const parsed = extractJson(result);

    const to = parsed.to || '';
    const subject = encodeURIComponent(parsed.subject || item.actionSummary);
    const body = encodeURIComponent(parsed.body || '');
    const mailtoUrl = `mailto:${to}?subject=${subject}&body=${body}`;

    return {
      type: 'email',
      to: parsed.to,
      subject: parsed.subject || item.actionSummary,
      body: parsed.body || '',
      mailtoUrl,
    };
  } catch (error) {
    console.error('Email action failed:', error);
    return {
      type: 'email',
      subject: item.actionSummary,
      body: '',
      mailtoUrl: `mailto:?subject=${encodeURIComponent(item.actionSummary)}`,
    };
  }
}

// ============================================================
// RESEARCH ACTION — with web search for live queries
// ============================================================
export async function executeResearchAction(item: MayaItem): Promise<ResearchAction> {
  const apiKey = await getAnthropicKey();
  if (!apiKey) throw new Error('No API key');

  // Detect if this is a quick factual lookup vs deep research
  const isQuickLookup = isFactualQuery(item.rawText);

  const systemPrompt = isQuickLookup
    ? `You are Maya, a personal AI assistant. Answer this question concisely and directly. 
If you need to search the web for current information, use the web search tool.
Return ONLY a JSON object:
{
  "query": "what was asked",
  "summary": "Direct, concise answer in 1-3 sentences. Include key facts like dates, prices, names.",
  "findings": [
    {"title": "key detail", "snippet": "brief context", "source": "source name or null", "url": null}
  ]
}
No markdown, no backticks, just JSON.`
    : `You are Maya's research assistant. Produce a thorough brief on this topic.
Use web search if you need current or specific information.
Return ONLY a JSON object:
{
  "query": "what they asked for",
  "summary": "2-3 paragraph executive summary with key insights",
  "findings": [
    {"title": "finding title", "snippet": "2-3 sentence detail", "source": "source name or null", "url": null}
  ]
}
Provide 3-5 findings. No markdown, no backticks, just JSON.`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 4000,
        system: systemPrompt,
        tools: [
          {
            type: 'web_search_20250305',
            name: 'web_search',
          },
        ],
        messages: [{ role: 'user', content: item.rawText }],
      }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${await response.text()}`);
    }

    const data = await response.json();

    // Extract text blocks from response (web search may include tool_use blocks)
    const textContent = (data.content || [])
      .filter((block: any) => block.type === 'text')
      .map((block: any) => block.text)
      .join('');

    // Strip citation markup before parsing
    const cleanedContent = textContent
      .replace(/<cite[^>]*>/g, '')
      .replace(/<\/cite>/g, '');

    // Try JSON parse first
    let parsed = extractJson(cleanedContent);

    // If JSON failed but we have text content, build a response from it
    if (!parsed || !parsed.summary) {
      const hasText = cleanedContent.trim().length > 20;
      parsed = {
        query: item.rawText,
        summary: hasText
          ? cleanedContent.replace(/```json|```/g, '').trim().substring(0, 800)
          : 'No summary available.',
        findings: [],
      };
    }

    return {
      type: 'research',
      query: parsed.query || item.rawText,
      summary: parsed.summary || 'No summary available.',
      findings: (parsed.findings || []).map((f: any) => ({
        title: f.title || '',
        snippet: f.snippet || '',
        url: f.url || undefined,
        source: f.source || undefined,
      })),
    };
  } catch (error) {
    console.error('Research action failed:', error);
    // Fallback to Claude without web search
    const result = await callClaude(
      `Answer this concisely. Return JSON: {"query":"...","summary":"direct answer","findings":[{"title":"...","snippet":"...","source":null}]}`,
      item.rawText
    );
    const parsed = extractJson(result);
    return {
      type: 'research',
      query: parsed.query || item.rawText,
      summary: parsed.summary || 'Could not complete research.',
      findings: parsed.findings || [],
    };
  }
}

// Detect quick factual queries vs deep research needs
function isFactualQuery(text: string): boolean {
  const lower = text.toLowerCase();
  const quickPatterns = [
    'when is', 'when does', 'when did', 'when was',
    'where is', 'where does', 'where can',
    'who is', 'what is', 'what does', 'what time',
    'how much', 'how many', 'how old',
    'find out', 'look up', 'check',
    'price of', 'cost of', 'ticket', 'concert',
    'date of', 'schedule',
  ];
  return quickPatterns.some(p => lower.includes(p));
}

// ============================================================
// SHOPPING ACTION
// ============================================================
export async function executeShoppingAction(item: MayaItem): Promise<ShoppingAction> {
  const prompt = `You are a personal shopping assistant. Based on this request, suggest 4-6 specific product options. Return ONLY a JSON object:
{
  "query": "what they're looking for",
  "options": [
    {
      "name": "Specific product name",
      "price": "$XX - $XX price range",
      "description": "One sentence why this is a good option",
      "url": "a real URL where they could buy this (Amazon, target.com, etc) or null"
    }
  ]
}

Be specific with real product names and realistic prices. Suggest a range of price points.
No markdown, no backticks, just the JSON.`;

  try {
    const result = await callClaude(prompt, item.rawText);
    const parsed = extractJson(result);

    return {
      type: 'shopping',
      query: parsed.query || item.rawText,
      options: (parsed.options || []).map((o: any) => ({
        name: o.name || 'Option',
        price: o.price,
        description: o.description,
        url: o.url,
      })),
    };
  } catch (error) {
    console.error('Shopping action failed:', error);
    return {
      type: 'shopping',
      query: item.rawText,
      options: [],
    };
  }
}

// ============================================================
// REMINDER ACTION — creates a calendar task/event as reminder
// ============================================================
export async function executeReminderAction(item: MayaItem): Promise<CalendarAction> {
  const prompt = `Extract reminder details from this spoken thought. Return ONLY a JSON object:
{
  "title": "What to remember — short and clear",
  "date": "YYYY-MM-DD — when they should be reminded. If unclear, use today's date",
  "time": "HH:MM in 24h format. If they say morning use 09:00, afternoon use 14:00, evening use 18:00. If unclear, use 09:00",
  "isAllDay": false
}

Today's date is ${new Date().toISOString().split('T')[0]}.
Day of week: ${new Date().toLocaleDateString('en-US', { weekday: 'long' })}.

If they say "tomorrow" figure out tomorrow's date. "Next week" means 7 days from today.
If no specific time, default to 09:00.
No markdown, no backticks, just the JSON object.`;

  try {
    const result = await callClaude(prompt, item.rawText);
    const parsed = extractJson(result);

    const eventDate = parsed.date || new Date().toISOString().split('T')[0];
    const eventTime = parsed.time || '09:00';

    const startDate = new Date(`${eventDate}T${eventTime}:00`);
    const endDate = new Date(startDate.getTime() + 30 * 60 * 1000); // 30 min

    let eventCreated = false;
    let eventId: string | undefined;

    try {
      const calendarId = await getDefaultCalendarId();
      if (calendarId) {
        eventId = await Calendar.createEventAsync(calendarId, {
          title: `🔔 ${parsed.title || item.actionSummary}`,
          startDate: startDate,
          endDate: endDate,
          notes: `Reminder set by Maya from: "${item.rawText}"`,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          alarms: [{ relativeOffset: 0 }], // Alert at event time
        });
        eventCreated = true;
        console.log(`[Maya] Reminder created: ${eventId}`);
      }
    } catch (calError) {
      console.error('[Maya] Reminder calendar creation failed:', calError);
    }

    return {
      type: 'calendar',
      title: parsed.title || item.actionSummary,
      date: eventDate,
      time: eventTime,
      duration: 30,
      eventCreated,
      eventId,
    } as CalendarAction;
  } catch (error) {
    console.error('Reminder action failed:', error);
    return {
      type: 'calendar',
      title: item.actionSummary,
    };
  }
}

// ============================================================
// MAIN DISPATCHER
// ============================================================
export async function executeAction(item: MayaItem): Promise<ActionData | null> {
  switch (item.category) {
    case 'calendar':
      return executeCalendarAction(item);
    case 'reminder':
      return executeReminderAction(item);
    case 'email':
      return executeEmailAction(item);
    case 'research':
      return executeResearchAction(item);
    case 'shopping':
      return executeShoppingAction(item);
    default:
      return null;
  }
}

// ============================================================
// OPEN ACTION — triggers the external app/link
// ============================================================
export async function openAction(actionData: ActionData): Promise<void> {
  switch (actionData.type) {
    case 'calendar':
      if (actionData.calendarUrl) {
        await Linking.openURL(actionData.calendarUrl);
      }
      break;
    case 'email':
      if (actionData.mailtoUrl) {
        await Linking.openURL(actionData.mailtoUrl);
      }
      break;
    case 'shopping':
      // Open first option URL if available
      const firstOption = actionData.options?.[0];
      if (firstOption?.url) {
        await Linking.openURL(firstOption.url);
      }
      break;
    default:
      break;
  }
}
