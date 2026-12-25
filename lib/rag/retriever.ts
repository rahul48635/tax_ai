import { Document } from "@langchain/core/documents";
import { BaseRetriever } from "@langchain/core/retrievers";
import { PASSAGES, type Passage } from "./knowledge";

const STOP = new Set(
  "a an and are as at be by can do does for from how i if in is it my of on or that the this to up was what when which who why will with you your me should much".split(" "),
);
const words = (s: string) =>
  (s.toLowerCase().replace(/,/g, "").match(/[a-z0-9]+/g) ?? [])
    .filter((w) => !STOP.has(w))
    .map((w) => (w.length > 4 ? w.replace(/(ies|es|s)$/, "") : w));

/**
 * BM25 keyword search over the rule notes, as a LangChain retriever. The set is small and
 * full of exact terms such as "80D", which keyword search handles well. To use embeddings
 * later, replace this class with a vector store's retriever; nothing else has to change.
 */
export class RuleRetriever extends BaseRetriever {
  lc_namespace = ["tax_ai", "retrievers"];
  private docs = PASSAGES.map((p) => ({ p, terms: words(`${p.title} ${p.title} ${p.text}`) }));
  private average = this.docs.reduce((s, d) => s + d.terms.length, 0) / this.docs.length;

  constructor(private k = 4) {
    super();
  }

  search(query: string): Passage[] {
    const n = this.docs.length;
    const terms = [...new Set(words(query))];
    return this.docs
      .map(({ p, terms: t }) => {
        let score = 0;
        for (const term of terms) {
          const tf = t.filter((w) => w === term).length;
          if (!tf) continue;
          const df = this.docs.filter((d) => d.terms.includes(term)).length;
          const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
          score += (idf * tf * 2.2) / (tf + 1.2 * (0.25 + (0.75 * t.length) / this.average));
        }
        return { p, score };
      })
      .filter((x) => x.score > 1)
      .sort((a, b) => b.score - a.score)
      .slice(0, this.k)
      .map((x) => x.p);
  }

  async _getRelevantDocuments(query: string): Promise<Document[]> {
    return this.search(query).map(
      (p) => new Document({ pageContent: p.text, metadata: { id: p.id, title: p.title, source: p.source, url: p.url } }),
    );
  }
}
