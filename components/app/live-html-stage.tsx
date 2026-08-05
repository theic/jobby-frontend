'use client';

interface LiveHtmlStageProps {
  html: string;
  frameId: number;
}

export function LiveHtmlStage({ html, frameId }: LiveHtmlStageProps) {
  return (
    <section
      id="llm-page"
      className="jobby-live-html-stage"
      data-frame-id={frameId}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
