import { Route, Routes } from "react-router";
import { AppLayout } from "../components/layout/AppLayout";
import { ClientDetail } from "../pages/ClientDetail";
import { Clients } from "../pages/Clients";
import { Dashboard } from "../pages/Dashboard";
import { Finance } from "../pages/Finance";
import { NotFound } from "../pages/NotFound";
import { Schedule } from "../pages/Schedule";
import { Services } from "../pages/Services";
import { Settings } from "../pages/Settings";
import { Team } from "../pages/Team";

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Schedule />} />
        <Route path="/clients" element={<Clients />} />
        <Route path="/clients/:id" element={<ClientDetail />} />
        <Route path="/team" element={<Team />} />
        <Route path="/services" element={<Services />} />
        <Route path="/finance" element={<Finance />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
