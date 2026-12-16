/** Tiny BM25 index (no dependencies). The corpus is a few hundred short passages. */
import { tokenize } from './normalize';

export interface Doc { id: string; text: string; keys?: string }
export interface Hit { id: string; score: number; matched: string[] }

/** Adjacent word pairs ("اقصي_جهد") reward passages that use the same phrase. */
export function withBigrams(t: string[]) {
  const out = [...t];
  for (let i = 1; i < t.length; i++) out.push(`${t[i - 1]}_${t[i]}`);
  return out;
}

const K1 = 1.2;
const B = 0.75;

export class Bm25 {
  private tf: Map<string, number>[] = [];
  private len: number[] = [];
  private df = new Map<string, number>();
  private avg = 1;
  private docs: Doc[];
  constructor(docs: Doc[]) {
    this.docs = docs;
    for (const d of docs) {
      // Titles/keys count twice: they say what a passage is about.
      const keys = withBigrams(tokenize(d.keys ?? ''));
      const toks = [...withBigrams(tokenize(d.text)), ...keys, ...keys];
      const tf = new Map<string, number>();
      for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1);
      this.tf.push(tf);
      this.len.push(toks.length);
      for (const t of tf.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
    }
    this.avg = this.len.reduce((a, b) => a + b, 0) / Math.max(1, docs.length);
  }

  idf(t: string) {
    const n = this.docs.length;
    const df = this.df.get(t) ?? 0;
    return Math.log(1 + (n - df + 0.5) / (df + 0.5));
  }

  /** Query tokens that exist somewhere in the corpus. */
  known(tokens: string[]) {
    return tokens.filter((t) => this.df.has(t));
  }

  search(tokens: string[], boost?: (id: string) => number): Hit[] {
    const q = [...new Set(withBigrams(tokens))];
    const hits: Hit[] = [];
    this.docs.forEach((d, i) => {
      const tf = this.tf[i]!;
      let s = 0;
      const matched: string[] = [];
      for (const t of q) {
        const f = tf.get(t);
        if (!f) continue;
        matched.push(t);
        s += this.idf(t) * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * this.len[i]!) / this.avg)));
      }
      if (s > 0) hits.push({ id: d.id, score: s * (boost?.(d.id) ?? 1), matched });
    });
    return hits.sort((a, b) => b.score - a.score);
  }
}
