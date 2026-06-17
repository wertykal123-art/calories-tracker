import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { format } from "date-fns";

interface Point {
  date: string;
  weight: number | null;
  avg: number | null;
}

export function WeightTrendChart({ data }: { data: Point[] }) {
  if (data.length < 2) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-muted">
        Log at least two weigh-ins to see your trend.
      </div>
    );
  }
  const weights = data.map((d) => d.weight).filter((v): v is number => v != null);
  const min = Math.floor(Math.min(...weights) - 1);
  const max = Math.ceil(Math.max(...weights) + 1);

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid stroke="#2a2f3a" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={(d) => format(new Date(d), "MMM d")}
          tick={{ fill: "#8b93a7", fontSize: 11 }}
          stroke="#2a2f3a"
          minTickGap={24}
        />
        <YAxis domain={[min, max]} tick={{ fill: "#8b93a7", fontSize: 11 }} stroke="#2a2f3a" width={40} />
        <Tooltip
          contentStyle={{
            background: "#1f232c",
            border: "1px solid #2a2f3a",
            borderRadius: 12,
            color: "#e8ebf2",
          }}
          labelFormatter={(d) => format(new Date(d as string), "EEE, MMM d")}
          formatter={(v: number, name) => [`${v} kg`, name === "avg" ? "7-day avg" : "Weight"]}
        />
        <Line
          type="monotone"
          dataKey="weight"
          stroke="#6ea8fe"
          strokeWidth={2}
          dot={{ r: 3, fill: "#6ea8fe" }}
          connectNulls
          name="weight"
        />
        <Line
          type="monotone"
          dataKey="avg"
          stroke="#c2f04a"
          strokeWidth={2.5}
          dot={false}
          connectNulls
          name="avg"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
