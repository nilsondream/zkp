"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Code2,
  Cpu,
  FileJson,
  FlaskConical,
  Home,
  Info,
  Layers,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { AndeanMark } from "@/components/Icons";
import { cx } from "@/lib/format";

const NAV_GROUPS = [
  {
    label: "Demostración",
    items: [
      { href: "/", label: "Inicio", icon: Home },
      { href: "/validar", label: "Validar boleto", icon: ShieldCheck },
      { href: "/casos", label: "Casos adversos", icon: FlaskConical },
    ],
  },
  {
    label: "Evidencia",
    items: [
      { href: "/lote", label: "Lote JSON", icon: FileJson },
      { href: "/benchmark", label: "Experimentos", icon: Activity },
      { href: "/circom", label: "Circom", icon: Code2 },
    ],
  },
  {
    label: "Referencia",
    items: [
      { href: "/modelo", label: "Modelo", icon: Layers },
      { href: "/r1cs", label: "Inspector R1CS", icon: Cpu },
      { href: "/acerca", label: "Acerca", icon: Info },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const navContent = (
    <div className="p-4">
      <Link
        href="/"
        onClick={() => setOpen(false)}
        className="flex items-center gap-2.5"
      >
        <AndeanMark className="h-8 w-8 shrink-0" />
        <span className="leading-tight">
          <span className="block font-display text-lg font-semibold text-ink">
            Boleto Cusco <span className="text-andes">ZK</span>
          </span>
          <span className="block text-[11px] text-muted">
            Grupo 8 · UNSAAC
          </span>
        </span>
      </Link>

      <div className="mt-6 space-y-5">
        {NAV_GROUPS.map((group) => (
          <nav
            key={group.label}
            aria-label={group.label}
            className="space-y-1"
          >
            <p className="mb-1.5 px-3 text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted">
              {group.label}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
                    active
                      ? "bg-andes-soft text-andes ring-1 ring-andes/25"
                      : "text-ink-soft hover:bg-paper-deep hover:text-ink",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        ))}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-paper/95 px-4 py-3 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-ink">
          <AndeanMark className="h-6 w-6" />
          <span>
            Boleto Cusco <span className="text-andes">ZK</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          className="rounded-lg border border-line bg-card p-1.5 text-ink-soft hover:text-ink"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />
          <aside className="relative z-10 w-72 overflow-y-auto border-r border-line bg-paper">
            {navContent}
          </aside>
        </div>
      ) : null}

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-line bg-paper md:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {navContent}
        </div>
      </aside>
    </>
  );
}
