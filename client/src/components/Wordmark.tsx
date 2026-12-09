/** The Nightreel wordmark. */
export default function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`text-2xl font-extrabold tracking-tight ${className}`}>
      Night<span className="text-accent-text">reel</span>
    </span>
  );
}
