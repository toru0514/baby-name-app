"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Gender, Season, GenerateRequest } from "@/lib/types";

const GENDERS: { value: Gender; label: string }[] = [
  { value: "boy", label: "男の子" },
  { value: "girl", label: "女の子" },
  { value: "any", label: "どちらでも" },
];

const SEASONS: { value: Season; label: string }[] = [
  { value: "spring", label: "春" },
  { value: "summer", label: "夏" },
  { value: "autumn", label: "秋" },
  { value: "winter", label: "冬" },
];

export default function InputPage() {
  const router = useRouter();
  const [gender, setGender] = useState<Gender | undefined>();
  const [season, setSeason] = useState<Season | undefined>();
  const [birthMonth, setBirthMonth] = useState<number | undefined>();
  const [wish, setWish] = useState("");
  const [preferredKanji, setPreferredKanji] = useState("");
  const [preferredSound, setPreferredSound] = useState("");
  const [surname, setSurname] = useState("");
  const [preferLuckyOnly, setPreferLuckyOnly] = useState(false);
  const [useOldForm, setUseOldForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  function handleSubmit() {
    const req: GenerateRequest = {
      gender,
      season,
      birthMonth,
      wish: wish.trim() || undefined,
      preferredKanji: preferredKanji.trim() || undefined,
      preferredSound: preferredSound.trim() || undefined,
      surname: surname.trim() || undefined,
      preferLuckyOnly,
      useOldForm,
    };
    sessionStorage.setItem("nm_request", JSON.stringify(req));
    router.push("/results");
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="font-display text-2xl">生まれてくる子へ、名前を贈る</h1>
        <p className="mt-2 text-sm text-[#8a8178]">
          条件はすべて任意です。何も選ばなくても候補を見られます。
        </p>
      </div>

      {/* 性別 */}
      <section>
        <label className="mb-2 block text-sm font-medium">性別</label>
        <div className="flex flex-wrap gap-2">
          {GENDERS.map((g) => (
            <span
              key={g.value}
              className="chip"
              data-active={gender === g.value}
              onClick={() => setGender(gender === g.value ? undefined : g.value)}
            >
              {g.label}
            </span>
          ))}
        </div>
      </section>

      {/* 季節・生まれ月 */}
      <section>
        <label className="mb-2 block text-sm font-medium">
          生まれ月・季節
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {SEASONS.map((s) => (
            <span
              key={s.value}
              className="chip"
              data-active={season === s.value}
              onClick={() => setSeason(season === s.value ? undefined : s.value)}
            >
              {s.label}
            </span>
          ))}
          <select
            className="ml-1 max-w-[8rem]"
            value={birthMonth ?? ""}
            onChange={(e) =>
              setBirthMonth(e.target.value ? Number(e.target.value) : undefined)
            }
          >
            <option value="">月を選ぶ</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {m}月
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* 想い */}
      <section>
        <label className="mb-2 block text-sm font-medium">
          込めたい想い・イメージ
        </label>
        <textarea
          rows={3}
          value={wish}
          onChange={(e) => setWish(e.target.value)}
          placeholder="例：優しく人を包み込むような子に。芯の強さも持っていてほしい。"
        />
        <p className="mt-1 text-xs text-[#a89f92]">
          入力するとAIが想いを汲んだ候補も提案します（APIキー設定時）。
        </p>
      </section>

      {/* 漢字・音 */}
      <section>
        <label className="mb-2 block text-sm font-medium">使いたい漢字・音</label>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="text"
            value={preferredKanji}
            onChange={(e) => setPreferredKanji(e.target.value)}
            placeholder="漢字（例：陽）"
          />
          <input
            type="text"
            value={preferredSound}
            onChange={(e) => setPreferredSound(e.target.value)}
            placeholder="読み（例：はる）"
          />
        </div>
      </section>

      {/* 折りたたみ: 画数まで詳しく見る */}
      <section>
        <button
          onClick={() => setShowDetail((v) => !v)}
          className="text-sm text-[#c98a4b] hover:underline"
        >
          {showDetail ? "− 画数の設定をとじる" : "＋ 画数まで詳しく見る"}
        </button>
        {showDetail && (
          <div className="mt-3 space-y-3 rounded-2xl bg-[#faf7f1] p-4">
            <div>
              <label className="mb-1 block text-sm">苗字（画数計算用）</label>
              <input
                type="text"
                value={surname}
                onChange={(e) => setSurname(e.target.value)}
                placeholder="例：山田"
              />
              <p className="mt-1 text-xs text-[#a89f92]">
                入れると五格（人格・総格など）の本格判定を表示します。未入力なら名前単体の画数のみ参考表示。
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={preferLuckyOnly}
                onChange={(e) => setPreferLuckyOnly(e.target.checked)}
              />
              吉数を優先して並べる
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={useOldForm}
                onChange={(e) => setUseOldForm(e.target.checked)}
              />
              旧字体で画数を計算する
            </label>
          </div>
        )}
      </section>

      <div className="pt-2 text-center">
        <button className="btn-primary" onClick={handleSubmit}>
          候補を見る →
        </button>
      </div>
    </div>
  );
}
