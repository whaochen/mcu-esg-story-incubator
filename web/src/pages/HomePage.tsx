import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Act1RadarCanvas } from "../components/Act1RadarCanvas";
import { Act2StoryThread } from "../components/Act2StoryThread";
import { Act3DualTrack } from "../components/Act3DualTrack";
import { CriteriaSummaryCard, DEFAULT_CRITERIA, type StoryCriteria } from "../components/CriteriaSummaryCard";
import { StoryFilterBar, type MaturityFilter } from "../components/StoryFilterBar";
import { BlindSpotRescueCard } from "../components/BlindSpotRescueCard";
import { getRelatedSynonyms } from "../data/synonymMap";
import { MOCK_CONSTELLATIONS, type ConstellationStory, type LensCategory } from "../data/mockConstellations";

export function HomePage() {
  const [stories, setStories] = useState<ConstellationStory[]>(MOCK_CONSTELLATIONS);
  const [criteria, setCriteria] = useState<StoryCriteria>(DEFAULT_CRITERIA);
  const [corpusTotal, setCorpusTotal] = useState<number>(20561);
  const [activeLens, setActiveLens] = useState<LensCategory>("all");

  // Phase 1 篩選與檢索狀態
  const [query, setQuery] = useState("");
  const [campusFilter, setCampusFilter] = useState("全部校區");
  const [maturityFilter, setMaturityFilter] = useState<MaturityFilter>("all");

  const act3Ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/dry_run_50.json")
      .then((r) =>
        r.ok
          ? (r.json() as Promise<{
              corpus_total?: number;
              criteria?: StoryCriteria;
              stories?: ConstellationStory[];
            }>)
          : null
      )
      .then((data) => {
        if (data?.corpus_total) setCorpusTotal(data.corpus_total);
        if (data?.criteria) setCriteria(data.criteria);
        if (data?.stories && data.stories.length > 0) setStories(data.stories);
      })
      .catch(() => {});
  }, []);

  const featuredStory =
    [...stories].sort((a, b) => b.temperature - a.temperature || b.nodes.length - a.nodes.length)[0] ??
    stories[0];

  const filteredStories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stories.filter((s) => {
      if (campusFilter !== "全部校區") {
        const cText = (s.campus || "").toLowerCase();
        if (!cText.includes(campusFilter.toLowerCase())) return false;
      }

      const isMature = (s.yearEnd - s.yearStart + 1 >= 3 && s.temperature >= 40) || s.track === "express";
      if (maturityFilter === "mature" && !isMature) return false;
      if (maturityFilter === "sprouting" && isMature) return false;

      if (q) {
        const haystack = [
          s.title,
          s.subtitle,
          s.draftExcerpt,
          s.campus,
          s.department,
          ...(s.griTags || []),
          ...(s.starsTags || []),
          ...(s.nodes || []).map((n) => n.title),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [stories, query, campusFilter, maturityFilter]);

  const hasActiveFilter = query.trim() !== "" || campusFilter !== "全部校區" || maturityFilter !== "all";
  const showRescueCard = hasActiveFilter && filteredStories.length < 3;
  const synonymSuggestions = useMemo(
    () => (showRescueCard ? getRelatedSynonyms(query, campusFilter) : []),
    [showRescueCard, query, campusFilter]
  );

  const handleResetFilters = () => {
    setQuery("");
    setCampusFilter("全部校區");
    setMaturityFilter("all");
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Act1RadarCanvas
        constellations={stories}
        activeLens={activeLens}
        onLensChange={setActiveLens}
        onScrollDown={() => act3Ref.current?.scrollIntoView({ behavior: "smooth" })}
        corpusTotal={corpusTotal}
      />

      <Act2StoryThread story={featuredStory} />

      <div ref={act3Ref}>
        <CriteriaSummaryCard criteria={criteria} />

        <StoryFilterBar
          query={query}
          onQueryChange={setQuery}
          campus={campusFilter}
          onCampusChange={setCampusFilter}
          maturity={maturityFilter}
          onMaturityChange={setMaturityFilter}
          filteredCount={filteredStories.length}
          totalCount={stories.length}
          onReset={handleResetFilters}
        />

        {showRescueCard && (
          <BlindSpotRescueCard
            filteredCount={filteredStories.length}
            suggestions={synonymSuggestions}
            maturity={maturityFilter}
            onSelectSuggestion={(term) => setQuery(term)}
            onSwitchToSprouting={() => setMaturityFilter("sprouting")}
            onReset={handleResetFilters}
          />
        )}

        {filteredStories.length === 0 ? (
          <div className="max-w-3xl mx-auto px-6 py-20 text-center space-y-4">
            <p className="text-base font-serif text-stone-600">
              目前沒有符合條件的故事線，請嘗試調整關鍵字或校區條件。
            </p>
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1F2937] text-white text-sm font-medium hover:bg-stone-800 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>一鍵清除所有篩選條件</span>
            </button>
          </div>
        ) : (
          <Act3DualTrack stories={filteredStories} />
        )}
      </div>
    </div>
  );
}
