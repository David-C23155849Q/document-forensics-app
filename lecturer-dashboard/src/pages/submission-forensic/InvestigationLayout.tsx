
import {
  Activity,
  ArrowLeft,
  BarChart3,
  FileSearch,
  GitCompareArrows,
  Home,
  LayoutDashboard,
  PlayCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import {
  NavLink,
  Outlet,
  useNavigate,
} from "react-router-dom";

import type { InvestigationData } from "./investigationTypes";

type InvestigationLayoutProps = {
  studentName: string;
  assignmentTitle: string;
  status?: string;
  context: InvestigationData;
};

const navigation = [
  {
    label: "Overview",
    path: "",
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: "Activity Timeline",
    path: "timeline",
    icon: Activity,
  },
  {
    label: "Document Examination",
    path: "examination",
    icon: FileSearch,
  },
  {
    label: "Document Comparison",
    path: "comparison",
    icon: GitCompareArrows,
  },
  {
    label: "Document Playback",
    path: "playback",
    icon: PlayCircle,
  },
  {
    label: "Activity Analytics",
    path: "analytics",
    icon: BarChart3,
  },
  {
    label: "TRACE AI",
    path: "trace-ai",
    icon: Sparkles,
  },
];

export default function InvestigationLayout({
  studentName,
  assignmentTitle,
  status,
  context,
}: InvestigationLayoutProps) {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      {/* INVESTIGATION HEADER */}
      <div className="space-y-4">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to submissions
        </button>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2">
              <ShieldCheck size={15} className="text-indigo-400" />

              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400">
                DocuSphere / Forensic Investigation
              </span>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {studentName || "Unknown Student"}
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              {assignmentTitle || "Untitled Assignment"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {status && (
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300">
                {status.replace(/_/g, " ")}
              </span>
            )}

            <span className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
              <Activity size={14} />
              Investigation loaded
            </span>
          </div>
        </div>
      </div>

      {/* INVESTIGATION WORKSPACE */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">

        {/* SIDEBAR */}
        <aside className="h-fit rounded-2xl border border-slate-800 bg-slate-900/70 p-3 lg:sticky lg:top-6">

          {/* HOME BUTTON */}
          <button
            onClick={() => navigate("/")}
            className="mb-4 flex w-full items-center gap-3 rounded-xl border border-indigo-400/20 bg-indigo-500/10 px-3 py-3 text-sm font-medium text-indigo-300 transition hover:border-indigo-400/40 hover:bg-indigo-500/20 hover:text-white"
          >
            <Home size={17} />
            <span>Home / Assignments</span>
          </button>

          <div className="mb-3 border-t border-slate-800 px-3 pt-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              Investigation tools
            </p>
          </div>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path || "overview"}
                  to={item.path || "."}
                  end={item.end}
                  className={({ isActive }) =>
                    [
                      "flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition",
                      isActive
                        ? "border border-indigo-400/20 bg-indigo-500/10 font-medium text-indigo-300"
                        : "text-slate-400 hover:bg-slate-800 hover:text-white",
                    ].join(" ")
                  }
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-5 border-t border-slate-800 px-3 pt-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={14} />
              <span>DocuSphere Forensics</span>
            </div>
          </div>
        </aside>

        {/* ACTIVE SCREEN */}
        <main className="min-w-0">
          <Outlet context={context} />
        </main>
      </div>
    </div>
  );
}
