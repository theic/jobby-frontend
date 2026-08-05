import { Mic } from 'lucide-react';

interface WelcomeViewProps {
  startButtonText: string;
  onStartCall: () => void;
}

export const WelcomeView = ({
  startButtonText,
  onStartCall,
  ref,
}: React.ComponentProps<'div'> & WelcomeViewProps) => {
  return (
    <div
      ref={ref}
      className="jobby-stage relative isolate flex h-svh w-svw flex-col items-center justify-center overflow-hidden px-6 text-center"
    >
      <div aria-hidden className="jobby-backdrop pointer-events-none absolute inset-0 -z-10" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 [background-image:radial-gradient(rgba(255,255,255,0.6)_1px,transparent_1px)] [background-size:36px_36px] opacity-[0.12]"
      />

      <p className="text-foreground/55 text-[10px] font-semibold tracking-[0.32em] uppercase">
        Acme Pay · Recruiter Screen
      </p>

      <h1 className="text-foreground mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
        Senior Backend Engineer
      </h1>

      <p className="text-foreground/65 mt-4 max-w-prose text-[15px] leading-7">
        Maya from our talent team will spend about ten minutes confirming a few things — your
        screening notes write themselves on the page.
      </p>

      <button
        type="button"
        onClick={onStartCall}
        aria-label={startButtonText}
        className="jobby-mic mt-14 inline-flex items-center justify-center"
      >
        <Mic className="size-9" strokeWidth={1.6} />
      </button>

      <p className="text-foreground/45 mt-6 text-[10px] font-semibold tracking-[0.28em] uppercase">
        Tap to start
      </p>
    </div>
  );
};
