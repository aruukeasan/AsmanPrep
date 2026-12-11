import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout';
import LandingPage from './pages/LandingPage';

// Every page except the landing loads on demand (smaller first download on slow mobile internet).
const SignUpPage = lazy(() => import('./pages/SignUpPage'));
const ParentSignUpPage = lazy(() => import('./pages/ParentSignUpPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const DiagnosticPage = lazy(() => import('./pages/DiagnosticPage'));
const ResultsPage = lazy(() => import('./pages/ResultsPage'));
const PackagesPage = lazy(() => import('./pages/PackagesPage'));
const TutorProfilePage = lazy(() => import('./pages/TutorProfilePage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ParentReportPage = lazy(() => import('./pages/ParentReportPage'));
const TutorPanelPage = lazy(() => import('./pages/TutorPanelPage'));
const DevPage = lazy(() => import('./pages/DevPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/signup/parent" element={<ParentSignUpPage />} />
        <Route path="/login" element={<LoginPage />} />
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
