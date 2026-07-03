"use client";

import { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function StockChart({ symbol }: { symbol: string }) {
  const [data, setData] = useState<any[]>([]);
  const [range, setRange] = useState("1y");

  useEffect(() => {
  console.log("FETCHING:", range); // ✅ debug

  fetch(`/api/stock/${symbol}?range=${range}`)
    .then((res) => res.json())
    .then((res) => {
      console.log("DATA:", res.chartData); // ✅ debug
      setData(res.chartData || []);
    });
}, [range, symbol]); // ✅ MUST include both

  return (
    <div className="mt-6">
      {/* 🔘 Buttons */}
      <div className="flex gap-4 mb-4">
        {["1m", "6m", "1y"].map((r) => (
          <button
            key={r}
            // onClick={() => setRange(r)}
            onClick={() => {
  console.log("CLICKED:", r); // ✅
  setRange(r);
}}
            className={`px-3 py-1 rounded ${
              range === r ? "bg-green-500 text-black" : "bg-gray-800"
            }`}
          >
            {r.toUpperCase()}
          </button>
        ))}
      </div>

      {/* 📊 Chart */}
      <div className="w-full h-80">
        <ResponsiveContainer>
          <LineChart data={data}>
            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
            <YAxis domain={["auto", "auto"]} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="price"
              stroke="#22c55e"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}