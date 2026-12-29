import type { ArticleAppearance, ArticleBlock, ArticleDocument } from "../../../../../lib/article-document";

export type ArticleDocumentAction =
  | { type: "replace"; document: ArticleDocument }
  | { type: "update_appearance"; appearance: Partial<ArticleAppearance> }
  | { type: "add_block"; block: ArticleBlock; index?: number }
  | { type: "update_block"; index: number; block: ArticleBlock }
  | { type: "remove_block"; index: number }
  | { type: "move_block"; from: number; to: number };

export function articleDocumentReducer(
  state: ArticleDocument,
  action: ArticleDocumentAction
): ArticleDocument {
  switch (action.type) {
    case "replace":
      return action.document;
    case "update_appearance":
      return {
        ...state,
        appearance: { ...state.appearance, ...action.appearance },
      };
    case "add_block": {
      const index = Math.max(0, Math.min(action.index ?? state.blocks.length, state.blocks.length));
      return {
        ...state,
        blocks: [...state.blocks.slice(0, index), action.block, ...state.blocks.slice(index)],
      };
    }
    case "update_block": {
      if (action.index < 0 || action.index >= state.blocks.length) return state;
      const blocks = state.blocks.slice();
      blocks[action.index] = action.block;
      return { ...state, blocks };
    }
    case "remove_block": {
      if (state.blocks.length <= 1 || action.index < 0 || action.index >= state.blocks.length) return state;
      return {
        ...state,
        blocks: state.blocks.filter((_, idx) => idx !== action.index),
      };
    }
    case "move_block": {
      const { from, to } = action;
      if (
        from === to ||
        from < 0 ||
        to < 0 ||
        from >= state.blocks.length ||
        to >= state.blocks.length
      ) {
        return state;
      }
      const blocks = state.blocks.slice();
      const [moved] = blocks.splice(from, 1);
      if (!moved) return state;
      blocks.splice(to, 0, moved);
      return { ...state, blocks };
    }
  }
}
