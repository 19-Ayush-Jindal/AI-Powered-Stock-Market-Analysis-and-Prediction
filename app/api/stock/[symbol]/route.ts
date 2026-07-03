import { NextResponse } from "next/server";
import YahooFinance from "yahoo-finance2";

const yahooFinance = new YahooFinance(); // ✅ REQUIRED

export async function GET(
  req: Request,
  context: { params: Promise<{ symbol: string }> }
) {
  const { symbol } = await context.params;

  try {
    const url = new URL(req.url);
    const range = url.searchParams.get("range") || "1y";
    const quote: any = await yahooFinance.quote(`${symbol}.NS`);
    let period1;

const now = new Date();

if (range === "1m") {
  period1 = new Date(now.setMonth(now.getMonth() - 1));
} else if (range === "6m") {
  period1 = new Date(now.setMonth(now.getMonth() - 6));
} else {
  period1 = new Date(now.setFullYear(now.getFullYear() - 1)); // default 1y
}
    const history = await yahooFinance.chart(`${symbol}.NS`, {
        period1,
  period2: new Date(),
  interval: "1d",
});
const chartData =
  history?.quotes
    ?.filter((item: any) => item.close !== null)
    .map((item: any) => ({
      date: new Date(item.date).toLocaleDateString(),
      price: item.close,
    })) || [];

  const summary: any = await yahooFinance.quoteSummary(`${symbol}.NS`, {
  modules: ["defaultKeyStatistics", "financialData", "summaryDetail"],
});

const fundamentals = {
  marketCap: summary?.summaryDetail?.marketCap,
  pe: summary?.summaryDetail?.trailingPE,
  bookValue: summary?.defaultKeyStatistics?.bookValue,
  dividendYield: summary?.summaryDetail?.dividendYield,
  roe: summary?.financialData?.returnOnEquity,
  roce: summary?.financialData?.returnOnAssets,
};
    // console.log("SYMBOL:", symbol);
    // console.log("QUOTE:", quote);

    return NextResponse.json({
      symbol,
      price: quote?.regularMarketPrice,
      change: quote?.regularMarketChangePercent,
      chartData,
      fundamentals,
      pros: ["Strong growth", "Good fundamentals"],
      cons: ["High valuation"]
    });
  } catch (err) {
    console.log("ERROR:", err);
    return NextResponse.json({ error: "Failed to fetch data" });
  }
}