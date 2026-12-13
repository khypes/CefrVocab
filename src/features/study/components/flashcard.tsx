"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { Volume2 } from "lucide-react";
import type { ReviewGrade, StudyCard } from "@/features/study/types";
import type { Dictionary } from "@/shared/i18n/types";
import { cn } from "@/shared/lib/cn";
import { playWordAudio, prefetchWordAudio } from "@/shared/lib/speech";
import { haptics } from "@/shared/lib/telegram-bridge";
import { IosButton } from "@/shared/ui/ios-button";

/** Swipe qabul qilinishi uchun minimal masofa (px) va tezlik. */
const SWIPE_DISTANCE = 110;
const SWIPE_SOFT_DISTANCE = 50;
const SWIPE_VELOCITY = 500;
const EXIT_DISTANCE = 520;

function hashHue(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 360;
  }
  return hash;
}

/** Rasm; rasm yo'q yoki yuklanmasa so'z bosh harfi bilan gradient zaxira dizayn. */
function WordVisual({ card, className }: { card: StudyCard; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (card.imageUrl && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage'dan keladigan oldindan siqilgan rasm
      <img
        src={card.imageUrl}
        alt=""
        loading="eager"
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
        className={cn("w-full select-none rounded-2xl object-cover", className)}
      />
    );
  }

  const hue = hashHue(card.word);
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex w-full select-none items-center justify-center rounded-2xl text-5xl font-bold text-white",
        className,
      )}
      style={{
        background: `linear-gradient(135deg, hsl(${hue} 72% 56%), hsl(${(hue + 48) % 360} 72% 44%))`,
      }}
    >
      {card.word.charAt(0).toUpperCase()}
    </div>
  );
}

function Badge({ children, tone }: { children: string; tone: "accent" | "warning" | "muted" }) {
  const color =
    tone === "accent"
      ? "var(--accent)"
      : tone === "warning"
        ? "var(--warning)"
        : "var(--text-secondary)";
  return (
    <span
      className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
      style={{ color, backgroundColor: "var(--bg-primary)" }}
    >
      {children}
    </span>
  );
}

const FACE_CLASS = "absolute inset-0 flex flex-col rounded-[28px] border p-5";
const FACE_STYLE = {
  backgroundColor: "var(--bg-surface)",
  borderColor: "var(--border-subtle)",
  boxShadow: "var(--shadow-ios)",
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
} as const;

export interface FlashcardProps {
  card: StudyCard;
  /** Shu sessiyada bu karta "Bilmadim" tufayli qayta ko'rsatilyapti. */
  isRelearn: boolean;
  labels: Dictionary["study"];
  onGrade: (grade: ReviewGrade) => void;
}

/**
 * 3D aylanadigan flashcard. Karta aylantirilgandan keyin o'ngga swipe = Bildim,
 * chapga swipe = Bilmadim; yuqoriga chiqib ketish = Qiyin. Xuddi shu amallar
 * pastdagi tugmalar orqali ham bajariladi (zaxira va qulaylik uchun).
 */
