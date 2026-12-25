import PublicEventsPanel from '../components/PublicEventsPanel';
import { usePublicEvents } from '../hooks/usePublicEvents';
import { useI18n } from '../i18n';
export default function EventsPage() {
 const {language}=useI18n();
 const state=usePublicEvents();
 return <main className="app-container py-3 sm:py-5"><PublicEventsPanel language={language} {...state}/></main>;
}
