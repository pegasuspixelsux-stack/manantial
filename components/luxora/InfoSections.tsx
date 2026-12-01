"use client";

import { ChevronDown, type LucideIcon } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { INFO_SECTIONS, OPEN_SECTION_EVENT, type InfoSectionId } from "@/lib/infoSections";
import { AboutPlantSection } from "./AboutPlantSection";
import { HowWeWorkSection } from "./HowWeWorkSection";
import { ContactContent } from "./ContactPage";
import { FinancingContent } from "./FinancingPage";
import { FaqContent } from "./FaqContent";

const CONTENT: Record<InfoSectionId, () => ReactNode> = {
  calculadora: () => <FinancingContent />,
  "como-trabajamos": () => <HowWeWorkSection className="" />,
  nosotros: () => <AboutPlantSection className="" panel={false} />,
  contacto: () => <ContactContent />,
  preguntas: () => <FaqContent />,
};

/**
 * Phone only: Calculadora de agua, Sobre nosotros, Contacto and Preguntas frecuentes as collapsible
 * sections below the grid.
 * A section opens (and scrolls into view) from `#<id>` in the URL or OPEN_SECTION_EVENT.
 */
/** `exclude`: sections the host page already shows inline (e.g. the homepage FAQ). */
export function InfoSections({ exclude = [] }: { exclude?: InfoSectionId[] } = {}) {
  const [open, setOpen] = useState<Set<InfoSectionId>>(() => new Set());

  useEffect(() => {
    const reveal = (id: InfoSectionId) => {
      setOpen((prev) => new Set(prev).add(id));
      // Wait a frame so the expanding section is in layout before scrolling.
      requestAnimationFrame(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document.getElementById(id)?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
      });
    };
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      if (INFO_SECTIONS.some((s) => s.id === id)) reveal(id as InfoSectionId);
    };
    const onOpen = (e: Event) => reveal((e as CustomEvent<{ id: InfoSectionId }>).detail.id);
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener(OPEN_SECTION_EVENT, onOpen);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener(OPEN_SECTION_EVENT, onOpen);
    };
  }, []);

  const toggle = (id: InfoSectionId) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="mt-4 flex flex-col gap-2 sm:hidden">
      {INFO_SECTIONS.filter((s) => !exclude.includes(s.id)).map(({ id, label, description, icon }) => (
        <Collapsible
          key={id}
          id={id}
          label={label}
          description={description}
          icon={icon}
          open={open.has(id)}
          onToggle={() => toggle(id)}
        >
          {CONTENT[id]()}
        </Collapsible>
      ))}
    </div>
  );
}

function Collapsible({
  id,
  label,
  description,
  icon: Icon,
  open,
  onToggle,
  children,
}: {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const panelId = useId();
  return (
    <section
      id={id}
      aria-labelledby={`${panelId}-title`}
      // Clears the sticky header + search bar when scrolled to.
      className="scroll-mt-[calc(max(8px,env(safe-area-inset-top))+124px)] glass rounded-[22px]"
    >
      <h2 id={`${panelId}-title`}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="press flex min-h-16 w-full items-center gap-3 rounded-[22px] px-4 py-3 text-left"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-[#E6F0FA] text-[#0F4C81]">
            <Icon size={19} strokeWidth={2.1} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[17px] leading-tight font-semibold tracking-[-0.015em] text-ink">{label}</span>
            <span className="mt-0.5 block text-[13px] font-normal text-muted">{description}</span>
          </span>
          <ChevronDown size={20} aria-hidden className={`shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>
      </h2>

      {/* grid-rows 0fr→1fr animates to the natural height; `inert` keeps closed content out of tab order */}
      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="px-2 pb-2">{children}</div>
        </div>
      </div>
    </section>
  );
}
