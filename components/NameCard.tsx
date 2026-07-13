"use client";

import { useEffect, useState } from "react";
import type { NameCandidate } from "@/lib/types";
import { GokakuDetail } from "@/components/GokakuBadge";
import { isFavorited, toggleFavorite } from "@/lib/favoritesStore";

export function NameCard({ candidate }: { candidate: NameCandidate }) {
  const [fav, setFav] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setFav(isFavorited(candidate.name, candidate.reading));
  }, [candidate.name, candidate.reading]);

  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-2">
            <h3 className="font-display text-3xl tracking-wide">
              {candidate.name}
            </h3>
            <span className="text-sm text-[#8a8178]">{candidate.reading}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#a89f92]">
            <span
              className="rounded-full border px-2 py-0.5"
              style={{ borderColor: "#efe8dc" }}
            >
              {candidate.source === "ai" ? "AI提案" : "辞書"}
            </span>
            {candidate.gokaku ? (
              <span>総画 {candidate.gokaku.soukaku.stroke}</span>
            ) : (
              <span>参考：画数 {candidate.strokeCount}画</span>
            )}
            {candidate.imageTags?.slice(0, 3).map((t) => (
              <span key={t} className="text-[#c98a4b]">
                #{t}
              </span>
            ))}
          </div>
        </div>
        <button
          aria-label="お気に入り"
          onClick={() => setFav(toggleFavorite(candidate))}
          className="shrink-0 text-2xl leading-none transition-transform hover:scale-110"
          style={{ color: fav ? "#c96b6b" : "#d8cfc0" }}
        >
          {fav ? "♥" : "♡"}
        </button>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-[#5c554c]">
        {candidate.reasonText}
      </p>

      {candidate.gokaku ? (
        <div className="mt-3">
          <button
            onClick={() => setOpen((v) => !v)}
            className="text-xs text-[#c98a4b] hover:underline"
          >
            {open ? "画数をとじる" : "五格を見る"}
          </button>
          {open && <GokakuDetail gokaku={candidate.gokaku} />}
        </div>
      ) : null}
    </div>
  );
}
