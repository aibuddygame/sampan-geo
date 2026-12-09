"use client";

import { ReactNode, useState } from "react";
import { DashboardPage } from "@/src/interface/page";
import DashboardMenu from "./menu";
import SiteConfigPage from "./setup/main";

const Dashboard: React.FC<{ version: string }> = function ({ version }) {
  const [page, setPage] = useState<DashboardPage>("setup");

  const Components: Record<DashboardPage, ReactNode> = {
    setup: <SiteConfigPage />,
    overview: undefined,
    visibility: undefined,
    "share-of-voice": undefined,
    sentiment: undefined,
    impact: undefined,
    readiness: undefined,
    governance: undefined,
  };

  return (
    <div className="w-full h-full min-h-0 bg-slate-950 text-slate-50 relative overflow-hidden">
      <div className="absolute inset-0 flex min-h-0 overflow-hidden">
        <DashboardMenu page={page} setPage={setPage} version={version} />

        <main className="flex-1 min-w-0 h-full overflow-y-auto p-6 sm:p-8 flex justify-center">
          <div className="w-full max-w-4xl">{Components[page]}</div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
