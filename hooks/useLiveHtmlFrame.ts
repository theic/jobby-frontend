'use client';

import { useCallback, useEffect, useState } from 'react';
import { RoomEvent } from 'livekit-client';
import { useRoomContext } from '@livekit/components-react';

const decoder = new TextDecoder();
const MAX_HTML_BYTES = 12_000;

export const SEED_LIVE_HTML = `
<section style="min-height:100%;display:grid;place-items:center;padding:7vh 6vw;background:radial-gradient(circle at 20% 10%,rgba(129,140,248,.24),transparent 30%),linear-gradient(135deg,#111827,#0f172a);color:white;font-family:Inter,ui-sans-serif,system-ui,sans-serif;">
  <main style="width:min(920px,100%);">
    <p style="margin:0 0 18px;font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:rgba(255,255,255,.58);">Acme Pay recruiter screen</p>
    <h1 style="margin:0;font-size:clamp(40px,7vw,86px);line-height:.95;font-weight:700;">Senior Backend Engineer</h1>
    <p style="max-width:620px;margin:24px 0 0;font-size:18px;line-height:1.6;color:rgba(255,255,255,.72);">Maya is getting the room ready. As you talk, this page will redraw itself around the conversation.</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:34px;">
      <span style="border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:10px 14px;color:rgba(255,255,255,.78);">Voice live</span>
      <span style="border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:10px 14px;color:rgba(255,255,255,.78);">HTML frames seeded</span>
    </div>
  </main>
</section>`.trim();

interface HtmlFrameMessage {
  type: 'html-frame';
  frameId?: number;
  target?: string;
  replaceHtml?: string;
}

interface SessionStateMessage {
  type: 'session-state';
  phaseId?: string;
  phaseLabel?: string;
  currentPrompt?: string;
  aboutMeMode?: string;
  companyScene?: string;
  finished?: boolean;
}

interface FinishedMessage {
  type: 'finished';
}

type LiveKitDocMessage = HtmlFrameMessage | SessionStateMessage | FinishedMessage;

export interface LiveHtmlFrameState {
  html: string;
  frameId: number;
  finished: boolean;
  phaseId: string;
  phaseLabel: string;
  currentPrompt: string;
  aboutMeMode: string;
  companyScene: string;
  reset: () => void;
}

const byteLength = (s: string): number => new TextEncoder().encode(s).length;

export function sanitizeLiveHtml(html: string, maxBytes = MAX_HTML_BYTES): string | null {
  if (typeof document === 'undefined') return html;

  const template = document.createElement('template');
  template.innerHTML = html.trim();
  template.content
    .querySelectorAll('script, style, iframe, object, embed, link, meta')
    .forEach((node) => node.remove());

  template.content.querySelectorAll('*').forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim();
      if (name.startsWith('on') || name === 'srcdoc') {
        el.removeAttribute(attr.name);
      } else if (
        (name === 'href' || name === 'src' || name.endsWith(':href')) &&
        /^javascript:/i.test(value)
      ) {
        el.removeAttribute(attr.name);
      } else if (name === 'style') {
        el.setAttribute('style', sanitizeStyle(value));
      }
    }
  });

  const clean = template.innerHTML.trim();
  if (!clean || byteLength(clean) > maxBytes) return null;
  return clean;
}

function sanitizeStyle(style: string): string {
  return style
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .filter((part) => !/^(animation|transition|behavior)\s*:/i.test(part))
    .filter((part) => !/expression\s*\(/i.test(part))
    .join(';');
}

export function useLiveHtmlFrame(): LiveHtmlFrameState {
  const room = useRoomContext();
  const [state, setState] = useState({
    html: SEED_LIVE_HTML,
    frameId: 0,
    finished: false,
    phaseId: 'personal',
    phaseLabel: 'Personal snapshot',
    currentPrompt: '',
    aboutMeMode: 'idle',
    companyScene: 'hidden',
  });

  const reset = useCallback(() => {
    setState({
      html: SEED_LIVE_HTML,
      frameId: 0,
      finished: false,
      phaseId: 'personal',
      phaseLabel: 'Personal snapshot',
      currentPrompt: '',
      aboutMeMode: 'idle',
      companyScene: 'hidden',
    });
  }, []);

  useEffect(() => {
    if (!room) return;

    const handler = (
      payload: Uint8Array,
      _participant: unknown,
      _kind: unknown,
      topic?: string
    ) => {
      if (topic && topic !== 'job-doc') return;
      let msg: LiveKitDocMessage;
      try {
        msg = JSON.parse(decoder.decode(payload));
      } catch {
        return;
      }

      if (msg.type === 'session-state') {
        setState((prev) => ({
          ...prev,
          phaseId: typeof msg.phaseId === 'string' ? msg.phaseId : prev.phaseId,
          phaseLabel: typeof msg.phaseLabel === 'string' ? msg.phaseLabel : prev.phaseLabel,
          currentPrompt:
            typeof msg.currentPrompt === 'string' ? msg.currentPrompt : prev.currentPrompt,
          aboutMeMode: typeof msg.aboutMeMode === 'string' ? msg.aboutMeMode : prev.aboutMeMode,
          companyScene: typeof msg.companyScene === 'string' ? msg.companyScene : prev.companyScene,
          finished: typeof msg.finished === 'boolean' ? msg.finished : prev.finished,
        }));
        return;
      }

      if (msg.type === 'finished') {
        setState((prev) => ({ ...prev, finished: true }));
        return;
      }

      if (msg.type !== 'html-frame') {
        return;
      }

      if (
        msg.target !== 'llm-page' ||
        typeof msg.frameId !== 'number' ||
        typeof msg.replaceHtml !== 'string'
      ) {
        return;
      }

      setState((prev) => {
        if (msg.frameId! <= prev.frameId) return prev;
        const html = sanitizeLiveHtml(msg.replaceHtml!);
        if (!html) return prev;
        return { ...prev, html, frameId: msg.frameId! };
      });
    };

    room.on(RoomEvent.DataReceived, handler);
    return () => {
      room.off(RoomEvent.DataReceived, handler);
    };
  }, [room]);

  return { ...state, reset };
}
