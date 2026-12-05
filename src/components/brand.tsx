import Link from "next/link";

export function Sparkle({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 32 32" fill="currentColor">
      <path d="M15 1c1-.4 2 .3 2.2 1.3l1.2 8.3 6.6-5.1c1.5-1 3.3.7 2.2 2.2l-5.1 6.7 8.2 1.2c1.9.3 1.9 2.6 0 2.9l-8.4 1.1 5.2 6.7c1 1.5-.7 3.2-2.2 2.1L18.4 23l-1.2 8.1c-.2 1.8-2.7 1.8-2.9 0l-1.2-8.2-6.7 5.2c-1.5 1.1-3.3-.7-2.2-2.2l5.2-6.6-8.1-1.2c-1.8-.3-1.7-2.7.1-2.9l8.2-1.2-5-6.5c-1-1.5.7-3.2 2.2-2.1l6.4 5 1.1-8.1c.1-.6.4-1 .7-1.3Z" />
    </svg>
  );
}

export function Wordmark() {
  return <Link className="wordmark" href="/" aria-label="Savora home">savora<Sparkle size={18} /></Link>;
}
