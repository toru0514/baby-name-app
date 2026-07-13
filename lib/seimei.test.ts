import { describe, it, expect } from "vitest";
import {
  charStroke,
  nameStrokeCount,
  calcGokaku,
  stringStrokes,
} from "./seimei";
import { normalizeStroke, fortuneOf } from "./data/strokeFortune";

describe("charStroke", () => {
  it("漢字の新字体画数を返す", () => {
    expect(charStroke("山")).toBe(3);
    expect(charStroke("田")).toBe(5);
    expect(charStroke("太")).toBe(4);
    expect(charStroke("郎")).toBe(9);
    expect(charStroke("陽")).toBe(12);
  });
  it("旧字体オプションで旧字体画数を返す", () => {
    expect(charStroke("沢")).toBe(7);
    expect(charStroke("沢", true)).toBe(17); // 澤
  });
  it("ひらがなの画数を返す", () => {
    expect(charStroke("あ")).toBe(3);
    expect(charStroke("し")).toBe(1);
  });
  it("辞書に無い文字は null", () => {
    expect(charStroke("𠮷")).toBeNull();
  });
});

describe("nameStrokeCount", () => {
  it("名前単体の総画数(地格ベース)", () => {
    expect(nameStrokeCount("太郎")).toBe(13); // 4+9
    expect(nameStrokeCount("陽")).toBe(12);
  });
});

describe("stringStrokes", () => {
  it("不明文字を含むと hasUnknown=true", () => {
    const r = stringStrokes("山𠮷");
    expect(r.hasUnknown).toBe(true);
    expect(r.perChar).toEqual([3, 0]);
  });
});

describe("calcGokaku (山田 太郎)", () => {
  const g = calcGokaku("山田", "太郎");
  it("天格 = 苗字合計 = 8", () => expect(g.tenkaku.stroke).toBe(8));
  it("地格 = 名前合計 = 13", () => expect(g.chikaku.stroke).toBe(13));
  it("人格 = 田(5)+太(4) = 9", () => expect(g.jinkaku.stroke).toBe(9));
  it("総格 = 21", () => expect(g.soukaku.stroke).toBe(21));
  it("外格 = 天格+地格-人格 = 12", () => expect(g.gaikaku.stroke).toBe(12));
});

describe("calcGokaku 霊数補正 (1文字姓 + 1文字名)", () => {
  const g = calcGokaku("山", "陽");
  it("天格 = 山(3)+霊数(1) = 4", () => expect(g.tenkaku.stroke).toBe(4));
  it("地格 = 陽(12)+霊数(1) = 13", () => expect(g.chikaku.stroke).toBe(13));
  it("人格 = 山(3)+陽(12) = 15 (霊数は含めない)", () =>
    expect(g.jinkaku.stroke).toBe(15));
  it("総格 = 実画数 15", () => expect(g.soukaku.stroke).toBe(15));
  it("外格 = 4+13-15 = 2", () => expect(g.gaikaku.stroke).toBe(2));
});

describe("旧字体計算", () => {
  it("沢田 → 澤(17)+田(5) の天格", () => {
    const shin = calcGokaku("沢田", "太郎");
    const kyu = calcGokaku("沢田", "太郎", true);
    expect(shin.tenkaku.stroke).toBe(12); // 7+5
    expect(kyu.tenkaku.stroke).toBe(22); // 17+5
    expect(kyu.usedOldForm).toBe(true);
  });
});

describe("normalizeStroke", () => {
  it("81以下はそのまま", () => expect(normalizeStroke(21)).toBe(21));
  it("81超は81で割った余り", () => expect(normalizeStroke(85)).toBe(4));
  it("余り0は81", () => expect(normalizeStroke(162)).toBe(81));
});

describe("fortuneOf", () => {
  it("大吉数", () => expect(fortuneOf(21)).toBe("great"));
  it("吉数", () => expect(fortuneOf(17)).toBe("good"));
  it("凶数", () => expect(fortuneOf(9)).toBe("bad"));
  it("81超も正規化して判定", () => expect(fortuneOf(102)).toBe(fortuneOf(21)));
});
