import { NextResponse } from "next/server";
// import stocks from "./data/stocks.json";
import stocks from "../../data/stocks.json";
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.toLowerCase() || "";

  if (!q) return NextResponse.json([]);

  const results = stocks
    .filter((s: any) =>
      s.name.toLowerCase().includes(q) ||
      s.symbol.toLowerCase().includes(q)
    )
    .slice(0, 10); // VERY IMPORTANT (limit results)
    // console.log(results);
  return NextResponse.json(results);
}