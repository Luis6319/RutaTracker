import { ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { VehiclesProvider } from './contexts/VehiclesContext';
import { RouteExecutionProvider } from './contexts/RouteExecutionContext';
import { Toaster } from 'react-hot-toast';

import Layout from './components/Layout';
import MobileDriverLayout from './components/MobileDriverLayout';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Drivers from './pages/Drivers';
import Vehicles from './pages/Vehicles';
import Stores from './pages/Stores';
import RoutesPage from './pages/Routes';
import MapView from './pages/MapView';
import TelemetryIndex from './pages/telemetry/TelemetryIndex';

// New Driver Pages
import DriverDashboard from './pages/driver/DriverDashboard';
import BitacoraFlow from './pages/driver/BitacoraFlow';
import UnifiedStopForm from './pages/driver/UnifiedStopForm';
import DriverRouteLog from './pages/driver/DriverRouteLog';
import DriverRouteSummary from './pages/driver/DriverRouteSummary';
import DriverHistory from './pages/driver/DriverHistory';
import TransitView from './pages/driver/TransitView';

function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isDriverRoute = location.pathname === '/driver' || location.pathname.startsWith('/driver/');

  // Si es chofer y trata de acceder a rutas de admin, envíalo a su dash
  if (user.role === 'DRIVER' && !isDriverRoute) {
    return <Navigate to="/driver" replace />;
  }

  // Si es admin y trata de acceder a rutas de chofer
  if (user.role === 'ADMIN' && isDriverRoute) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <div id="rta-version" data-version="v3-dark" style={{ display: 'none' }}></div>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Admin Routes */}
          <Route element={
            <RequireAuth>
              <VehiclesProvider>
                <Layout />
              </VehiclesProvider>
            </RequireAuth>
          }>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/drivers" element={<Drivers />} />
            <Route path="/vehicles" element={<Vehicles />} />
            <Route path="/stores" element={<Stores />} />
            <Route path="/routes" element={<RoutesPage />} />
            <Route path="/map" element={<MapView />} />
            <Route path="/telemetry/*" element={<TelemetryIndex />} />
          </Route>

          {/* Driver Routes - Unified Flow */}
          <Route path="/driver" element={
            <RequireAuth>
              <RouteExecutionProvider>
                <MobileDriverLayout />
              </RouteExecutionProvider>
            </RequireAuth>
          }>
            <Route index element={<DriverDashboard />} />
            <Route path="log" element={<DriverRouteLog />} />
            <Route path="history" element={<DriverHistory />} />
            <Route path="route-summary/:historyId" element={<DriverRouteSummary />} />
            <Route path="bitacora-flow" element={<BitacoraFlow />} />
            <Route path="stop-wizard" element={<UnifiedStopForm />} />
            <Route path="transit" element={<TransitView />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
