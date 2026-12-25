import { Navigate, Route, Routes, useLocation, useNavigate, type Location } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import Header from "./components/Header";
import { useTheme } from "./hooks/useTheme";
import FavoritesPage from "./pages/FavoritesPage";
import HomePage from "./pages/HomePage";
import EventsPage from "./pages/EventsPage";
import StoreDetailPage from "./pages/StoreDetailPage";

export default function App() {
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const showEvents = location.pathname === "/events";
  const previous = (location.state as { eventBackground?: Location } | null)?.eventBackground;
  const background = showEvents
    ? (previous && previous.pathname !== "/events" ? previous : { ...location, pathname:"/", search:"", hash:"", state:null })
    : location;
  const closeEvents = () => previous && previous.pathname !== "/events"
    ? navigate(-1)
    : navigate("/", { replace: true });

  return (
    <div className="min-h-screen bg-appbg pb-20 text-slate-900 lg:pb-0">
      <Header selectedTheme={theme} onThemeSelect={setTheme} />
      <Routes location={background}>
        <Route path="/" element={<HomePage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/stores/:id" element={<StoreDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <BottomNav />
      {showEvents && <EventsPage onClose={closeEvents} />}
    </div>
  );
}
