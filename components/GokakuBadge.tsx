import type { Fortune, GokakuResult } from "@/lib/types";
import { FORTUNE_LABEL } from "@/lib/data/strokeFortune";

const FORTUNE_STYLE: Record<Fortune, string> = {
  great: "bg-[#e7f2ec] text-[#2f7a5e] border-[#bfe0d0]",
  good: "bg-[#fbf2e5] text-[#b07a3c] border-[#efd9bd]",
  bad: "bg-[#f9ecec] text-[#b05656] border-[#eacccc]",
};

export function FortunePill({
  fortune,
  label,
}: {
  fortune: Fortune;
  label?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${FORTUNE_STYLE[fortune]}`}
    >
      {label ? <span className="opacity-70">{label}</span> : null}
      {FORTUNE_LABEL[fortune]}
    </span>
  );
}

/** 五格の詳細表示(苗字入力時)。 */
export function GokakuDetail({ gokaku }: { gokaku: GokakuResult }) {
  const rows: { key: string; label: string; note: string }[] = [
    { key: "tenkaku", label: "天格", note: "家系運" },
    { key: "jinkaku", label: "人格", note: "性格・中年期" },
    { key: "chikaku", label: "地格", note: "幼少〜青年期" },
    { key: "gaikaku", label: "外格", note: "対人・社会運" },
    { key: "soukaku", label: "総格", note: "人生全体・晩年" },
  ];
  return (
    <div className="mt-3 rounded-xl bg-[#faf7f1] p-3">
      <div className="mb-2 flex items-center gap-2 text-xs text-[#8a8178]">
        <span>五格</span>
        {gokaku.usedOldForm && (
          <span className="rounded bg-white px-1.5 py-0.5">旧字体</span>
        )}
        <span className="ml-auto">
          総合 <FortunePill fortune={gokaku.overall} />
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1.5 text-center">
        {rows.map((r) => {
          const cell = (gokaku as any)[r.key];
          return (
            <div key={r.key} className="rounded-lg bg-white px-1 py-2">
              <div className="text-[10px] text-[#a89f92]">{r.label}</div>
              <div className="font-display text-lg leading-tight">
                {cell.stroke}
              </div>
              {/* 天格は個人の吉凶判断に使わない(参考のみ) */}
              {r.key !== "tenkaku" ? (
                <div className="mt-0.5">
                  <FortunePill fortune={cell.fortune} />
                </div>
              ) : (
                <div className="mt-0.5 text-[10px] text-[#c7bfb2]">参考</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
