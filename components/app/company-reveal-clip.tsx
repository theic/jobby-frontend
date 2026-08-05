'use client';

import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Player } from '@remotion/player';

const PANEL_LABELS = [
  'developer-first payments',
  'platform ownership',
  'Go · Kafka · AWS',
  'hybrid Berlin or remote',
] as const;

const COMPANY_REVEAL_FPS = 30;
const COMPANY_REVEAL_DURATION = COMPANY_REVEAL_FPS * 8;

function CompanyRevealComposition() {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();

  const fadeIn = spring({
    frame,
    fps: COMPANY_REVEAL_FPS,
    durationInFrames: 28,
  });
  const glowPulse = Math.sin((frame / COMPANY_REVEAL_FPS) * Math.PI * 1.1) * 0.06;
  const trackShift = interpolate(frame, [0, COMPANY_REVEAL_DURATION], [0, -width * 0.24], {
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ opacity: 0.68 * fadeIn }}>
      <div
        style={{
          position: 'absolute',
          inset: '8% 6% 28%',
          borderRadius: 40,
          background: [
            'radial-gradient(circle at 20% 20%, rgba(125, 211, 252, 0.2), transparent 26%)',
            'radial-gradient(circle at 80% 30%, rgba(250, 204, 21, 0.16), transparent 24%)',
            'linear-gradient(140deg, rgba(6, 12, 24, 0.16), rgba(7, 18, 33, 0.02))',
          ].join(','),
          filter: 'blur(8px)',
          transform: `scale(${0.98 + glowPulse})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 'auto -8% 21% -8%',
          display: 'flex',
          gap: '1rem',
          transform: `translate3d(${trackShift}px, 0, 0)`,
        }}
      >
        {PANEL_LABELS.map((label) => (
          <div
            key={label}
            style={{
              flex: '0 0 20rem',
              height: '6.8rem',
              display: 'flex',
              alignItems: 'end',
              padding: '1rem 1.1rem',
              borderRadius: '1.8rem',
              background: [
                'linear-gradient(180deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.04))',
                'rgba(7, 18, 33, 0.32)',
              ].join(','),
              border: '1px solid rgba(255, 255, 255, 0.14)',
              color: 'rgba(255, 255, 255, 0.86)',
              fontSize: '0.84rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
            }}
          >
            <span>{label}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
}

interface CompanyRevealClipProps {
  state: 'hidden' | 'playing' | 'done';
}

export function CompanyRevealClip({ state }: CompanyRevealClipProps) {
  if (state === 'hidden') return null;

  const playing = state === 'playing';

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-15">
      <Player
        component={CompanyRevealComposition}
        durationInFrames={COMPANY_REVEAL_DURATION}
        compositionWidth={1920}
        compositionHeight={1080}
        fps={COMPANY_REVEAL_FPS}
        controls={false}
        clickToPlay={false}
        loop={playing}
        autoPlay={playing}
        initialFrame={playing ? 0 : COMPANY_REVEAL_DURATION - 1}
        key={state}
        style={{ height: '100%', width: '100%' }}
      />
    </div>
  );
}
