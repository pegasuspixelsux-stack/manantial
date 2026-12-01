"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { ikUrl } from "@/lib/imagekit";
import { ChevronDown, MessageSquare } from "lucide-react";
import { initials, SELECTABLE_STAGES, STAGE_LABEL, STAGE_STEP, VEHICLE_STATUS_LABEL, type LeadStage, type VehicleStatus } from "./data";

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <section className={`rounded-[20px] border border-black/[0.06] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${className}`}>
      {children}
    </section>
  );
}

export function CardHeader({ title, id, action }: { title: string; id: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 px-5 pt-3">
      <h2 id={id} className="t-h2">
        {title}
      </h2>
      {action}
    </div>
  );
}

const VEHICLE_BADGE: Record<VehicleStatus, string> = {
  available: "bg-[#2563EB]/10 text-[#1D4ED8]",
  reserved: "bg-[#D98C0F]/12 text-[#9A5F00]",
  sold: "bg-[#16A34A]/10 text-[#15803D]",
};

export function VehicleStatusBadge({ status }: { status: VehicleStatus }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap ${VEHICLE_BADGE[status]}`}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {VEHICLE_STATUS_LABEL[status]}
    </span>
  );
}

export const STAGE_BADGE: Record<LeadStage, string> = {
  new_lead: "bg-[#D98C0F]/12 text-[#9A5F00]",
  contacted: "bg-[#2563EB]/10 text-[#1D4ED8]",
  visit_scheduled: "bg-[#7C3AED]/10 text-[#6D28D9]",
  visited: "bg-[#0891B2]/10 text-[#0E7490]",
  negotiation: "bg-black/[0.07] text-ink",
  closed_won: "bg-[#16A34A]/10 text-[#15803D]",
  closed_lost: "bg-black/[0.05] text-muted",
};

export function StageBadge({ stage }: { stage: LeadStage }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap ${STAGE_BADGE[stage]}`}>
      <span className="tabular-nums opacity-70">{STAGE_STEP[stage]}</span>
      {STAGE_LABEL[stage]}
    </span>
  );
}

/** Quick-change stage dropdown: a native <select> styled as the stage badge (44px hit area). */
export function StageSelect({
  stage,
  onChange,
  label,
  compact,
}: {
  stage: LeadStage;
  onChange: (s: LeadStage) => void;
  label: string;
  compact?: boolean;
}) {
  return (
    <span className="relative inline-flex h-11 items-center rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
      {/* Visual badge */}
      <span
        aria-hidden
        className={`flex h-8 items-center gap-1.5 rounded-full pr-2 pl-3 text-[12px] font-semibold whitespace-nowrap transition-colors duration-150 ${STAGE_BADGE[stage]}`}
      >
        <span className="tabular-nums opacity-70">{STAGE_STEP[stage]}</span>
        <span className={compact ? "max-w-[96px] truncate" : ""}>{STAGE_LABEL[stage]}</span>
        <ChevronDown size={14} strokeWidth={2.5} className="opacity-70" />
      </span>
      {/* Native select covers the full 44px area for touch + keyboard */}
      <select
        value={stage}
        aria-label={label}
        onChange={(e) => onChange(e.target.value as LeadStage)}
        className="absolute inset-0 cursor-pointer appearance-none opacity-0 focus-visible:outline-none"
      >
        {/* The 4 steps (+ Cancelado); a legacy intermediate stage stays selectable if an order is on it. */}
        {(SELECTABLE_STAGES.includes(stage) ? SELECTABLE_STAGES : [...SELECTABLE_STAGES, stage]).map((s) => (
          <option key={s} value={s}>
            {s === "closed_lost" ? "" : `${STAGE_STEP[s]}. `}
            {STAGE_LABEL[s]}
          </option>
        ))}
      </select>
    </span>
  );
}

export function Avatar({ name, src, size = 36 }: { name: string; src?: string | null; size?: number }) {
  if (src) {
    return (
      // ImageKit handles resizing (fo-face smart crop); plain <img> with fixed size avoids layout shift.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={ikUrl(src, { w: size * 2, h: size * 2, fo: "face" })}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#2A2A2A] to-ink font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials(name)}
    </span>
  );
}

/** Vehicle thumbnail: ImageKit-transformed when hosted there, Next/Image for local files. */
export function VehicleThumb({ src, size = 48 }: { src: string; size?: number }) {
  const w = size;
  const h = Math.round(size * 0.75);
  if (!src) {
    return (
      <span aria-hidden className="grid shrink-0 place-items-center rounded-[10px] bg-surface text-muted" style={{ width: w, height: h }}>
        <MessageSquare size={Math.round(size * 0.32)} />
      </span>
    );
  }
  const transformed = ikUrl(src, { w: w * 2, h: h * 2, fo: "auto" });
  const isRemote = !transformed.startsWith("/");
  return (
    <span className="relative block shrink-0 overflow-hidden rounded-[10px] bg-surface" style={{ width: w, height: h }}>
      {isRemote ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={transformed} alt="" width={w} height={h} loading="lazy" className="size-full object-cover" />
      ) : (
        <Image src={src} alt="" fill sizes={`${w}px`} className="object-cover" />
      )}
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`block animate-pulse rounded-[8px] bg-black/[0.06] motion-reduce:animate-none ${className}`} />;
}
