import { Navigate, Route, Routes, useLocation, useNavigate, type Location } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import Header from "./components/Header";
import PublicEventsPanel from "./components/PublicEventsPanel";
import { usePublicEvents } from "./hooks/usePublicEvents";
import { useI18n } from "./i18n";
import { useTheme } from "./hooks/useTheme";
import FavoritesPage from "./pages/FavoritesPage";
import HomePage from "./pages/HomePage";
import EventsPage from "./pages/EventsPage";
import StoreDetailPage from "./pages/StoreDetailPage";

export default function App() {
  const { theme, setTheme } = useTheme();
  const {language}=useI18n();
  const eventState=usePublicEvents();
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
      <Header selectedTheme={theme} onThemeSelect={setTheme} onCloseEvents={closeEvents} />
      {background.pathname==="/" && <div className="app-container py-1 sm:pt-2">
        <PublicEventsPanel language={language} summary expanded={showEvents} onCollapse={closeEvents} {...eventState}/>
      </div>}
      <EventsPage open={showEvents} onClose={closeEvents} />
      <Routes location={background}>
        <Route path="/" element={<HomePage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/stores/:id" element={<StoreDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <BottomNav onCloseEvents={closeEvents} />
    </div>
  );
}
