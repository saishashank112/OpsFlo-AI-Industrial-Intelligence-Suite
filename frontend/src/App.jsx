import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import LandingPage from "./pages/LandingPage";
import Dashboard from "./pages/Dashboard";
import MaintenanceAgent from "./pages/MaintenanceAgent";
import ComplaintHistory from "./pages/ComplaintHistory";
import RAGAssistant from "./pages/RAGAssistant";
import DocumentLibrary from "./pages/DocumentLibrary";
import SystemStatus from "./pages/SystemStatus";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public product landing page */}
        <Route path="/" element={<LandingPage />} />

        {/* Fixed-sidebar enterprise workspace routes */}
        <Route
          path="/dashboard"
          element={
            <AppLayout>
              <Dashboard />
            </AppLayout>
          }
        />
        <Route
          path="/maintenance"
          element={
            <AppLayout>
              <MaintenanceAgent />
            </AppLayout>
          }
        />
        <Route
          path="/history"
          element={
            <AppLayout>
              <ComplaintHistory />
            </AppLayout>
          }
        />
        <Route
          path="/rag"
          element={
            <AppLayout>
              <RAGAssistant />
            </AppLayout>
          }
        />
        <Route
          path="/documents"
          element={
            <AppLayout>
              <DocumentLibrary />
            </AppLayout>
          }
        />
        <Route
          path="/status"
          element={
            <AppLayout>
              <SystemStatus />
            </AppLayout>
          }
        />
        <Route
          path="*"
          element={
            <AppLayout>
              <NotFound />
            </AppLayout>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
