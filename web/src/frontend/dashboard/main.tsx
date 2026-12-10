"use client";

import { ReactNode, useState } from "react";
import { DashboardPage } from "@/src/interface/page";
import DashboardMenu from "./menu";
import SiteConfigPage from "./setup/main";
import { useStats } from "@/src/hook/stats";
import VisibilityPage from "./kpi/visibility/visibility";
import ShareOfVoicePage from "./kpi/sov/sov";
import SentimentPage from "./kpi/sentiment/sentiment";
import PromptGovernancePage from "./kpi/prompt/prompt";
import AgentActivityPage from "./kpi/agent/agent";
import OverviewPage from "./kpi/overview/overview";
import KeywordAnalysisPage from "./tool/keyword/keyword";
import AgentAnalysisPage from "./tool/agent/agent";
import ContentAnalysisPage from "./tool/content/content";

const Dashboard: React.FC<{ version: string }> = function ({ version }) {
  const [page, setPage] = useState<DashboardPage>("setup");
  const stats = useStats();

  const Components: Record<DashboardPage, ReactNode> = {
    setup: <SiteConfigPage />,
    overview: <OverviewPage {...stats} />,
    visibility: <VisibilityPage {...stats} />,
    "share-of-voice": <ShareOfVoicePage {...stats} />,
    sentiment: <SentimentPage {...stats} />,
    trace: <AgentActivityPage {...stats} />,
    governance: <PromptGovernancePage {...stats} />,
    keyword: <KeywordAnalysisPage {...stats} />,
    agent: <AgentAnalysisPage {...stats} />,
    content: <ContentAnalysisPage {...stats} />,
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
