import React, { useState, useCallback, useId, useMemo } from 'react';
import { Plus, X } from 'lucide-react';

import { Button } from '../Button';

import styles from './BulletListEditor.module.css';

export type BulletListEditorProps = {
  label: string;
  placeholder?: string;
  value: string[];
  onChange: (next: string[]) => void;
  error?: string;
  hint?: string;
  addButtonLabel?: string;
};

/**
 * Numbered bullet-list editor.
 *
 * - Internal draft state for the "add" input.
 * - Submit on Enter OR Add button — both call `preventDefault` so the
 *   surrounding form never submits.
 * - Trim before adding; silently drop empties and duplicates.
 * - Removing a row re-flows the visible numbers automatically because
 *   we render a real `<ol list-style: decimal>`.
 * - List height is capped at ~240px with `overflow-y: auto`. There is no
 *   hard cap on the number of items — the user can keep adding.
 */
export const BulletListEditor: React.FC<BulletListEditorProps> = ({
  label,
  placeholder,
  value,
  onChange,
  error,
  hint,
  addButtonLabel = 'Add',
}) => {
  const [draft, setDraft] = useState('');
  const inputId = useId();

  const normalized = useMemo(
    () => value.map((v) => (typeof v === 'string' ? v : '')).filter((v) => v.length > 0),
    [value],
  );
  const deduped = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const v of normalized) {
      const key = v.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(v);
    }
    return out;
  }, [normalized]);

  const draftTrimmed = draft.trim();
  const isDuplicate = draftTrimmed.length > 0 && deduped.some((v) => v.toLowerCase() === draftTrimmed.toLowerCase());
  const canAdd = draftTrimmed.length > 0 && !isDuplicate;

  const commit = useCallback(() => {
    const v = draft.trim();
    if (!v) return;
    setDraft('');
    onChange([...deduped, v]);
  }, [draft, deduped, onChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        commit();
      }
    },
    [commit],
  );

  const handleRemove = useCallback(
    (idx: number) => {
      onChange(deduped.filter((_, i) => i !== idx));
    },
    [deduped, onChange],
  );

  return (
    <div className={styles.wrapper}>
      <label className={styles.label} htmlFor={inputId}>
        {label}
      </label>

      <div className={styles.inputRow}>
        <input
          id={inputId}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={label}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          icon={<Plus size={14} />}
          onClick={commit}
          disabled={!canAdd}
        >
          {addButtonLabel}
        </Button>
      </div>

      {deduped.length === 0 ? (
        <p className={styles.empty}>No items yet — type above and press Enter.</p>
      ) : (
        <ol className={styles.list}>
          {deduped.map((item, idx) => (
            <li key={`${idx}-${item}`} className={styles.listItem}>
              <span className={styles.listItemText}>{item}</span>
              <button
                type="button"
                className={styles.listItemRemove}
                onClick={() => handleRemove(idx)}
                aria-label={`Remove ${item}`}
              >
                <X size={12} />
              </button>
            </li>
          ))}
        </ol>
      )}

      {error ? (
        <p className={styles.errorText}>{error}</p>
      ) : hint ? (
        <p className={styles.hint}>{hint}</p>
      ) : null}
    </div>
  );
};

export default BulletListEditor;
