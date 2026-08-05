'use client';

import { useCallback, useEffect, useState } from 'react';
import { RoomEvent } from 'livekit-client';
import { useRoomContext } from '@livekit/components-react';

const decoder = new TextDecoder();

export type FieldStatus = 'pending' | 'asking' | 'confirming' | 'filled' | 'skipped';

export interface DocField {
  id: string;
  label: string;
  section: string;
  value: string;
  /** Value read back to the candidate, awaiting a yes/no. */
  pendingValue: string;
  status: FieldStatus;
  /** The agent suspects this value was mistranscribed. */
  unsure?: boolean;
}

export interface LiveDocState {
  rev: number;
  fields: DocField[];
  aboutMe: string;
  focusId: string | null;
  phaseLabel: string;
  currentPrompt: string;
  companyScene: string;
  finished: boolean;
  /** True while Maya is speaking — drives the presence chip. */
  speaking: boolean;
  /** Live interim transcript for the focused field. */
  draft: string;
  draftFieldId: string | null;
  idleTimedOut: boolean;
  reset: () => void;
}

const EMPTY: Omit<LiveDocState, 'reset'> = {
  rev: 0,
  fields: [],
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
};

export function useLiveDoc(): LiveDocState {
  const room = useRoomContext();
  const [state, setState] = useState(EMPTY);

  const reset = useCallback(() => setState(EMPTY), []);

  useEffect(() => {
    if (!room) return;

    const handler = (payload: Uint8Array, _p: unknown, _k: unknown, topic?: string) => {
      if (topic && topic !== 'job-doc') return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(decoder.decode(payload));
      } catch {
        return;
      }

      if (msg.type === 'doc-state') {
        setState((prev) => {
          // Messages are reliable but the agent can restart; ignore rewinds.
          if (typeof msg.rev === 'number' && msg.rev < prev.rev) return prev;
          return {
            ...prev,
            rev: typeof msg.rev === 'number' ? msg.rev : prev.rev,
            fields: Array.isArray(msg.fields) ? (msg.fields as DocField[]) : prev.fields,
            aboutMe: typeof msg.aboutMe === 'string' ? msg.aboutMe : prev.aboutMe,
            focusId: typeof msg.focusId === 'string' ? msg.focusId : null,
            phaseLabel: typeof msg.phaseLabel === 'string' ? msg.phaseLabel : prev.phaseLabel,
            currentPrompt:
              typeof msg.currentPrompt === 'string' ? msg.currentPrompt : prev.currentPrompt,
            companyScene:
              typeof msg.companyScene === 'string' ? msg.companyScene : prev.companyScene,
            finished: typeof msg.finished === 'boolean' ? msg.finished : prev.finished,
            speaking: typeof msg.speaking === 'boolean' ? msg.speaking : prev.speaking,
            // A new committed value supersedes whatever was being drafted.
            draft: '',
            draftFieldId: null,
          };
        });
        return;
      }

      if (msg.type === 'draft') {
        setState((prev) => ({
          ...prev,
          draft: typeof msg.text === 'string' ? msg.text : '',
          draftFieldId: typeof msg.fieldId === 'string' ? msg.fieldId : prev.focusId,
        }));
        return;
      }

      if (msg.type === 'finished') {
        setState((prev) => ({ ...prev, finished: true, draft: '' }));
        return;
      }

      if (msg.type === 'idle-timeout') {
        setState((prev) => ({ ...prev, idleTimedOut: true }));
      }
    };

    room.on(RoomEvent.DataReceived, handler);
    return () => {
      room.off(RoomEvent.DataReceived, handler);
    };
  }, [room]);

  return { ...state, reset };
}
