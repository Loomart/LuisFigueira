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
// import Montimel from './components/Montimel'; // desactivado, ver más abajo
import Donate from './components/Donate';
import Tamagotchi from './components/Tamagotchi';
import ReportBug from './components/ReportBug';
import SocialBar from './components/SocialBar';
import InstallApp from './components/InstallApp';
import RequireAccount from './components/Account/RequireAccount';
import AnalyticsTracker from './components/AnalyticsTracker';
import ActivityTracker from './components/ActivityTracker';

// Los dibujos de los cuentos solo se descargan al entrar en la sección.
const Stories = lazy(() => import('./pages/Stories'));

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
          <Route path="/" element={<About />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/cv" element={<Curriculum />} />
          <Route path="/certificaciones" element={<Certifications />} />
          <Route path="/contacto" element={<Contact />} />
          <Route path="/panel-privado-8743" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
          <Route path="/games" element={<RequireAccount area="games" emoji="🎮"><Games /></RequireAccount>} />
          <Route path="/cuentos" element={<RequireAccount area="stories" emoji="📚"><Suspense fallback={null}><Stories /></Suspense></RequireAccount>} />
          <Route path="/crypto" element={<RequireAccount area="crypto" emoji="📈"><Crypto /></RequireAccount>} />
          <Route path="/genealogia" element={<RequireAccount area="genealogy" emoji="🌳"><Genealogy /></RequireAccount>} />
          <Route path="/privacidad" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Christmas />
      {/* Bote de miel de Montimel desactivado (2026-12-30): para volver a mostrarlo, descomentar. */}
      {/* <Montimel /> */}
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
