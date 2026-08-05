'use client';

import { useEffect, useMemo, useState } from 'react';
import { TokenSource } from 'livekit-client';
import { type UseSessionReturn, useSession } from '@livekit/components-react';
import { WarningIcon } from '@phosphor-icons/react/dist/ssr';
import type { AppConfig } from '@/app-config';
import { AgentSessionProvider } from '@/components/agents-ui/agent-session-provider';
import { StartAudioButton } from '@/components/agents-ui/start-audio-button';
import { ViewController } from '@/components/app/view-controller';
import { Toaster } from '@/components/ui/sonner';
import { useAgentErrors } from '@/hooks/useAgentErrors';
import { useDebugMode } from '@/hooks/useDebug';
import { getSandboxTokenSource } from '@/lib/utils';

const IN_DEVELOPMENT = process.env.NODE_ENV !== 'production';
const DEBUG_TEXT_FIXTURES = [
  ['name', 'Sam Rivera'],
  ['contact', 'sam@example.com'],
  ['currently', 'Staff backend engineer at Ledger'],
  [
    'about-me',
    'I build backend systems for payments and care a lot about reliability and developer experience.',
  ],
  ['stack', 'Go, Postgres, Kafka, AWS'],
  [
    'debug-story',
    'I check logs first, confirm the failing event path, then inspect queue lag and retries.',
  ],
] as const;

function AppSetup() {
  useDebugMode({ enabled: IN_DEVELOPMENT });
  useAgentErrors();

  return null;
}

function DebugTextHarness({ session }: { session: UseSessionReturn }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!IN_DEVELOPMENT || typeof window === 'undefined') return;
    setVisible(new URLSearchParams(window.location.search).has('debugHarness'));
  }, []);

  if (!IN_DEVELOPMENT || !visible) return null;

  const sendFixture = (id: string, text: string) => {
    document.documentElement.dataset.jobbyLastDebug = `${id}:click`;
    if (!session.room?.localParticipant) {
      document.documentElement.dataset.jobbyLastDebug = `${id}:no-room`;
      return;
    }
    void session.room.localParticipant
      .sendText(text, { topic: 'lk.chat' })
      .then(() => {
        document.documentElement.dataset.jobbyLastDebug = `${id}:sent`;
      })
      .catch(() => {
        document.documentElement.dataset.jobbyLastDebug = `${id}:failed`;
      });
  };

  return (
    <div className="fixed top-3 left-3 z-[70] grid gap-1 rounded-md border border-white/10 bg-black/60 p-2 backdrop-blur-sm">
      {DEBUG_TEXT_FIXTURES.map(([id, text]) => (
        <button
          key={id}
          type="button"
          data-testid={`debug-send-${id}`}
          className="rounded border border-white/10 px-2 py-1 text-left text-[10px] tracking-[0.16em] text-white/70 uppercase"
          onClick={() => sendFixture(id, text)}
        >
          {id}
        </button>
      ))}
    </div>
  );
}

interface AppProps {
  appConfig: AppConfig;
}

export function App({ appConfig }: AppProps) {
  const tokenSource = useMemo(() => {
    return typeof process.env.NEXT_PUBLIC_CONN_DETAILS_ENDPOINT === 'string'
      ? getSandboxTokenSource(appConfig)
      : TokenSource.endpoint('/api/token');
  }, [appConfig]);

  const session = useSession(
    tokenSource,
    appConfig.agentName ? { agentName: appConfig.agentName } : undefined
  );

  useEffect(() => {
    if (!IN_DEVELOPMENT || typeof window === 'undefined') return;
    const root = document.documentElement;
    root.dataset.jobbyDebug = 'ready';
    return () => {
      delete root.dataset.jobbyDebug;
    };
  }, [session]);

  return (
    <AgentSessionProvider session={session}>
      <AppSetup />
      <main className="h-svh w-svw overflow-hidden">
        <ViewController appConfig={appConfig} />
      </main>
      <DebugTextHarness session={session} />
      <StartAudioButton label="Start Audio" />
      <Toaster
        icons={{
          warning: <WarningIcon weight="bold" />,
        }}
        position="top-center"
        className="toaster group"
        style={
          {
            '--normal-bg': 'var(--popover)',
            '--normal-text': 'var(--popover-foreground)',
            '--normal-border': 'var(--border)',
          } as React.CSSProperties
        }
      />
    </AgentSessionProvider>
  );
}
