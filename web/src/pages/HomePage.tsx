import { useRef, useState } from "react";
import { Act1RadarCanvas } from "../components/Act1RadarCanvas";
import { Act2StoryThread } from "../components/Act2StoryThread";
import { Act3DualTrack } from "../components/Act3DualTrack";
import { Act4FledgeModal } from "../components/Act4FledgeModal";
import { MOCK_CONSTELLATIONS, type ConstellationStory, type LensCategory } from "../data/mockConstellations";

export function HomePage() {
  const [stories, setStories] = useState<ConstellationStory[]>(MOCK_CONSTELLATIONS);
  const [activeLens, setActiveLens] = useState<LensCategory>("all");
  const [fledgeStory, setFledgeStory] = useState<ConstellationStory | null>(null);
  const act3Ref = useRef<HTMLDivElement>(null);

  const featuredStory =
    [...stories].sort((a, b) => b.temperature - a.temperature || b.nodes.length - a.nodes.length)[0] ??
    stories[0];

  const handleWarmUp = (id: string) => {
    setStories((prev) =>
      prev.map((s) => (s.id === id ? { ...s, temperature: Math.min(40, s.temperature + 2) } : s))
    );
  };

  const handleMarkArchived = (id: string) => {
    setStories((prev) => prev.map((s) => (s.id === id ? { ...s, track: "archived" } : s)));
  };

  return (
    <div className="min-h-screen">
      <Act1RadarCanvas
        constellations={stories}
        activeLens={activeLens}
        onLensChange={setActiveLens}
        onScrollDown={() => act3Ref.current?.scrollIntoView({ behavior: "smooth" })}
      />

      <Act2StoryThread story={featuredStory} />

      <div ref={act3Ref}>
        <Act3DualTrack
          stories={stories}
          onWarmUp={handleWarmUp}
          onOpenFledge={setFledgeStory}
        />
      </div>

      <Act4FledgeModal
        story={fledgeStory}
        onClose={() => setFledgeStory(null)}
        onMarkArchived={handleMarkArchived}
      />
    </div>
  );
}
