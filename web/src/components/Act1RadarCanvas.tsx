import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, RotateCw, Sparkles } from "lucide-react";
import type { ConstellationStory, LensCategory } from "../data/mockConstellations";

interface Act1RadarCanvasProps {
  constellations: ConstellationStory[];
  activeLens: LensCategory;
  onLensChange: (lens: LensCategory) => void;
  onScrollDown: () => void;
  corpusTotal?: number;
}

const CAMPUSES = ["桃園校區", "台北校區", "金門分部", "美國分校", "跨校區"] as const;

const LENS_OPTIONS: { id: LensCategory; label: string }[] = [
  { id: "all", label: "全校視角" },
  { id: "local", label: "地方創生" },
  { id: "netzero", label: "淨零校園" },
  { id: "global", label: "跨國共融" },
  { id: "ten_powers", label: "十力教育" },
];

function campusToRatioY(campus: string): number {
  const idx = CAMPUSES.indexOf(campus as (typeof CAMPUSES)[number]);
  return idx === -1 ? 0.78 : 0.2 + idx * 0.14;
}

function yearToRatioX(year: number): number {
  const clamped = Math.max(2016, Math.min(2026, year));
  return 0.08 + ((clamped - 2016) / 10) * 0.84;
}

interface TooltipState {
  x: number;
  y: number;
  year: number;
  campus: string;
  title: string;
}

