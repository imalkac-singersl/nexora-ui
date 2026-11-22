import Image from "next/image";

export function LogoMark({
  size = 28,
  priority = false,
  className = "",
}: {
  size?: number;
  priority?: boolean;
  className?: string;
}) {
  return (
    <Image
      src="/brand/nexora-mark.png"
      alt="Nexora"
      width={size}
      height={size}
      priority={priority}
      className={`select-none ${className}`}
      draggable={false}
    />
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-bold tracking-tight text-ink-50 ${className}`}>
      Ne
      <span className="bg-linear-to-r from-brand-cyan via-brand-blue to-brand-violet bg-clip-text text-transparent">
        x
      </span>
      ora
    </span>
  );
}
