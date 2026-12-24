import { useState } from "react";
import { ChevronDown, ChevronUp, ExternalLink, ShieldAlert, CheckCircle2, HelpCircle, MinusCircle } from "lucide-react";
import type { ContinuityStatus, StoryContinuityReport } from "../utils/continuityEvaluator";

function statusBadgeClass(status: ContinuityStatus): string {
  switch (status) {
    case "有佐證":
      return "bg-emerald-50 text-[#15803D] border-emerald-200";
    case "有矛盾":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "不適用":
      return "bg-stone-100 text-stone-600 border-stone-200";
    default:
      return "bg-amber-50 text-[#B45309] border-amber-200";
  }
}

function StatusIcon({ status }: { status: ContinuityStatus }) {
  switch (status) {
    case "有佐證":
      return <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
    case "有矛盾":
      return <ShieldAlert className="w-3.5 h-3.5 shrink-0" />;
    case "不適用":
      return <MinusCircle className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <HelpCircle className="w-3.5 h-3.5 shrink-0" />;
  }
}

export function ContinuityChecksPanel({
  report,
  department,
}: {
  report: StoryContinuityReport;
  department: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl bg-[#FAF9F6] border border-stone-200 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-white font-semibold">
            {report.triageLabel}
          </span>
          <span className="text-stone-600 font-mono">
            文章 {report.articleCount} 篇 · 事件 {report.eventCount} 件 · 實際年份 {report.distinctYears} 年
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
        >
          <span>{open ? "收合五項延續性檢核" : "展開五項延續性與證據檢核"}</span>
          {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* 簡示五項狀態 */}
      <div className="flex flex-wrap gap-1.5">
        {report.checks.map((c) => (
          <span
            key={c.key}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-medium ${statusBadgeClass(c.status)}`}
          >
            <StatusIcon status={c.status} />
            <span>{c.label}：{c.status}</span>
          </span>
        ))}
      </div>

      {/* 展開明細 */}
      {open && (
        <div className="pt-2 border-t border-stone-200 space-y-3">
          <p className="text-xs text-stone-500">
            建議詢問單位：<strong className="text-stone-700">{department || "主責單位"}</strong>
            （未經人工核實前，本系統僅列線索與待補證項目，不得宣稱可直接入冊）
          </p>
          {report.checks.map((c) => (
            <div key={c.key} className="rounded-lg bg-white border border-stone-200 p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-[#1E293B]">{c.label}</strong>
                <span className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${statusBadgeClass(c.status)}`}>
                  {c.status}
                </span>
              </div>
              <p className="text-slate-700 leading-relaxed">{c.reason}</p>
              {c.evidenceRefs.length > 0 && (
                <div className="space-y-1 pt-1">
                  {c.evidenceRefs.map((ref, idx) => (
                    <div key={`${ref.id}-${idx}`} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-600">
                      <span className="font-mono text-stone-500">#{ref.id}</span>
                      <span>[{ref.date}]</span>
                      <span className="font-medium text-slate-800">{ref.title}</span>
                      <span className="text-emerald-700">（支持：{ref.supportedFact}）</span>
                      {ref.url && (
                        <a
                          href={ref.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-[#15803D] hover:underline"
                        >
                          <span>原文</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {c.followUpQuestions.length > 0 && (
                <div className="pt-1 text-[11px] text-[#B45309]">
                  待追問：{c.followUpQuestions.join(" ")}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