export function Flashcard({ card, isRelearn, labels, onGrade }: FlashcardProps) {
  const [flipped, setFlipped] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-12, 0, 12]);
  const goodOpacity = useTransform(x, [30, 120], [0, 1]);
  const againOpacity = useTransform(x, [-120, -30], [1, 0]);

  const leavingRef = useRef(false);
  const mountedRef = useRef(true);
  const draggedRef = useRef(false);
  const onGradeRef = useRef(onGrade);

  // Talaffuz audiosini oldindan yuklaymiz: bosilganda ovoz kechikmasdan chiqadi.
  useEffect(() => {
    prefetchWordAudio(card.wordId, "word");
  }, [card.wordId]);

  useEffect(() => {
    onGradeRef.current = onGrade;
  }, [onGrade]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const toggleFlip = useCallback(() => {
    if (leavingRef.current) return;
    haptics.impact("light");
    setFlipped((value) => !value);
  }, []);

  const commit = useCallback(
    (grade: ReviewGrade) => {
      if (leavingRef.current) return;
      leavingRef.current = true;
      setLeaving(true);

      if (grade === "GOOD") haptics.notification("success");
      else if (grade === "HARD") haptics.impact("medium");
      else haptics.notification("warning");

      const exit =
        grade === "GOOD"
          ? animate(x, EXIT_DISTANCE, { duration: 0.2, ease: "easeIn" })
          : grade === "AGAIN"
            ? animate(x, -EXIT_DISTANCE, { duration: 0.2, ease: "easeIn" })
            : animate(y, -EXIT_DISTANCE, { duration: 0.2, ease: "easeIn" });

      void exit.then(() => {
        if (mountedRef.current) onGradeRef.current(grade);
      });
    },
    [x, y],
  );

  function handleDragEnd(_event: unknown, info: PanInfo) {
    // Click hodisasi drag'dan keyin ham ishga tushadi: qisqa vaqt bloklaymiz.
    window.setTimeout(() => {
      draggedRef.current = false;
    }, 60);

    const { x: dx } = info.offset;
    const { x: vx } = info.velocity;
    if (dx > SWIPE_DISTANCE || (dx > SWIPE_SOFT_DISTANCE && vx > SWIPE_VELOCITY)) {
      commit("GOOD");
    } else if (dx < -SWIPE_DISTANCE || (dx < -SWIPE_SOFT_DISTANCE && vx < -SWIPE_VELOCITY)) {
      commit("AGAIN");
    }
  }

  function handleFaceClick() {
    if (draggedRef.current) return;
    toggleFlip();
  }

  const kindBadge = card.isLeech ? (
    <Badge tone="warning">{labels.leechBadge}</Badge>
  ) : card.kind === "new" ? (
    <Badge tone="accent">{labels.newBadge}</Badge>
  ) : (
    <Badge tone="muted">{labels.reviewBadge}</Badge>
  );

  return (
    <div className="space-y-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        style={{ x, y, rotate, touchAction: "pan-y" }}
        drag={flipped && !leaving ? "x" : false}
        dragSnapToOrigin
        dragElastic={0.7}
        onDragStart={() => {
          draggedRef.current = true;
        }}
        onDragEnd={handleDragEnd}
        className="relative"
      >
        <div style={{ perspective: 1200 }}>
          <motion.div
            role="button"
            tabIndex={0}
            aria-label={flipped ? `${card.word}: ${card.translationUz}` : card.word}
            onClick={handleFaceClick}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                toggleFlip();
              }
            }}
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 26 }}
            style={{ transformStyle: "preserve-3d" }}
            className="relative h-[430px] w-full cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[28px]"
          >
            {/* Old tomon: rasm + so'z */}
            <div aria-hidden={flipped} className={FACE_CLASS} style={FACE_STYLE}>
              <div className="flex items-center gap-2">
                {kindBadge}
                {isRelearn ? <Badge tone="warning">{labels.relearnBadge}</Badge> : null}
              </div>
              <WordVisual card={card} className="mt-3 h-40" />
              <div className="mt-4 flex flex-1 flex-col items-center text-center">
                <h2 className="break-words text-[34px] font-bold leading-tight">{card.word}</h2>
                {card.transcription ? (
                  <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                    {card.transcription}
                  </p>
                ) : null}
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
                  {card.partOfSpeech}
                </p>
                <p className="mt-auto text-xs" style={{ color: "var(--text-secondary)" }}>
                  {labels.tapToFlip}
                </p>
              </div>
            </div>

            {/* Orqa tomon: tarjima + ma'no + misol */}
            <div
              aria-hidden={!flipped}
              className={cn(FACE_CLASS, "overflow-y-auto")}
              style={{ ...FACE_STYLE, transform: "rotateY(180deg)" }}
            >
              <WordVisual card={card} className="h-24 shrink-0" />
              <p className="mt-3 text-2xl font-bold leading-snug">{card.translationUz}</p>
              <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
                {card.word} · {card.partOfSpeech}
              </p>
              <p className="mt-3 text-sm leading-relaxed">{card.definitionEn}</p>
              <div className="mt-3 border-t pt-3" style={{ borderColor: "var(--border-subtle)" }}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm italic leading-relaxed">
                    &ldquo;{card.exampleSentence}&rdquo;
                  </p>
                  <button
                    type="button"
                    aria-label={labels.pronounce}
                    onClick={(event) => {
                      event.stopPropagation();
                      haptics.selection();
                      playWordAudio(card.wordId, "example", card.exampleSentence);
                    }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: "var(--bg-primary)", color: "var(--accent)" }}
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p
                  className="mt-1 text-xs leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {card.exampleTranslationUz}
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        <button
          type="button"
          aria-label={labels.pronounce}
          onClick={(event) => {
            event.stopPropagation();
            haptics.selection();
            playWordAudio(card.wordId, "word", card.word);
          }}
          className="absolute right-3 top-3 z-20 flex h-11 w-11 items-center justify-center rounded-full"
          style={{ backgroundColor: "var(--bg-primary)", color: "var(--accent)" }}
        >
          <Volume2 className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Swipe ko'rsatkichlari */}
        <motion.div
          aria-hidden="true"
          style={{ opacity: goodOpacity, color: "var(--success)", borderColor: "var(--success)" }}
          className="pointer-events-none absolute left-4 top-16 z-10 rounded-xl border-2 px-3 py-1 text-sm font-extrabold uppercase"
        >
          {labels.gradeGood}
        </motion.div>
        <motion.div
          aria-hidden="true"
          style={{ opacity: againOpacity, color: "var(--danger)", borderColor: "var(--danger)" }}
          className="pointer-events-none absolute right-4 top-16 z-10 rounded-xl border-2 px-3 py-1 text-sm font-extrabold uppercase"
        >
          {labels.gradeAgain}
        </motion.div>
      </motion.div>

      {flipped ? (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <IosButton variant="destructive" disabled={leaving} onClick={() => commit("AGAIN")}>
              {labels.gradeAgain}
            </IosButton>
            <IosButton variant="secondary" disabled={leaving} onClick={() => commit("HARD")}>
              {labels.gradeHard}
            </IosButton>
            <IosButton variant="primary" disabled={leaving} onClick={() => commit("GOOD")}>
              {labels.gradeGood}
            </IosButton>
          </div>
          <p className="text-center text-[11px]" style={{ color: "var(--text-secondary)" }}>
            {labels.swipeHint}
          </p>
        </div>
      ) : (
        <IosButton variant="secondary" fullWidth onClick={toggleFlip}>
          {labels.showAnswer}
        </IosButton>
      )}
    </div>
  );
}
