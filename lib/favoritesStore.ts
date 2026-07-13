"use client";

import type { Favorite, NameCandidate } from "@/lib/types";

// お気に入りは localStorage に保存する(APIキー不要で動作させるため)。
// 設計書の nm_favorites 相当を非正規化コピーとして保持する。

const KEY = "nm_favorites";

function read(): Favorite[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as Favorite[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(list: Favorite[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event("nm-favorites-changed"));
}

function genId(): string {
  // crypto.randomUUID が使える環境ではそれを、なければ簡易生成
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

export function getFavorites(): Favorite[] {
  return read().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** 名前(＋読み)で既にお気に入り登録済みか。 */
export function isFavorited(name: string, reading: string): boolean {
  return read().some((f) => f.name === name && f.reading === reading);
}

/** 候補をお気に入りに追加(非正規化コピー)。既存なら何もしない。 */
export function addFavorite(c: NameCandidate): Favorite | null {
  const list = read();
  if (list.some((f) => f.name === c.name && f.reading === c.reading)) return null;
  const fav: Favorite = {
    id: genId(),
    name: c.name,
    reading: c.reading,
    reasonText: c.reasonText,
    strokeCount: c.strokeCount,
    gokaku: c.gokaku,
    memo: "",
    createdAt: new Date().toISOString(),
  };
  write([fav, ...list]);
  return fav;
}

/** name+reading で判定してトグルする。 */
export function toggleFavorite(c: NameCandidate): boolean {
  const list = read();
  const idx = list.findIndex((f) => f.name === c.name && f.reading === c.reading);
  if (idx >= 0) {
    list.splice(idx, 1);
    write(list);
    return false;
  }
  addFavorite(c);
  return true;
}

export function removeFavorite(id: string): void {
  write(read().filter((f) => f.id !== id));
}

export function updateMemo(id: string, memo: string): void {
  const list = read();
  const f = list.find((x) => x.id === id);
  if (f) {
    f.memo = memo;
    write(list);
  }
}
