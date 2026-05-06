import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import TherapistDashboard from "./pages/TherapistDashboard";
import PatientsPage from "./pages/PatientsPage";
import NewPatientPage from "./pages/NewPatientPage";
import PatientDetailPage from "./pages/PatientDetailPage";
import GuardianSharePage from "./pages/GuardianSharePage";
import GuideFlowPage from "./pages/GuideFlowPage";
import EventTimelinePage from "./pages/EventTimelinePage";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/dashboard"} component={TherapistDashboard} />
      <Route path={"/patients"} component={PatientsPage} />
      <Route path={"/patients/new"} component={NewPatientPage} />
      <Route path={"/patients/:patientId"} component={PatientDetailPage} />
      <Route path={"/g/:shareToken"} component={GuardianSharePage} />
      <Route path={"/guides/:patientId/:guideId"} component={GuideFlowPage} />
      <Route path={"/events/:guideId"} component={EventTimelinePage} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
