import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps): IconProps {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    ...props,
  };
}

export function AndeanMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#0d6b62" />
      <path
        d="M24 6l4.6 7.2h8.2v8.2L44 24l-7.2 2.6v8.2h-8.2L24 42l-4.6-7.2h-8.2v-8.2L4 24l7.2-2.6v-8.2h8.2L24 6z"
        fill="#fbf6ec"
        opacity="0.16"
      />
      <path
        d="M24 10l3.8 6.2H34v6.2l4.6 1.6L34 25.6V32h-6.2L24 38l-3.8-6H14v-6.4L9.4 24 14 22.4v-6.2h6.2L24 10z"
        fill="none"
        stroke="#fbf6ec"
        strokeWidth="1.6"
      />
      <path
        d="M24 18.5l3.4 2v3.9l-3.4 2-3.4-2V20.5l3.4-2z"
        fill="#e7b75a"
      />
      <circle cx="24" cy="24" r="2.1" fill="#fbf6ec" />
    </svg>
  );
}

export function ShieldCheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3l7.5 3v5.3c0 4.5-3 8.3-7.5 9.7-4.5-1.4-7.5-5.2-7.5-9.7V6L12 3z" />
      <path d="M8.8 12.2l2.2 2.2 4.3-4.4" />
    </svg>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3l7.5 3v5.3c0 4.5-3 8.3-7.5 9.7-4.5-1.4-7.5-5.2-7.5-9.7V6L12 3z" />
    </svg>
  );
}

export function TicketIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7.5A1.5 1.5 0 015.5 6h13A1.5 1.5 0 0120 7.5V10a2 2 0 000 4v2.5a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 16.5V14a2 2 0 000-4V7.5z" />
      <path d="M14.5 6v2M14.5 11v2M14.5 16v2" strokeDasharray="1 3" />
      <path d="M8 10h3M8 14h2" />
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
      <path d="M8 10.5V8a4 4 0 118 0v2.5" />
      <path d="M12 14.5v2.5" />
    </svg>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M2.5 12s3.5-6.2 9.5-6.2S21.5 12 21.5 12s-3.5 6.2-9.5 6.2S2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

export function EyeOffIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 3l18 18" />
      <path d="M10.6 6.1A9.9 9.9 0 0112 6c6 0 9.5 6 9.5 6a17 17 0 01-3 3.6M6.4 7.6A17 17 0 002.5 12s3.5 6 9.5 6a9.8 9.8 0 004-.8" />
      <path d="M9.9 9.9a3 3 0 004.2 4.2" />
    </svg>
  );
}

export function KeyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="15" r="4" />
      <path d="M10.9 12.1L20 3M16.5 6.5L19 9M14 9l2 2" />
    </svg>
  );
}

export function CircuitIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="7.5" y="7.5" width="9" height="9" rx="1.6" />
      <path d="M10 3v3M14 3v3M10 18v3M14 18v3M3 10h3M3 14h3M18 10h3M18 14h3" />
      <path d="M10.5 12h3M12 10.5v3" />
    </svg>
  );
}

export function SparklesIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z" />
      <path d="M18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" />
      <path d="M5 15l.7 1.8L7.5 17.5l-1.8.7L5 20l-.7-1.8L2.5 17.5l1.8-.7L5 15z" />
    </svg>
  );
}

export function PlayIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 4.8v14.4l12-7.2-12-7.2z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 12.5l4.8 4.8L19.5 6.8" />
    </svg>
  );
}

export function XIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.5l9.2 16H2.8L12 3.5z" />
      <path d="M12 9.5v4.2M12 16.6v.2" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 12h15M13.5 6l6 6-6 6" />
    </svg>
  );
}

export function DownloadIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.5v11.5M7.5 10.5L12 15l4.5-4.5" />
      <path d="M4.5 19.5h15" />
    </svg>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 11a8 8 0 10-2.3 6" />
      <path d="M20 4.5V11h-6.2" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.2 19.5c.4-3.1 2.7-5 5.8-5s5.4 1.9 5.8 5" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M16.2 14.6c2.5.1 4.2 1.7 4.6 4.3" />
    </svg>
  );
}

export function FingerprintIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 11a2.5 2.5 0 012.5 2.5c0 2.5-.4 4.8-1.3 7" />
      <path d="M9.5 13.5A2.5 2.5 0 0112 11" />
      <path d="M7 12a5 5 0 019.5-2.1" />
      <path d="M6.5 17.5c.8-1.5 1.2-3.2 1.2-5" />
      <path d="M17.6 14.5c0 2.4-.5 4.5-1.2 6M4.8 8.5A8.5 8.5 0 0119.2 8" />
      <path d="M5.2 14.8c0 1.8-.3 3.2-.9 4.4" />
    </svg>
  );
}

export function ScanIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 8V5.5A1.5 1.5 0 015.5 4H8M16 4h2.5A1.5 1.5 0 0120 5.5V8M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16M8 20H5.5A1.5 1.5 0 014 18.5V16" />
      <path d="M4 12h16" />
    </svg>
  );
}

export function LayersIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3.5l8.5 4.5L12 12.5 3.5 8 12 3.5z" />
      <path d="M3.5 12L12 16.5 20.5 12M3.5 16L12 20.5 20.5 16" />
    </svg>
  );
}

export function ChartIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 20V4M4 20h16" />
      <path d="M8 16v-4M12 16V8M16 16v-7M20 16V6" />
    </svg>
  );
}

export function TerminalIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="4.5" width="18" height="15" rx="2" />
      <path d="M7 9.5l3 2.5-3 2.5M12.5 15H17" />
    </svg>
  );
}

export function BookIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5v-15z" />
      <path d="M4 20.5A2.5 2.5 0 016.5 18H20v3H6.5A2.5 2.5 0 014 20.5z" />
      <path d="M8 7.5h8M8 11h6" />
    </svg>
  );
}

export function FlaskIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 3.5h6M10 3.5v5.2L4.8 18a2 2 0 001.8 2.9h10.8a2 2 0 001.8-2.9L14 8.7V3.5" />
      <path d="M7.5 15h9" />
    </svg>
  );
}

export function HashIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9.5 4L7.5 20M16.5 4l-2 16M4.5 9h16M3.5 15h16" />
    </svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6a1.5 1.5 0 00-1.5-1.5H6A1.5 1.5 0 004.5 6v8A1.5 1.5 0 006 15.5h2.5" />
    </svg>
  );
}

export function CodeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.5 5l-3 14" />
    </svg>
  );
}
