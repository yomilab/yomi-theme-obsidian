---
title: On Reading Well in a Digital Vault
author: Sample Essay
date: 2026-12-24
tags:
  - reading
  - typography
  - book-notes
source: https://github.com/yomilab/yomi-theme-obsidian
status: reading
---

# On Reading Well in a Digital Vault

Reading on a screen rarely fails because of a single dramatic flaw. It fails by accumulation: a canvas slightly too bright, lines slightly too wide, chrome slightly too insistent, and headings shouting in five unrelated colors.

A good reading theme does the opposite. It steps out of the way so the eye moves smoothly from one sentence to the next, whether you are reading a short daily note or a four-thousand-word essay imported from [[Yomi Reader]] or [[Yomi Highlights]].

## Mixed Latin and CJK Rhythm

A reading vault is often bilingual. Long-form notes should keep steady vertical rhythm when English and CJK sit side by side:

好的阅读界面不会抢走文字的风头。纸张的温度、克制的留白、清晰但不刺眼的墨色对比，以及恰到好处的行距，让长时间阅读变得安静而自然。読書のためのテーマは、装飾ではなく呼吸を整える道具である。

## Highlights from Books

Highlights carry meaning across tools—from Kindle and Apple Books into Obsidian—so the five colors remain legible as gentle washes behind dark or light ink:

- ==Default yellow highlight: a passage worth keeping==
- <mark class="yomi-hl-blue">Blue highlight: a definition, concept, or factual reference</mark>
- <mark class="yomi-hl-pink">Pink highlight: a tension, question, or point of disagreement</mark>
- <mark class="yomi-hl-orange">Orange highlight: something to look up or verify later</mark>
- <mark class="yomi-hl-green">Green highlight: a crisp line worth quoting verbatim</mark>

## Excerpts, Callouts, and Notes

> Typography exists to honor content. The finest page layout is one you feel in your shoulders an hour into reading, long before you notice any rule or margin.[^1]

> [!note] Marginalia Note
> Callouts should read like quiet editorial sidebars—never heavy boxed cards stacked inside other cards.
>
> - Single-owner border and background
> - Generous optical corner clearance

> [!quote] Book Excerpt Callout
> "Readers do not want a cockpit. They want a quiet desk with good light."

### Quiet Structure and References

- [x] Verify body ink contrast on page and surface (`>= 7:1`)
- [x] Confirm all five highlight colors preserve readable ink (`>= 4.5:1`)
- [ ] Check live preview vs. reading view transition smoothness
- Unresolved link check: [[Future Reading Note]]

| Element | Reading Goal | Visual Weight |
| --- | --- | --- |
| Body prose | Sustained comfort over 30+ minutes | Primary |
| Headings (H1–H4) | Clear hierarchy via scale & rhythm | Calm, non-rainbow |
| Sidebars & tabs | Available without pulling focus | Subordinate |
| Inline `code` | Distinct without breaking sentence flow | Quiet |

```ts
export interface ReadingPreset {
  tone: 'washi' | 'ivory' | 'sepia' | 'sumi' | 'dusk';
  measureCh: 60 | 68 | 78;
  lineHeight: 1.5 | 1.65 | 1.8;
}
```

---

[^1]: Footnotes should remain compact, easy to scan at the bottom of a note, and clearly linked back to their citation in the prose.
