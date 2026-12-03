import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { KanbanPage } from "./pages/KanbanPage";
import { StoryRoomPage } from "./pages/StoryRoomPage";
import { ArchivePage } from "./pages/ArchivePage";
import { MethodologyPage } from "./pages/MethodologyPage";

export function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
          <Routes>
            <Route path="/" element={<KanbanPage />} />
            <Route path="/stories/:id" element={<StoryRoomPage />} />
            <Route path="/archive" element={<ArchivePage />} />
            <Route path="/methodology" element={<MethodologyPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
