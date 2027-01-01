import { useState } from 'react';
import { Check, AlertTriangle } from 'lucide-react';
import { t } from '../lib/i18n';
import type { ActionResult } from '../lib/assistant';
import type { AssistantAction } from '../api/chat';

interface Props {
  results?: ActionResult[];
  perform: (action: AssistantAction) => Promise<ActionResult | null>;
  onChange: (results: ActionResult[]) => void;
}

/** What the assistant actually did, each with a way back. */
export function ActionResults({ results, perform, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  if (!results?.length) return null;

  const undo = async (index: number) => {
    setBusy(true);
    const outcome = await perform(results[index].undo!);
    setBusy(false);
    if (outcome) onChange(results.map((r, i) => (i === index ? { ...outcome, undo: outcome.ok ? undefined : r.undo } : r)));
  };

  return (
    <ul className="mt-3 space-y-1.5" aria-live="polite">
      {results.map((r, i) => (
        <li key={i} className="flex items-center gap-2 rounded-lg bg-gray-500/15 px-3 py-2 text-xs">
          {r.ok ? <Check className="h-4 w-4 shrink-0 text-green-500" /> : <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />}
          <span className="min-w-0 flex-1">{r.text}</span>
          {r.undo && (
            <button onClick={() => undo(i)} disabled={busy} className="shrink-0 font-semibold text-red-600 hover:underline disabled:opacity-50 dark:text-red-400">
              {t('Undo')}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
