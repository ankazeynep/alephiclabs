import Link from "next/link";

export default function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center text-[19px] font-semibold leading-none tracking-[-0.045em] text-fg ${className}`}
      aria-label="Alephic Labs, home"
    >
      alephic labs
    </Link>
  );
}
