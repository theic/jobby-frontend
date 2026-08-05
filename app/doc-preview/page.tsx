'use client';

import { useEffect, useState } from 'react';
import { GoogleDocStage } from '@/components/app/google-doc-stage';
import type { DocField, LiveDocState } from '@/hooks/useLiveDoc';

/**
 * Development-only preview of the live screening document.
 *
 * The document is normally driven by the agent over the data channel, which
 * needs a microphone and a running voice session. This route replays a
 * scripted session instead so the typing animation, correction behaviour
 * and layout can be checked in isolation.
 */
const FIELDS: DocField[] = [
  {
    id: 'name',
    label: 'Full name',
    section: 'Personal Snapshot',
    value: '',
    pendingValue: '',
    status: 'pending',
  },
  {
    id: 'contact',
    label: 'Best contact',
    section: 'Personal Snapshot',
    value: '',
    pendingValue: '',
    status: 'pending',
  },
  {
    id: 'currently',
    label: 'Current role',
    section: 'Personal Snapshot',
    value: '',
    pendingValue: '',
    status: 'pending',
  },
  {
    id: 'stack',
    label: 'Sweet spot stack',
    section: 'Quick Screen',
    value: '',
    pendingValue: '',
    status: 'pending',
  },
  {
    id: 'debug_story',
    label: 'Debug instinct',
    section: 'Quick Screen',
    value: '',
    pendingValue: '',
    status: 'pending',
  },
];

const set = (fields: DocField[], id: string, patch: Partial<DocField>): DocField[] =>
  fields.map((f) => (f.id === id ? { ...f, ...patch } : f));

interface Frame {
  after: number;
  apply: (s: LiveDocState) => LiveDocState;
}

const SCRIPT: Frame[] = [
  {
    after: 600,
    apply: (s) => ({
      ...s,
      focusId: 'name',
      speaking: true,
      currentPrompt: 'Could I grab your full name?',
    }),
  },
  {
    after: 1800,
    apply: (s) => ({ ...s, speaking: false, draft: 'my name is Sara', draftFieldId: 'name' }),
  },
  { after: 900, apply: (s) => ({ ...s, draft: 'my name is Sara Chen', draftFieldId: 'name' }) },
  {
    after: 900,
    apply: (s) => ({
      ...s,
      draft: '',
      fields: set(s.fields, 'name', {
        pendingValue: 'Sara Chen',
        status: 'confirming',
        unsure: true,
      }),
      currentPrompt: "Sorry, I'm not sure I caught that — did you say Sara Chen?",
      speaking: true,
    }),
  },
  // The candidate says it is wrong — the value is retyped in place.
  {
    after: 2600,
    apply: (s) => ({
      ...s,
      speaking: false,
      fields: set(s.fields, 'name', { value: 'Sarah Chen', pendingValue: '', status: 'filled' }),
    }),
  },
  {
    after: 1600,
    apply: (s) => ({
      ...s,
      focusId: 'contact',
      speaking: true,
      currentPrompt: "What's the best email to reach you on?",
    }),
  },
  {
    after: 1600,
    apply: (s) => ({
      ...s,
      speaking: false,
      draft: 'sarah dot chen at gmail dot',
      draftFieldId: 'contact',
    }),
  },
  {
    after: 1200,
    apply: (s) => ({
      ...s,
      draft: '',
      fields: set(s.fields, 'contact', { value: 'sarah.chen@gmail.com', status: 'filled' }),
    }),
  },
  {
    after: 1400,
    apply: (s) => ({
      ...s,
      focusId: 'currently',
      currentPrompt: 'What are you doing right now, in one line?',
      speaking: true,
    }),
  },
  {
    after: 2000,
    apply: (s) => ({
      ...s,
      speaking: false,
      fields: set(s.fields, 'currently', {
        value: 'Senior backend engineer at Stripe',
        status: 'filled',
      }),
    }),
  },
  {
    after: 1600,
    apply: (s) => ({
      ...s,
      focusId: 'about_me',
      currentPrompt: 'Give me the 20-second version.',
      speaking: true,
    }),
  },
  {
    after: 1800,
    apply: (s) => ({
      ...s,
      speaking: false,
      aboutMe: 'I build payment rails and spend most of my time on reliability work.',
    }),
  },
  {
    after: 2600,
    apply: (s) => ({
      ...s,
      focusId: 'stack',
      currentPrompt: "What's your strongest backend stack these days?",
      fields: set(s.fields, 'stack', { value: 'Go, Postgres, Kafka', status: 'filled' }),
    }),
  },
  {
    after: 2200,
    apply: (s) => ({
      ...s,
      focusId: 'debug_story',
      currentPrompt: 'If a webhook flow starts failing, what do you check first?',
      fields: set(s.fields, 'debug_story', {
        value: 'Check webhook delivery logs, then queue lag.',
        status: 'filled',
      }),
    }),
  },
  { after: 2600, apply: (s) => ({ ...s, focusId: null, finished: true, currentPrompt: '' }) },
];

const INITIAL: LiveDocState = {
  rev: 0,
  fields: FIELDS,
  aboutMe: '',
  focusId: null,
  phaseLabel: 'Personal snapshot',
  currentPrompt: '',
  companyScene: 'hidden',
  finished: false,
  speaking: false,
  draft: '',
  draftFieldId: null,
  idleTimedOut: false,
  reset: () => {},
};

export default function DocPreviewPage() {
  const [doc, setDoc] = useState<LiveDocState>(INITIAL);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    setDoc(INITIAL);
    const timers: ReturnType<typeof setTimeout>[] = [];
    let elapsed = 0;
    for (const frame of SCRIPT) {
      elapsed += frame.after;
      timers.push(setTimeout(() => setDoc((s) => frame.apply(s)), elapsed));
    }
    return () => timers.forEach(clearTimeout);
  }, [runId]);

  return (
    <main className="relative h-svh w-svw overflow-hidden">
      <GoogleDocStage doc={doc} />
      <button
        type="button"
        onClick={() => setRunId((n) => n + 1)}
        className="fixed right-5 bottom-5 z-50 rounded-full bg-neutral-900 px-4 py-2 text-sm text-white shadow-lg"
      >
        Replay
      </button>
    </main>
  );
}
