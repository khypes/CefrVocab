"use client";

import { BookOpen, Headphones, Image as ImageIcon, Languages, Layers } from "lucide-react";
import type { Dictionary } from "@/shared/i18n/types";
import { IosCard } from "@/shared/ui/ios-card";
import { EmptyState } from "@/shared/ui/state-views";

export function StudyTab({ dict }: { dict: Dictionary }) {
  const modes = [
    { id: "flashcard", title: "Flashcard 3D", desc: "Swipe va dual coding", icon: Layers },
    { id: "translation", title: "Tarjima testi", desc: "4 ta variantdan tanlash", icon: Languages },
    { id: "image", title: "Rasmga mos so'z", desc: "Vizual xotira mashqi", icon: ImageIcon },
    { id: "listening", title: "Eshitib yozish", desc: "Web Speech talaffuzi", icon: Headphones },
  ];

  return (
    <div className="space-y-4">
      <EmptyState
        icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
        title={dict.study.emptyTitle}
        description={dict.study.emptyDesc}
      />

      <section className="space-y-2.5">
        <h2 className="px-1 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
          {dict.study.modesPreviewTitle}
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {modes.map((mode) => {
            const Icon = mode.icon;
            return (
              <IosCard key={mode.id} className="space-y-1.5 p-3.5">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: "var(--bg-primary)", color: "var(--accent)" }}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold">{mode.title}</p>
                <p className="text-[11px]" style={{ color: "var(--text-secondary)" }}>
                  {mode.desc}
                </p>
              </IosCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
