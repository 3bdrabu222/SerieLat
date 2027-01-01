import { API_URL } from './axiosClient';
import { isArabic } from '../lib/i18n';

export interface ChatMedia {
  id: number;
  title: string;
  type: 'movie' | 'tv' | 'person';
  image: string | null;
  rating?: string;
  year?: string;
  department?: string;
  poster?: string;
  overview?: string;
  releaseDate?: string;
}

export type AssistantAction =
  | { action: 'add_favorite' | 'remove_favorite' | 'add_watch_later' | 'remove_watch_later' | 'play_trailer' | 'open_title'; item: ChatMedia }
  | { action: 'mark_watched' | 'unmark_watched'; item: ChatMedia; season: number; episode?: number; episodes?: number[] }
  | { action: 'open_page' | 'set_theme' | 'set_language'; value: string };

export interface ChatReply {
  message: string;
  mediaResults?: ChatMedia[];
  actions?: AssistantAction[];
  suggestions?: string[];
}

export const mediaPath = (m: ChatMedia) => `/${m.type === 'tv' ? 'series' : m.type}/${m.id}`;

export async function askAssistant(message: string, history: { role: 'user' | 'assistant'; content: string }[], context: object): Promise<ChatReply> {
  const res = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history: history.slice(-12), context, lang: isArabic ? 'ar' : 'en' }),
    // The free backend can take about a minute to wake up.
    signal: AbortSignal.timeout(90000),
  });
  if (!res.ok) throw new Error(`Chat ${res.status}`);
  return res.json();
}
