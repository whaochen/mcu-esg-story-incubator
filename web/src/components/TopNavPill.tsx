import { useLocation, useNavigate } from "react-router-dom";

export function TopNavPill() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isArch = pathname === "/architecture";

  const go = (path: string) => {
    navigate(path);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="fixed top-4 right-5 z-40">
      <div className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 backdrop-blur-md border border-white/20 p-1 shadow-lg">
        <button
          onClick={() => go("/")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
            !isArch ? "bg-[#F59E0B] text-[#0B1120]" : "text-slate-200 hover:bg-white/10"
          }`}
        >
          故事孵化器
        </button>
        <button
          onClick={() => go("/architecture")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
            isArch ? "bg-[#F59E0B] text-[#0B1120]" : "text-slate-200 hover:bg-white/10"
          }`}
        >
          架構與 MRV 揭露
        </button>
      </div>
    </div>
  );
}
