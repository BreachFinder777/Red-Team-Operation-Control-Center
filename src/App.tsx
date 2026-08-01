import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './store/AppContext';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Engagements } from './pages/Engagements';
import { Reconnaissance } from './pages/Reconnaissance';
import { VulnerabilityScanning } from './pages/VulnerabilityScanning';
import { WebApplication } from './pages/WebApplication';
import { BruteForce } from './pages/BruteForce';
import { Exploitation } from './pages/Exploitation';
import { PostExploitation } from './pages/PostExploitation';
import { Vulnerabilities } from './pages/Vulnerabilities';
import { AttackPaths } from './pages/AttackPaths';
import { Simulation } from './pages/Simulation';
import { Findings } from './pages/Findings';
import { MitreAttack } from './pages/MitreAttack';
import { Reports } from './pages/Reports';
import { ToolManager } from './pages/ToolManager';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <div className="flex h-screen overflow-hidden bg-ink text-paper font-sans">
          <Sidebar />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-8 py-8">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/engagements" element={<Engagements />} />
                <Route path="/recon" element={<Reconnaissance />} />
                <Route path="/vuln-scan" element={<VulnerabilityScanning />} />
                <Route path="/web-app" element={<WebApplication />} />
                <Route path="/brute-force" element={<BruteForce />} />
                <Route path="/exploitation" element={<Exploitation />} />
                <Route path="/post-exploitation" element={<PostExploitation />} />
                <Route path="/vulnerabilities" element={<Vulnerabilities />} />
                <Route path="/attack-paths" element={<AttackPaths />} />
                <Route path="/simulation" element={<Simulation />} />
                <Route path="/findings" element={<Findings />} />
                <Route path="/mitre" element={<MitreAttack />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/tools" element={<ToolManager />} />
              </Routes>
            </div>
          </main>
        </div>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
