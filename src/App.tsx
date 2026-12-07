import { Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout';
import LandingPage from './pages/LandingPage';
import SignUpPage from './pages/SignUpPage';
import DiagnosticPage from './pages/DiagnosticPage';
import ResultsPage from './pages/ResultsPage';
import PackagesPage from './pages/PackagesPage';
import TutorProfilePage from './pages/TutorProfilePage';
import CheckoutPage from './pages/CheckoutPage';
import DashboardPage from './pages/DashboardPage';
import ParentReportPage from './pages/ParentReportPage';
import TutorPanelPage from './pages/TutorPanelPage';
import DevPage from './pages/DevPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/diagnostic" element={<DiagnosticPage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/packages" element={<PackagesPage />} />
        <Route path="/tutors/:tutorId" element={<TutorProfilePage />} />
        <Route path="/checkout/:packageId" element={<CheckoutPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/parent" element={<ParentReportPage />} />
        <Route path="/tutor-panel" element={<TutorPanelPage />} />
        <Route path="/dev" element={<DevPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
