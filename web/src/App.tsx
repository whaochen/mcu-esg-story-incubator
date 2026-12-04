import { BrowserRouter, Route, Routes } from "react-router-dom";
import { TopNavPill } from "./components/TopNavPill";
import { Footer } from "./components/Footer";
import { HomePage } from "./pages/HomePage";
import { ArchitecturePage } from "./pages/ArchitecturePage";
import { StoryRoomPage } from "./pages/StoryRoomPage";
import { ArchivePage } from "./pages/ArchivePage";
import { MethodologyPage } from "./pages/MethodologyPage";

export function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1F2937]">
        <TopNavPill />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/architecture" element={<ArchitecturePage />} />
            <Route path="/stories/:id" element={<StoryRoomPage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="/methodology" element={<MethodologyPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
