import React from 'react';
import { ToolWorkbench } from '../components/ToolWorkbench';
import { Radar } from 'lucide-react';

export const Reconnaissance: React.FC = () => {
  return (
    <ToolWorkbench
      category="recon"
      title="Reconnaissance"
      subtitle="Passive and active enumeration: Nmap, RustScan, Masscan, Subfinder, DNS, Fierce, theHarvester, Whois and tech detection."
      icon={<Radar className="w-5 h-5" />}
    />
  );
};

export default Reconnaissance;
