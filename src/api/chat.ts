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
}

export interface ChatReply {
  message: string;
  mediaResults?: ChatMedia[];
  navigation?: string;
  suggestions?: string[];
}

export const mediaPath = (m: ChatMedia) => `/${m.type === 'tv' ? 'series' : m.type}/${m.id}`;

export async function askAssistant(message: string, history: { role: 'user' | 'assistant'; content: string }[]): Promise<ChatReply> {
  const res = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history: history.slice(-10), lang: isArabic ? 'ar' : 'en' }),
    // The free backend can take about a minute to wake up.
    signal: AbortSignal.timeout(90000),
  });
  if (!res.ok) throw new Error(`Chat ${res.status}`);
  return res.json();
}
