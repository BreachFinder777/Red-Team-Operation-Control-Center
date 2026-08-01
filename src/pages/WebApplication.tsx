import React from 'react';
import { ToolWorkbench } from '../components/ToolWorkbench';
import { Globe } from 'lucide-react';

export const WebApplication: React.FC = () => {
  return (
    <ToolWorkbench
      category="web"
      title="Web Application Testing"
      subtitle="Content discovery and fuzzing: DirBuster and FFUF against web targets."
      icon={<Globe className="w-5 h-5" />}
    />
  );
};

export default WebApplication;
