import { useEffect, useState, type SetStateAction } from "react";
import { MAX_RESEARCH_LINKS } from "../lib/constants";
import { loadPreferences, savePreferences } from "../lib/preferences";
import { makeId } from "../lib/ids";
import type { Preferences, ResearchLink, Theme } from "../types";

type ArticlePreferencesState = {
  theme: Theme;
  topic: string;
  audience: string;
  tone: string;
  instructions: string;
  keywords: string;
  researchLinks: ResearchLink[];
};

function initPreferencesState(storageKey: string | null): ArticlePreferencesState {
  const saved = loadPreferences(storageKey);
  const safeLinks = Array.isArray(saved.researchLinks)
    ? saved.researchLinks
        .slice(0, MAX_RESEARCH_LINKS)
        .filter((entry) => entry && typeof entry.url === "string")
    : [];

  return {
    theme: saved.theme === "light" ? "light" : "dark",
    topic: typeof saved.topic === "string" ? saved.topic : "",
    audience: typeof saved.audience === "string" ? saved.audience : "",
    tone: typeof saved.tone === "string" ? saved.tone : "",
    instructions: typeof saved.instructions === "string" ? saved.instructions : "",
    keywords: typeof saved.keywords === "string" ? saved.keywords : "",
    researchLinks: safeLinks.map((entry) => ({
      id: makeId(),
      url: entry.url,
      notes: typeof entry.notes === "string" ? entry.notes.slice(0, 500) : "",
    })),
  };
}

function serializePreferences(
  state: ArticlePreferencesState,
  researchLinks: Preferences["researchLinks"],
): Preferences {
  return {
    theme: state.theme,
    topic: state.topic,
    audience: state.audience,
    tone: state.tone,
    instructions: state.instructions,
    keywords: state.keywords,
    researchLinks,
  };
}

export function useArticlePreferences(memberId: string) {
  const storageKey = memberId ? "wix-blog-generator:preferences:v1:" + memberId : null;
  const [state, setState] = useState<ArticlePreferencesState>(() => initPreferencesState(storageKey));

  useEffect(() => {
    savePreferences(
      storageKey,
      serializePreferences(
        state,
        state.researchLinks
          .map((link) => ({ url: link.url, notes: link.notes }))
          .filter((link) => link.url.trim()),
      ),
    );
  }, [storageKey, state]);

  const setTheme = (next: SetStateAction<Theme>) => {
    setState((current) => ({
      ...current,
      theme: typeof next === "function" ? next(current.theme) : next,
    }));
  };

  const setField = <K extends "topic" | "audience" | "tone" | "instructions" | "keywords">(
    field: K,
    value: string,
  ) => {
    setState((current) => (current[field] === value ? current : { ...current, [field]: value }));
  };

  const updateResearchLink = (id: string, field: "url" | "notes", value: string) => {
    setState((current) => ({
      ...current,
      researchLinks: current.researchLinks.map((link) =>
        link.id === id ? { ...link, [field]: value } : link,
      ),
    }));
  };

  const addResearchLink = () => {
    setState((current) => {
      if (current.researchLinks.length >= MAX_RESEARCH_LINKS) return current;
      return {
        ...current,
        researchLinks: [...current.researchLinks, { id: makeId(), url: "", notes: "" }],
      };
    });
  };

  const removeResearchLink = (id: string) => {
    setState((current) => ({
      ...current,
      researchLinks: current.researchLinks.filter((link) => link.id !== id),
    }));
  };

  const saveNow = (
    links: Preferences["researchLinks"] = state.researchLinks.map(
      (link) => ({ url: link.url, notes: link.notes }),
    ),
  ) => {
    savePreferences(storageKey, serializePreferences(state, links));
  };

  return {
    theme: state.theme,
    setTheme,
    topic: state.topic,
    setTopic: (value: string) => setField("topic", value),
    audience: state.audience,
    setAudience: (value: string) => setField("audience", value),
    tone: state.tone,
    setTone: (value: string) => setField("tone", value),
    instructions: state.instructions,
    setInstructions: (value: string) => setField("instructions", value),
    keywords: state.keywords,
    setKeywords: (value: string) => setField("keywords", value),
    researchLinks: state.researchLinks,
    updateResearchLink,
    addResearchLink,
    removeResearchLink,
    saveNow,
  };
}
