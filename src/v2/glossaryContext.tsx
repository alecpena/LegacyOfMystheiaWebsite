import { createContext, useContext, useMemo } from 'react';
import { articleById } from '../data/archive';
import { useUI } from '../data/audience';
import { GLOSSARY } from './config';
import { blockStrings, NO_GLOSSARY, planGlossary, type GlossaryPlan } from './glossary';
import type { Block } from '../types/article';

const GlossaryContext = createContext<GlossaryPlan>(NO_GLOSSARY);
export const useGlossary = (): GlossaryPlan => useContext(GlossaryContext);

/**
 * Gives every InlineText below it a glossary plan for this page: the first plain mention of each lore term becomes a
 * preview link. Pass the blocks in reading order; strings outside them are left alone.
 */
export function GlossaryScope({ selfId, blocks, children }: { selfId: string | null; blocks: Block[]; children: React.ReactNode }) {
  const { hrefFor } = useUI();
  const plan = useMemo(() => planGlossary(
    selfId,
    blocks.flatMap(blockStrings),
    GLOSSARY,
    (id) => { const a = articleById.get(id); return !!a && hrefFor(a) !== null; },
  ), [selfId, blocks, hrefFor]);
  return <GlossaryContext.Provider value={plan}>{children}</GlossaryContext.Provider>;
}
