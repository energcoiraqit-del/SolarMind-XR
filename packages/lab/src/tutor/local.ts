/**
 * The on-device tutor answer with semantic search when the model is available (15/12/2026).
 * Order: safety/language gate → reviewed intent answers → keyword + semantic (hybrid) search → threshold.
 * A question the gate refuses is never given to the model. Without the model this is exactly answer().
 */
import { answer, answerWith, gate, intentFaq, type TutorAnswer, type TutorCtx } from './retrieval';
import { semanticSims } from './semantic';

export async function answerLocal(q: string, ctx: TutorCtx = {}): Promise<TutorAnswer> {
  const g = gate(q, ctx.audience);
  if (g) return g;
  if (intentFaq(q)) return answer(q, ctx);
  return answerWith(q, ctx, await semanticSims(q));
}
