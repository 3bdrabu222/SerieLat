import { useEffect, useId, useState } from 'react';
import axiosClient from '../api/axiosClient';
import { t } from '../lib/i18n';

interface Props {
  value: string;
  onChange: (value: string) => void;
  /** The name the user already has, which needs no check. */
  current?: string;
  required?: boolean;
  labelClass: string;
  inputClass: string;
}

/** Username input that says while typing whether the name can be used. */
export function UsernameField({ value, onChange, current, required, labelClass, inputClass }: Props) {
  const id = useId();
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setStatus(null);
    if (!value || value === current) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const { data } = await axiosClient.get(`/auth/username/${encodeURIComponent(value)}`);
        if (active) setStatus(data.available ? { ok: true, text: t('This username is available') } : { ok: false, text: t(data.message) });
      } catch { /* only a hint: the server checks again on save */ }
    }, 400);
    return () => { active = false; clearTimeout(timer); };
  }, [value, current]);

  return (
    <div>
      <label htmlFor={id} className={labelClass}>{t('Username')}</label>
      <input
        id={id}
        type="text"
        dir="ltr"
        value={value}
        onChange={e => onChange(e.target.value.trim().toLowerCase())}
        required={required}
        minLength={3}
        maxLength={20}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        aria-describedby={`${id}-hint`}
        aria-invalid={status?.ok === false}
        placeholder="ahmed_99"
        className={inputClass}
      />
      <p id={`${id}-hint`} aria-live="polite" className={`mt-2 text-sm ${!status ? 'text-gray-400' : status.ok ? 'text-green-500' : 'text-red-500'}`}>
        {status?.text ?? t('Use 3 to 20 English letters, numbers or _')}
      </p>
    </div>
  );
}
