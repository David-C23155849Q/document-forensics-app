
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { ChartPoint } from "../forensicTypes";

type WordCountChartProps = {
  data: ChartPoint[];
};

export default function WordCountChart({
  data,
}: WordCountChartProps) {
  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
      <div className="mb-5">
        <h2 className="font-semibold text-white">
          Word-count progression
        </h2>

        <p className="mt-1 text-xs text-slate-500">
          Recorded document word count over time
        </p>
      </div>

      {data.length === 0 ? (
        <div className="flex min-h-[220px] items-center justify-center text-center">
          <p className="text-sm text-slate-500">
            No word-count trajectory data is available.
          </p>
        </div>
      ) : (
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{
                top: 10,
                right: 15,
                left: -15,
                bottom: 5,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#334155"
                vertical={false}
              />

              <XAxis
                dataKey="time"
                stroke="#64748b"
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={25}
              />

              <YAxis
                stroke="#64748b"
                tick={{ fill: "#94a3b8", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "12px",
                  color: "#fff",
                }}
                labelStyle={{ color: "#94a3b8" }}
                formatter={(value) => [
                  `${Number(value ?? 0).toLocaleString()} words`,
                  "Word count",
                ]}
              />

              <Line
                type="monotone"
                dataKey="words"
                stroke="#818cf8"
                strokeWidth={2.5}
                dot={{
                  r: 3,
                  fill: "#818cf8",
                  strokeWidth: 0,
                }}
                activeDot={{
                  r: 6,
                  fill: "#a5b4fc",
                  stroke: "#312e81",
                  strokeWidth: 2,
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
