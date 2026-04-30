import { CategoryType } from '../theme';

export interface MayaItem {
  id: string;
  rawText: string;           // What the user actually said
  category: CategoryType;
  actionSummary: string;     // What Maya extracted as the action
  status: 'pending' | 'ready' | 'acting' | 'done' | 'dismissed';
  statusDetail?: string;     // e.g. "Draft prepared, waiting for review"
  createdAt: Date;
  updatedAt: Date;
  // Action data — populated when Maya acts
  actionData?: ActionData;
}

export type ActionData =
  | CalendarAction
  | EmailAction
  | ResearchAction
  | ShoppingAction;

export interface CalendarAction {
  type: 'calendar';
  title: string;
  date?: string;          // ISO date string
  time?: string;          // e.g. "14:00"
  duration?: number;      // minutes
  location?: string;
  calendarUrl?: string;   // fallback deep link if native fails
  eventCreated?: boolean; // true if event was created on device
  eventId?: string;       // device calendar event ID
}

export interface EmailAction {
  type: 'email';
  to?: string;
  subject: string;
  body: string;
  mailtoUrl?: string;     // mailto: link to open in email app
}

export interface ResearchAction {
  type: 'research';
  query: string;
  findings: ResearchFinding[];
  summary: string;
}

export interface ResearchFinding {
  title: string;
  snippet: string;
  url?: string;
  source?: string;
}

export interface ShoppingAction {
  type: 'shopping';
  query: string;
  options: ShoppingOption[];
}

export interface ShoppingOption {
  name: string;
  price?: string;
  url?: string;
  description?: string;
}

export interface DayBriefing {
  date: string;
  greeting: string;
  items: MayaItem[];
  totalCount: number;
}

export interface RecordingState {
  isRecording: boolean;
  duration: number;
  uri?: string;
}
