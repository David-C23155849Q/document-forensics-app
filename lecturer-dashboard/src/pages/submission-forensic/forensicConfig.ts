
import {
  Activity,
  AlertTriangle,
  Circle,
  Clock3,
  Diamond,
  History,
  Square,
  Trash2,
} from "lucide-react";

import type { EventConfig } from "./forensicTypes";

export const EVENT_CONFIG: Record<string, EventConfig> = {
  insertion: {
    color: "text-sky-400",
    bg: "bg-sky-400/10",
    icon: Diamond,
  },

  large_insertion: {
    color: "text-amber-400",
    bg: "bg-amber-400/10",
    icon: Square,
  },

  deletion: {
    color: "text-rose-400",
    bg: "bg-rose-400/10",
    icon: Circle,
  },

  large_deletion: {
    color: "text-rose-500",
    bg: "bg-rose-500/10",
    icon: Trash2,
  },

  replacement: {
    color: "text-fuchsia-400",
    bg: "bg-fuchsia-400/10",
    icon: AlertTriangle,
  },

  idle_started: {
    color: "text-slate-400",
    bg: "bg-slate-400/10",
    icon: Clock3,
  },

  idle_ended: {
    color: "text-slate-400",
    bg: "bg-slate-400/10",
    icon: Clock3,
  },

  session_started: {
    color: "text-emerald-400",
    bg: "bg-emerald-400/10",
    icon: Activity,
  },

  session_ended: {
    color: "text-slate-400",
    bg: "bg-slate-400/10",
    icon: Clock3,
  },

  undo: {
    color: "text-violet-400",
    bg: "bg-violet-400/10",
    icon: History,
  },

  redo: {
    color: "text-violet-400",
    bg: "bg-violet-400/10",
    icon: History,
  },
};

export const DEFAULT_EVENT_CONFIG: EventConfig = {
  color: "text-slate-400",
  bg: "bg-slate-800",
  icon: Circle,
};
