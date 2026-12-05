import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-[#FAF9F6] text-slate-600">
      <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
        <div className="space-y-1 text-center sm:text-left">
          <p className="font-semibold text-[#1E293B]">銘傳大學永續故事孵化器 · MCU ESG Story Incubator</p>
          <p className="text-xs text-slate-500">每一則故事皆溯源至《銘傳一週》原始報導，經跨單位交流與校內查證後收錄。</p>
        </div>
        <nav className="flex items-center gap-6 font-medium">
          <Link to="/" className="hover:text-[#1E293B] transition">
            時光星圖與孵化室
          </Link>
          <Link to="/archive" className="hover:text-[#1E293B] transition">
            語料典藏館
          </Link>
          <Link to="/architecture" className="text-[#15803D] hover:underline transition">
            架構與 MRV 揭露
          </Link>
        </nav>
      </div>
    </footer>
  );
}
