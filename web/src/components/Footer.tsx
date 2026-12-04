import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-[#FAF9F6] text-stone-500">
      <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="space-y-1 text-center sm:text-left">
          <p className="font-medium text-[#1F2937]">銘傳大學永續故事孵化器 · MCU ESG Story Incubator</p>
          <p>每一則故事皆溯源至《銘傳一週》原始報導，經人機協作與校內查證後收錄。</p>
        </div>
        <nav className="flex items-center gap-6">
          <Link to="/" className="hover:text-[#1F2937] transition">
            時光星圖與孵化室
          </Link>
          <Link to="/archive" className="hover:text-[#1F2937] transition">
            語料典藏館
          </Link>
          <Link to="/methodology" className="hover:text-[#15803D] font-medium transition">
            方法學
          </Link>
        </nav>
      </div>
    </footer>
  );
}
