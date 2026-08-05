'use client';

import { useEffect, useMemo, useState } from 'react';
import type { DocField, LiveDocState } from '@/hooks/useLiveDoc';
import { useTypewriter } from '@/hooks/useTypewriter';
import { cn } from '@/lib/shadcn/utils';

const SECTIONS = ['Personal Snapshot', 'About Me', 'Quick Screen'] as const;

/** Docs-style menu strip. Presentational only. */
const MENUS = ['File', 'Edit', 'View', 'Insert', 'Format', 'Tools', 'Extensions', 'Help'];

function Caret({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return <span aria-hidden className="jobby-gdoc-caret" />;
}

/**
 * One "Label: value" line of the document.
 *
 * Three visual states, all driven by the agent's field status:
 *  - pending  — a greyed placeholder, like an unfilled template line
 *  - drafting — the candidate's live words, in grey, as they speak
 *  - filled   — the parsed value, typed out character by character
 */
function FieldLine({
  field,
  focused,
  draft,
}: {
  field: DocField;
  focused: boolean;
  draft: string;
}) {
  // A value being confirmed is already written down — an interviewer types
  // what they heard, then fixes it if the candidate says it is wrong.
  const target = field.value || field.pendingValue || '';
  const typed = useTypewriter(target);
  const showDraft = focused && !!draft && !target;
  const isConfirming = field.status === 'confirming' && !field.value;

  return (
    <p className={cn('jobby-gdoc-line', focused && 'is-focused')}>
      <span className="jobby-gdoc-label">{field.label}:</span>{' '}
      {showDraft ? (
        <span className="jobby-gdoc-draft">
          {draft}
          <Caret visible />
        </span>
      ) : typed ? (
        <span
          className={cn(
            'jobby-gdoc-value',
            isConfirming && 'is-unconfirmed',
            isConfirming && field.unsure && 'is-unsure'
          )}
        >
          {typed}
          <Caret visible={focused && typed === target} />
        </span>
      ) : field.status === 'skipped' ? (
        <span className="jobby-gdoc-skipped">—</span>
      ) : (
        <span className="jobby-gdoc-placeholder">
          {focused ? '' : ' '}
          <Caret visible={focused} />
        </span>
      )}
      {isConfirming && (
        <span className={cn('jobby-gdoc-chip', field.unsure && 'is-unsure')}>
          {field.unsure ? 'did I hear that right?' : 'confirming…'}
        </span>
      )}
    </p>
  );
}

function AboutMeBlock({ text, focused, draft }: { text: string; focused: boolean; draft: string }) {
  const typed = useTypewriter(text === '(skipped)' ? '' : text);
  const showDraft = focused && !!draft && !text;

  if (showDraft) {
    return (
      <p className="jobby-gdoc-para">
        <span className="jobby-gdoc-draft">
          {draft}
          <Caret visible />
        </span>
      </p>
    );
  }
  if (!typed) {
    return (
      <p className="jobby-gdoc-para">
        <span className="jobby-gdoc-placeholder">
          {focused ? '' : 'Candidate’s own words go here.'}
          <Caret visible={focused} />
        </span>
      </p>
    );
  }
  return (
    <p className="jobby-gdoc-para">
      {typed}
      <Caret visible={focused && typed === text} />
    </p>
  );
}

export function GoogleDocStage({ doc }: { doc: LiveDocState }) {
  const { fields, aboutMe, focusId, draft, draftFieldId, finished, speaking } = doc;

  // Rendered on the client only — a server-rendered date would hydrate
  // mismatched.
  const [today, setToday] = useState('');
  useEffect(() => {
    setToday(
      new Date().toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    );
  }, []);

  const bySection = useMemo(() => {
    const map = new Map<string, DocField[]>();
    for (const field of fields) {
      const list = map.get(field.section) ?? [];
      list.push(field);
      map.set(field.section, list);
    }
    return map;
  }, [fields]);

  const activeDraft = draftFieldId === focusId ? draft : '';

  return (
    <div className="jobby-gdoc-app">
      {/* --- window chrome --------------------------------------------- */}
      <header className="jobby-gdoc-chrome">
        <div className="jobby-gdoc-chrome-top">
          <div className="jobby-gdoc-doclogo" aria-hidden>
            <svg viewBox="0 0 24 24" width="26" height="26">
              <path
                fill="#4285f4"
                d="M6 2h8l6 6v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"
              />
              <path fill="#a1c2fa" d="M14 2l6 6h-6z" />
            </svg>
          </div>
          <div className="jobby-gdoc-titleblock">
            <div className="jobby-gdoc-title">
              Screening notes — Senior Backend Engineer
              {finished && <span className="jobby-gdoc-saved">All changes saved</span>}
            </div>
            <nav className="jobby-gdoc-menus">
              {MENUS.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </nav>
          </div>
          <div className="jobby-gdoc-presence">
            <span className={cn('jobby-gdoc-avatar', speaking && 'is-live')} title="Maya">
              M
            </span>
            <span className="jobby-gdoc-presence-label">
              {finished
                ? 'Maya finished the notes'
                : speaking
                  ? 'Maya is talking…'
                  : 'Maya is typing…'}
            </span>
          </div>
        </div>

        <div className="jobby-gdoc-toolbar">
          {['↶', '↷', '🖨', 'A̲', '100%'].map((icon, i) => (
            <span key={i} className="jobby-gdoc-tool">
              {icon}
            </span>
          ))}
          <span className="jobby-gdoc-tool-divider" />
          <span className="jobby-gdoc-tool is-wide">Normal text</span>
          <span className="jobby-gdoc-tool-divider" />
          <span className="jobby-gdoc-tool is-wide">Arial</span>
          <span className="jobby-gdoc-tool-divider" />
          <span className="jobby-gdoc-tool jobby-gdoc-bold">B</span>
          <span className="jobby-gdoc-tool jobby-gdoc-italic">I</span>
          <span className="jobby-gdoc-tool jobby-gdoc-underline">U</span>
        </div>
      </header>

      {/* --- the page ---------------------------------------------------- */}
      <div className="jobby-gdoc-scroll">
        <article className="jobby-gdoc-page">
          <h1 className="jobby-gdoc-h1">Candidate screening notes</h1>
          <p className="jobby-gdoc-meta">
            Acme Pay · Payments Platform · Senior Backend Engineer
            {today && <> · {today}</>}
          </p>

          {SECTIONS.map((section) => (
            <section key={section} className="jobby-gdoc-section">
              <h2 className="jobby-gdoc-h2">{section}</h2>
              {section === 'About Me' ? (
                <AboutMeBlock
                  text={aboutMe}
                  focused={focusId === 'about_me'}
                  draft={focusId === 'about_me' ? draft : ''}
                />
              ) : (
                (bySection.get(section) ?? []).map((field) => (
                  <FieldLine
                    key={field.id}
                    field={field}
                    focused={focusId === field.id}
                    draft={focusId === field.id ? activeDraft : ''}
                  />
                ))
              )}
            </section>
          ))}

          {finished && (
            <p className="jobby-gdoc-closing">
              Screen complete — thanks for your time. Maya will follow up by email.
            </p>
          )}
        </article>
      </div>
    </div>
  );
}
