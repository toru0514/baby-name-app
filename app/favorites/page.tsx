"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Favorite } from "@/lib/types";
import {
  getFavorites,
  removeFavorite,
  updateMemo,
} from "@/lib/favoritesStore";
import { FortunePill } from "@/components/GokakuBadge";

export default function FavoritesPage() {
  const [favs, setFavs] = useState<Favorite[]>([]);

  const refresh = () => setFavs(getFavorites());

  useEffect(() => {
    refresh();
    window.addEventListener("nm-favorites-changed", refresh);
    return () => window.removeEventListener("nm-favorites-changed", refresh);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl">お気に入り</h1>
        <Link href="/" className="btn-ghost">
          名前をさがす
        </Link>
      </div>

      {favs.length === 0 ? (
        <div className="py-16 text-center text-[#a89f92]">
          まだお気に入りがありません。
          <br />
          候補の <span className="text-[#c96b6b]">♡</span> を押すと保存できます。
        </div>
      ) : (
        <div className="space-y-4">
          {favs.map((f) => (
            <div key={f.id} className="card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-2">
                    <h3 className="font-display text-2xl">{f.name}</h3>
                    <span className="text-sm text-[#8a8178]">{f.reading}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[#a89f92]">
                    {f.gokaku ? (
                      <>
                        <span>総画 {f.gokaku.soukaku.stroke}</span>
                        <FortunePill fortune={f.gokaku.overall} label="総合" />
                      </>
                    ) : (
                      <span>参考：画数 {f.strokeCount}画</span>
                    )}
                  </div>
                </div>
                <button
                  aria-label="削除"
                  onClick={() => removeFavorite(f.id)}
                  className="shrink-0 text-sm text-[#a89f92] hover:text-[#b05656]"
                >
                  削除
                </button>
              </div>

              {f.reasonText && (
                <p className="mt-2 text-sm leading-relaxed text-[#5c554c]">
                  {f.reasonText}
                </p>
              )}

              <div className="mt-3">
                <label className="mb-1 block text-xs text-[#a89f92]">
                  メモ（気に入った理由など）
                </label>
                <input
                  type="text"
                  defaultValue={f.memo ?? ""}
                  placeholder="◯◯だから気に入った"
                  onBlur={(e) => updateMemo(f.id, e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
