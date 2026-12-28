import { Ticket } from "lucide-react";

export {
  ArrowRight as ArrowRightIcon,
  BookOpen as BookIcon,
  ChartColumn as ChartIcon,
  Check as CheckIcon,
  ChevronDown as ChevronDownIcon,
  CircuitBoard as CircuitIcon,
  Code as CodeIcon,
  Copy as CopyIcon,
  Download as DownloadIcon,
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  Fingerprint as FingerprintIcon,
  FlaskConical as FlaskIcon,
  Hash as HashIcon,
  KeyRound as KeyIcon,
  Layers as LayersIcon,
  Lock as LockIcon,
  Play as PlayIcon,
  RefreshCw as RefreshIcon,
  ScanLine as ScanIcon,
  Shield as ShieldIcon,
  ShieldCheck as ShieldCheckIcon,
  Sparkles as SparklesIcon,
  Terminal as TerminalIcon,
  Ticket as TicketIcon,
  TriangleAlert as AlertIcon,
  Users as UsersIcon,
  X as XIcon,
} from "lucide-react";

export function AndeanMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-andes text-white ${className}`}
      aria-hidden="true"
    >
      <Ticket style={{ width: "58%", height: "58%" }} strokeWidth={2} />
    </span>
  );
}
