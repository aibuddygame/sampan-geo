"use client";

import AEOPage from "@/src/frontend/aeo/aeo";
import Dashboard from "@/src/frontend/dashboard/main";
import HomePage from "@/src/frontend/home/home";
import TopMenu from "@/src/frontend/menu/menu";
import SEOPage from "@/src/frontend/seo";
import { ActivePage } from "@/src/interface/page";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import pkg from "@/package.json";

export default function AppPage() {
  const [page, setPage] = useState<ActivePage>("home");
  const isDashboard = page === "dashboard";

  return (
    <div
      className={`bg-slate-950 text-slate-50 flex flex-col ${
        isDashboard ? "h-dvh overflow-hidden" : "min-h-screen"
      }`}
    >
      {/* Common Top Menu Bar */}
      <div className="shrink-0">
        <TopMenu page={page} setPage={setPage} />
      </div>

      {/* Active View Component */}
      <main
        className={`mx-auto w-full min-h-0 overflow-x-clip ${
          isDashboard
            ? "flex-1 flex flex-col overflow-hidden px-0 py-0"
            : "max-w-5xl h-full px-6 py-10"
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className={isDashboard ? "flex-1 min-h-0 flex flex-col" : undefined}
          >
            {page === "home" && (
              <HomePage
                onSEO={() => setPage("seo")}
                onAEO={() => setPage("aeo")}
              />
            )}
            {page === "seo" && <SEOPage />}
            {page === "aeo" && <AEOPage />}
            {page === "dashboard" && <Dashboard version={pkg.version} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
