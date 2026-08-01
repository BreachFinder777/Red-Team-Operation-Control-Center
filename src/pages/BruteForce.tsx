import React from 'react';
import { ToolWorkbench } from '../components/ToolWorkbench';
import { KeyRound } from 'lucide-react';

export const BruteForce: React.FC = () => {
  return (
    <ToolWorkbench
      category="brute-force"
      title="Brute Force & Credential Cracking"
      subtitle="Password recovery and authentication attacks: Hashcat, John the Ripper and Hydra."
      icon={<KeyRound className="w-5 h-5" />}
    />
  );
};

export default BruteForce;
