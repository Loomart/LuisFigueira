import React, { lazy, Suspense, useEffect } from 'react';
import { watchIdle } from './lib/calm';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import Header from './components/Header';

import About from './pages/About';
import Portfolio from './pages/Portfolio';
import Curriculum from './pages/Curriculum';
import Certifications from './pages/Certifications';
import Contact from './pages/Contact';
import Admin from './pages/Admin';
import Games from './pages/Games';
import Crypto from './pages/Crypto';
import Genealogy from './pages/Genealogy';
import Privacy from './pages/Privacy';
import NotFound from './pages/NotFound';
import { useAuth } from './context/useAuth';
import ConsentBanner from './components/ConsentBanner';
import Christmas from './components/Christmas';
import Montimel from './components/Montimel';
import Donate from './components/Donate';
import Tamagotchi from './components/Tamagotchi';
import ReportBug from './components/ReportBug';
import SocialBar from './components/SocialBar';
import InstallApp from './components/InstallApp';
import UnderConstruction from './components/UnderConstruction';
import RequireAccount from './components/Account/RequireAccount';
import AnalyticsTracker from './components/AnalyticsTracker';
import ActivityTracker from './components/ActivityTracker';

// Los dibujos de los cuentos solo se descargan al entrar en la sección.
const Stories = lazy(() => import('./pages/Stories'));
const AI = lazy(() => import('./pages/AI'));
const Music = lazy(() => import('./pages/Music'));
const Agriculture = lazy(() => import('./pages/Agriculture'));
const Fuel = lazy(() => import('./pages/Fuel'));
const Building = lazy(() => import('./pages/Building'));
const F1 = lazy(() => import('./pages/F1'));

function App() {
  // Sin tocar nada durante unos segundos, los adornos animados se pausan (batería).
  useEffect(() => watchIdle(20000), []);

  const ProtectedRoute = ({ children }) => {
    const { loading } = useAuth();
    
    // Mostrar un loader mientras se verifica la autenticación
    if (loading) {
      return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <p>Cargando...</p>
      </div>;
    }
    
    // NOTA: Hemos eliminado la redirección automática aquí porque el componente Admin
    // maneja internamente dos estados importantes que queremos mostrar:
    // 1. Si no hay usuario -> Muestra formulario de Login
    // 2. Si hay usuario sin permisos -> Muestra pantalla de "Acceso Limitado" con botón para hacerse admin
    
    return children;
  };

  return (
    <Router>
      <AnalyticsTracker />
      <ActivityTracker />
      <Header />

      <main style={{ paddingTop: '100px' }}>
        <Routes>
          <Route path="/" element={<UnderConstruction page="home"><About /></UnderConstruction>} />
          <Route path="/portfolio" element={<UnderConstruction page="portfolio"><Portfolio /></UnderConstruction>} />
          <Route path="/cv" element={<UnderConstruction page="cv"><Curriculum /></UnderConstruction>} />
          <Route path="/certificaciones" element={<UnderConstruction page="certs"><Certifications /></UnderConstruction>} />
          <Route path="/contacto" element={<UnderConstruction page="contact"><Contact /></UnderConstruction>} />
          <Route path="/panel-privado-8743" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
          <Route path="/games" element={<UnderConstruction page="games"><RequireAccount area="games" emoji="🎮"><Games /></RequireAccount></UnderConstruction>} />
          <Route path="/cuentos" element={<UnderConstruction page="stories"><RequireAccount area="stories" emoji="📚"><Suspense fallback={null}><Stories /></Suspense></RequireAccount></UnderConstruction>} />
          <Route path="/crypto" element={<UnderConstruction page="crypto"><RequireAccount area="crypto" emoji="📈"><Crypto /></RequireAccount></UnderConstruction>} />
          <Route path="/genealogia" element={<UnderConstruction page="genealogy"><RequireAccount area="genealogy" emoji="🌳"><Genealogy /></RequireAccount></UnderConstruction>} />
          <Route path="/ia" element={<UnderConstruction page="ai"><Suspense fallback={null}><AI /></Suspense></UnderConstruction>} />
          <Route path="/musica" element={<UnderConstruction page="music"><Suspense fallback={null}><Music /></Suspense></UnderConstruction>} />
          <Route path="/agricultura" element={<UnderConstruction page="agriculture"><Suspense fallback={null}><Agriculture /></Suspense></UnderConstruction>} />
          <Route path="/gasolineras" element={<UnderConstruction page="fuel"><Suspense fallback={null}><Fuel /></Suspense></UnderConstruction>} />
          <Route path="/construccion" element={<UnderConstruction page="building"><Suspense fallback={null}><Building /></Suspense></UnderConstruction>} />
          <Route path="/formula1" element={<UnderConstruction page="f1"><Suspense fallback={null}><F1 /></Suspense></UnderConstruction>} />
          <Route path="/privacidad" element={<UnderConstruction page="privacy"><Privacy /></UnderConstruction>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Christmas />
      <Montimel />
      <Donate />
      <Tamagotchi />
      <ReportBug />
      <SocialBar />
      <InstallApp />
      <ConsentBanner />
    </Router>
  );
}

export default App;
