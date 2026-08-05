'use client';

import React, { useEffect, useState } from 'react';
import { Mic, MicOff, PhoneOff, RotateCcw } from 'lucide-react';
import { useAgent, useLocalParticipant, useSessionContext } from '@livekit/components-react';
import { CompanyRevealClip } from '@/components/app/company-reveal-clip';
import { GoogleDocStage } from '@/components/app/google-doc-stage';
import { useLiveDoc } from '@/hooks/useLiveDoc';
import { cn } from '@/lib/shadcn/utils';

interface JobbySessionViewProps {
  className?: string;
}

function FloatingControls({ onReset, onEnd }: { onReset: () => void; onEnd: () => void }) {
  const { localParticipant } = useLocalParticipant();
  const [micOn, setMicOn] = useState<boolean>(() => localParticipant?.isMicrophoneEnabled ?? false);

  useEffect(() => {
    if (!localParticipant) return;
    const sync = () => setMicOn(localParticipant.isMicrophoneEnabled);
    sync();
    const events = ['trackMuted', 'trackUnmuted', 'trackPublished', 'trackUnpublished'] as const;
    events.forEach((event) => localParticipant.on(event, sync));
    return () => {
      events.forEach((event) => localParticipant.off(event, sync));
    };
  }, [localParticipant]);

  const toggleMic = async () => {
    if (!localParticipant) return;
    const next = !micOn;
    await localParticipant.setMicrophoneEnabled(next);
    setMicOn(next);
  };

  return (
    <div className="jobby-floating-controls">
      <button
        type="button"
        onClick={onReset}
        className="jobby-floating-button"
        aria-label="Reset generated page"
        title="Reset generated page"
      >
        <RotateCcw size={18} strokeWidth={1.8} />
      </button>
      <button
        type="button"
        onClick={toggleMic}
        className={cn('jobby-floating-button', micOn && 'jobby-floating-button--live')}
        aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
        title={micOn ? 'Mute microphone' : 'Unmute microphone'}
      >
        {micOn ? <Mic size={18} strokeWidth={1.8} /> : <MicOff size={18} strokeWidth={1.8} />}
      </button>
      <button
        type="button"
        onClick={onEnd}
        className="jobby-floating-button jobby-floating-button--danger"
        aria-label="End call"
        title="End call"
      >
        <PhoneOff size={18} strokeWidth={1.8} />
      </button>
    </div>
  );
}

export function JobbySessionView({
  className,
  ref,
}: React.ComponentProps<'section'> & JobbySessionViewProps) {
  const session = useSessionContext();
  const { state: agentState } = useAgent();
  const doc = useLiveDoc();
  const { companyScene, currentPrompt, reset } = doc;

  return (
    <section
      ref={ref}
      className={cn('jobby-stage relative isolate h-svh w-svw overflow-hidden', className)}
    >
      <GoogleDocStage doc={doc} />

      <CompanyRevealClip
        state={companyScene === 'playing' || companyScene === 'done' ? companyScene : 'hidden'}
      />

      {/* What Maya just said, so the spoken question and the document stay
          visibly in sync. */}
      {currentPrompt && !doc.finished && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-4">
          <p className="jobby-gdoc-saidline">
            <span className={cn('jobby-gdoc-saidline-dot', doc.speaking && 'is-live')} />
            {currentPrompt}
            <span className="jobby-gdoc-saidline-state">{agentState}</span>
          </p>
        </div>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        <div className="pointer-events-auto">
          <FloatingControls onReset={reset} onEnd={session.end} />
        </div>
      </div>
    </section>
  );
}
