import test from "node:test";
import assert from "node:assert/strict";

import { columnWidth, truncateColumns } from "../src/constants.js";

const legacyTruncateFit = (text, maxChars) => {
  const t = String(text);
  if (t.length <= maxChars) return t;
  return `${t.slice(0, Math.max(1, maxChars - 1))}…`;
};

// A surrogate is unpaired when it is not followed/preceded by its counterpart.
function hasUnpairedSurrogate(text) {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        i += 1;
        continue;
      }
      return true;
    }
    if (code >= 0xdc00 && code <= 0xdfff) return true;
  }
  return false;
}

test("ASCII truncation is identical to the legacy truncateFit", () => {
  const samples = ["", "short", "abcdef", "feat: add dashboard card", "a b c d e f g h"];
  const limits = [0, 1, 2, 3, 4, 5, 8, 24, 25, 100];
  for (const sample of samples) {
    for (const max of limits) {
      assert.equal(
        truncateColumns(sample, max),
        legacyTruncateFit(sample, max),
        `${JSON.stringify(sample)} @ ${max}`,
      );
    }
  }
});

test("text that already fits is returned unchanged", () => {
  assert.equal(truncateColumns("hello", 5), "hello");
  assert.equal(truncateColumns("한글", 4), "한글");
  assert.equal(truncateColumns("漢字テスト", 10), "漢字テスト");
  assert.equal(truncateColumns("😀🚀", 4), "😀🚀");
});

test("Hangul, CJK and kana count as two columns", () => {
  assert.equal(columnWidth("한글"), 4);
  assert.equal(columnWidth("漢字"), 4);
  assert.equal(columnWidth("かな"), 4);
  assert.equal(columnWidth("ＡＢ"), 4); // fullwidth forms U+FF21, U+FF22
  assert.equal(columnWidth("。"), 2); // CJK punctuation U+3002

  assert.equal(truncateColumns("한글", 3), "한…");
  assert.equal(truncateColumns("한글", 2), "…");
  assert.equal(truncateColumns("漢字テスト", 5), "漢字…");
});

test("emoji outside the BMP are never split at the cut point", () => {
  assert.equal(columnWidth("😀"), 2);
  assert.equal(truncateColumns("😀", 2), "😀");
  assert.equal(truncateColumns("😀😀😀", 5), "😀😀…");

  const text = "fix 🚀🚀 the 漢字 build 😀";
  for (let max = 1; max <= columnWidth(text) + 2; max += 1) {
    const out = truncateColumns(text, max);
    assert.ok(!hasUnpairedSurrogate(out), `unpaired surrogate at max ${max}: ${JSON.stringify(out)}`);
    if (out.endsWith("…")) {
      assert.deepEqual([...out.slice(0, -1)], [...text].slice(0, [...out.slice(0, -1)].length));
    }
  }
});

test("mixed ASCII, wide and zero-width text honours the column budget", () => {
  assert.equal(truncateColumns("ab한글cd", 6), "ab한…");
  assert.equal(truncateColumns("AB漢字", 4), "AB…");
  assert.equal(columnWidth("é"), 1); // combining acute
  assert.equal(columnWidth("👨‍👩"), 4); // ZWJ adds no width
  assert.equal(columnWidth("❤️"), 2); // variation selector adds no width
  assert.equal(truncateColumns("ééé", 2), "é…");
});

test("truncated output never exceeds the column budget", () => {
  const samples = [
    "plain ascii text",
    "한글 테스트 😀🚀",
    "こんにちは世界",
    "🎉🎉🎉🎉🎉",
    "feat: 漢字 UI を追加 😀",
  ];
  for (const sample of samples) {
    for (let max = 2; max <= 24; max += 1) {
      const out = truncateColumns(sample, max);
      assert.ok(
        columnWidth(out) <= max,
        `${JSON.stringify(sample)} @ ${max} -> ${JSON.stringify(out)} (${columnWidth(out)} columns)`,
      );
    }
  }
});

test("decomposed (NFD) Hangul is as wide as the composed syllables", () => {
  const composed = "한글 커밋 메시지";
  const decomposed = composed.normalize("NFD");
  assert.notEqual(decomposed, composed);
  assert.equal(columnWidth(decomposed), columnWidth(composed));
  assert.equal(truncateColumns(decomposed, 8).normalize("NFC"), truncateColumns(composed, 8));
});
