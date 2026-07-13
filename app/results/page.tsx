"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  GenerateRequest,
  GenerateResponse,
  NameCandidate,
  SortKey,
} from "@/lib/types";
import { NameCard } from "@/components/NameCard";

type SourceTab = "all" | "db" | "ai";

const FORTUNE_RANK = { great: 0, good: 1, bad: 2 } as const;

function sortClient(
  list: NameCandidate[],
  sortKey: SortKey,
  preferLuckyOnly: boolean
): NameCandidate[] {
  const arr = [...list];
  if (sortKey === "strokeAsc") {
    arr.sort((a, b) => a.strokeCount - b.strokeCount);
  } else if (sortKey === "newest") {
    arr.sort((a, b) => (a.source === b.source ? 0 : a.source === "ai" ? -1 : 1));
  } else {
    arr.sort((a, b) => {
      const fa = a.gokaku ? FORTUNE_RANK[a.gokaku.overall] : 1.5;
      const fb = b.gokaku ? FORTUNE_RANK[b.gokaku.overall] : 1.5;
      if (fa !== fb) return fa - fb;
      return a.strokeCount - b.strokeCount;
    });
  }
  if (preferLuckyOnly) {
    arr.sort((a, b) => {
      const ba = a.gokaku?.overall === "bad" ? 1 : 0;
      const bb = b.gokaku?.overall === "bad" ? 1 : 0;
      return ba - bb;
    });
  }
  return arr;
}

export default function ResultsPage() {
  const router = useRouter();
  const [req, setReq] = useState<GenerateRequest | null>(null);
  const [candidates, setCandidates] = useState<NameCandidate[]>([]);
  const [meta, setMeta] = useState<GenerateResponse["meta"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<SourceTab>("all");
  const [sortKey, setSortKey] = useState<SortKey>("lucky");

  const fetchCandidates = useCallback(
    async (request: GenerateRequest, mode: "initial" | "more") => {
      const isMore = mode === "more";
      isMore ? setLoadingMore(true) : setLoading(true);
      setError(null);
      try {
        const excludeNames = isMore ? candidates.map((c) => c.name) : [];
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...request, excludeNames, sortKey }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? `エラー (${res.status})`);
        }
        const data: GenerateResponse = await res.json();
        setMeta(data.meta);
        if (isMore) {
          setCandidates((prev) => {
            const seen = new Set(prev.map((c) => `${c.name}|${c.reading}`));
            const fresh = data.candidates.filter(
              (c) => !seen.has(`${c.name}|${c.reading}`)
            );
            return [...prev, ...fresh];
          });
        } else {
          setCandidates(data.candidates);
        }
      } catch (e: any) {
        setError(String(e?.message ?? e));
      } finally {
        isMore ? setLoadingMore(false) : setLoading(false);
      }
    },
    [candidates, sortKey]
  );

  useEffect(() => {
    const raw =
      typeof window !== "undefined"
        ? sessionStorage.getItem("nm_request")
        : null;
    const request: GenerateRequest = raw ? JSON.parse(raw) : {};
    setReq(request);
    fetchCandidates(request, "initial");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visible = useMemo(() => {
    const filtered =
      tab === "all" ? candidates : candidates.filter((c) => c.source === tab);
    return sortClient(filtered, sortKey, Boolean(req?.preferLuckyOnly));
  }, [candidates, tab, sortKey, req]);

  const counts = useMemo(
    () => ({
      all: candidates.length,
      db: candidates.filter((c) => c.source === "db").length,
      ai: candidates.filter((c) => c.source === "ai").length,
    }),
    [candidates]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl">名前候補</h1>
        <Link href="/" className="btn-ghost">
          条件を変える
        </Link>
      </div>

      {meta?.dataSource === "local" && (
        <p className="rounded-xl bg-[#faf7f1] px-4 py-2 text-xs text-[#8a8178]">
          内蔵の名前辞書から検索しています（Supabase 未接続）。
          {meta.aiUsed
            ? " AI提案も併用中。"
            : meta.aiError
              ? ` AI提案はスキップ：${meta.aiError}`
              : ""}
        </p>
      )}

      {/* タブ・並び替え */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["all", "db", "ai"] as SourceTab[]).map((t) => (
            <span
              key={t}
              className="chip"
              data-active={tab === t}
              onClick={() => setTab(t)}
            >
              {t === "all" ? "すべて" : t === "db" ? "辞書" : "AI提案"} (
              {counts[t]})
            </span>
          ))}
        </div>
        <select
          className="max-w-[10rem]"
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
        >
          <option value="lucky">吉数優先</option>
          <option value="strokeAsc">画数少ない順</option>
          <option value="newest">新着順</option>
        </select>
      </div>

      {loading ? (
        <div className="py-16 text-center text-[#a89f92]">
          <div className="font-display text-lg">候補を考えています…</div>
        </div>
      ) : error ? (
        <div className="rounded-xl bg-[#f9ecec] px-4 py-3 text-sm text-[#b05656]">
          {error}
        </div>
      ) : visible.length === 0 ? (
        <div className="py-16 text-center text-[#a89f92]">
          条件に合う候補が見つかりませんでした。条件をゆるめてお試しください。
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {visible.map((c) => (
            <NameCard key={`${c.name}|${c.reading}`} candidate={c} />
          ))}
        </div>
      )}

      {!loading && !error && req && (
        <div className="pt-2 text-center">
          <button
            className="btn-ghost"
            disabled={loadingMore}
            onClick={() => fetchCandidates(req, "more")}
          >
            {loadingMore ? "生成中…" : "もっと見る（AIで追加生成）"}
          </button>
        </div>
      )}
    </div>
  );
}