export function Act1RadarCanvas({
  constellations,
  activeLens,
  onLensChange,
  onScrollDown,
  corpusTotal = 20561,
}: Act1RadarCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [replayCount, setReplayCount] = useState(0);
  const [scanYear, setScanYear] = useState(2016);
  const [articleCount, setArticleCount] = useState(0);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const visibleConstellations = useMemo(() => {
    if (activeLens === "all") return constellations;
    return constellations.filter((c) => c.lens === activeLens);
  }, [constellations, activeLens]);

  // 計算當前可見節點的螢幕座標供 Hover 偵測
  const nodePositionsRef = useRef<Array<{ x: number; y: number; year: number; campus: string; title: string }>>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // 2,500 顆發光微粒（每顆代表約 8-10 篇報導）
    const particles = Array.from({ length: 2500 }, (_, i) => {
      const rx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const ry = ((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1;
      const band = (i % 5) * 0.14 + 0.2 + (ry - 0.5) * 0.12;
      return {
        rx: 0.04 + rx * 0.92,
        ry: Math.max(0.08, Math.min(0.9, band)),
        size: i % 3 === 0 ? 1.5 : 0.9,
      };
    });

    const startTime = performance.now();
    const scanDuration = 3500; // 規格：3.5 秒物理連動顯影

    const render = (now: number) => {
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      const elapsed = now - startTime;
      const rawProgress = Math.min(1, elapsed / scanDuration);
      const isCruising = elapsed > scanDuration;
      const scanX = rawProgress * w;

      // 更新年份游標 (2016 -> 2026) 與中央計數 (0 -> corpusTotal)
      setScanYear(Math.min(2026, Math.round(2016 + rawProgress * 10)));
      setArticleCount(Math.round(rawProgress * corpusTotal));

      ctx.clearRect(0, 0, w, h);

      // 繪製 2,500 顆微粒
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const px = p.rx * w;
        const py = p.ry * h;
        const distFromBeam = scanX - px;

        let alpha = 0.15; // 初始暗淡待命
        if (!isCruising) {
          if (distFromBeam >= 0 && distFromBeam < 24) {
            alpha = 0.85; // 掃過瞬間集體閃亮
          } else if (distFromBeam >= 24) {
            alpha = 0.12; // 掃過後雜訊降為 0.12
          }
        } else {
          alpha = 0.12;
        }

        ctx.fillStyle = `rgba(226, 232, 240, ${alpha})`;
        ctx.fillRect(px, py, p.size, p.size);
      }

      // 繪製弧形貝茲發光連線與高亮星群節點
      const currentNodes: Array<{ x: number; y: number; year: number; campus: string; title: string }> = [];
      visibleConstellations.forEach((story) => {
        const py = campusToRatioY(story.campus) * h;
        const pts = story.nodes.map((n) => ({
          x: yearToRatioX(n.year) * w,
          y: py,
          year: n.year,
          campus: story.campus,
          title: n.title,
        }));

        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          if (!isCruising && scanX < a.x) continue;

          const midX = (a.x + b.x) / 2;
          const midY = a.y - 28 - (i % 2) * 16;

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(midX, midY, b.x, b.y);
          ctx.strokeStyle = "rgba(245, 158, 11, 0.65)";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        pts.forEach((pt) => {
          if (!isCruising && scanX < pt.x) return;
          currentNodes.push(pt);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = story.track === "express" ? "#10B981" : "#F59E0B";
          ctx.shadowColor = story.track === "express" ? "#10B981" : "#F59E0B";
          ctx.shadowBlur = 14;
          ctx.fill();
          ctx.shadowBlur = 0;
        });
      });
      nodePositionsRef.current = currentNodes;

      // 120px 漸層拖尾光束 + 2px 高亮琥珀金線（結束後轉為待機巡航微弱脈衝）
      if (!isCruising) {
        const grad = ctx.createLinearGradient(scanX - 120, 0, scanX, 0);
        grad.addColorStop(0, "rgba(245, 158, 11, 0)");
        grad.addColorStop(1, "rgba(245, 158, 11, 0.25)");
        ctx.fillStyle = grad;
        ctx.fillRect(scanX - 120, 0, 120, h);

        ctx.fillStyle = "#F59E0B";
        ctx.fillRect(scanX - 1, 0, 2, h);
      } else {
        // 待機巡航微弱脈衝
        const pulseX = ((elapsed - scanDuration) * 0.04) % (w + 120);
        const grad = ctx.createLinearGradient(pulseX - 120, 0, pulseX, 0);
        grad.addColorStop(0, "rgba(245, 158, 11, 0)");
        grad.addColorStop(1, "rgba(245, 158, 11, 0.08)");
        ctx.fillStyle = grad;
        ctx.fillRect(pulseX - 120, 0, 120, h);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [activeLens, replayCount, visibleConstellations]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const hit = nodePositionsRef.current.find((n) => Math.hypot(n.x - mx, n.y - my) < 14);
    setTooltip(hit ? { ...hit, x: mx, y: my } : null);
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTooltip(null)}
      className="relative w-screen h-screen min-h-[720px] overflow-hidden bg-[#0B1120] text-[#F8FAFC] flex flex-col justify-between"
    >
      {/* 頂部刊頭與年份游標 / 重新探勘按鈕（預留頂部空間避開右上角懸浮導覽膠囊） */}
      <div className="relative z-20 max-w-6xl w-full mx-auto px-6 pt-16 sm:pt-14 flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
        <span className="font-medium tracking-widest uppercase text-[#10B981]">
          MCU ESG Story Incubator
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-amber-400">2016 ➔ {scanYear}</span>
          <button
            onClick={() => setReplayCount((c) => c + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/20 text-white hover:bg-white/10 transition whitespace-nowrap"
          >
            <RotateCw className="w-3 h-3" />
            <span>⟳ 重新雷達探勘</span>
          </button>
        </div>
      </div>

      {/* Canvas 高密度星海 */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Hover Tooltip */}
      {tooltip && (
        <div
          style={{ left: tooltip.x + 12, top: tooltip.y - 12 }}
          className="absolute z-30 pointer-events-none bg-slate-900/95 border border-amber-500/40 rounded-lg px-3 py-2 text-xs shadow-lg max-w-xs"
        >
          <p className="text-amber-400 font-mono">{tooltip.year} · {tooltip.campus}</p>
          <p className="text-white font-medium mt-0.5">{tooltip.title}</p>
        </div>
      )}

      {/* 前景主標題（柔和深色徑向遮罩 + 單行不折行） */}
      <div
        className="relative z-20 max-w-4xl mx-auto px-6 text-center my-auto py-16"
        style={{
          background: "radial-gradient(circle, rgba(11,17,32,0.85) 0%, rgba(11,17,32,0) 70%)",
        }}
      >
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs text-[#F59E0B] mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          <span>十年校園記憶星圖 · 已掃描 {articleCount.toLocaleString()} 篇報導</span>
        </div>
        <h1 className="font-serif font-bold tracking-tight leading-tight text-3xl md:text-5xl text-[#F8FAFC]">
          <span className="block md:whitespace-nowrap">過去十年，銘傳做了 {corpusTotal.toLocaleString()} 件事。</span>
          <span className="block md:whitespace-nowrap text-[#F59E0B] mt-2">
            它們一直都在，只是還沒被串起來。
          </span>
        </h1>
        <p className="mt-6 text-sm sm:text-base text-[#94A3B8] max-w-xl mx-auto leading-relaxed">
          從《銘傳一週》的日常報導出發，我們將散落於四個校區的微光連成星群，讓真實發生過的永續行動，成為可以被世界看見的故事。
        </p>
      </div>

      {/* 底部控制列 */}
      <div className="relative z-20 max-w-6xl w-full mx-auto px-6 pb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center justify-center gap-1 bg-white/10 backdrop-blur border border-white/15 rounded-full p-1.5">
          {LENS_OPTIONS.map((opt) => {
            const active = activeLens === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => onLensChange(opt.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-300 ${
                  active ? "bg-[#F59E0B] text-[#0B1120] shadow-xs" : "text-slate-200 hover:bg-white/10"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <button
          onClick={onScrollDown}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/5 text-white text-xs font-medium hover:bg-white/15 transition"
          style={{ border: "1px solid rgba(255,255,255,0.4)" }}
        >
          <span>進入雙軌故事孵化室</span>
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
