import StockChart from "@/components/stockchart";
import Card from "@/components/card";
import PredictionChart from "@/components/predictionChart";
export default async function StockPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol } = await params; // ✅ THIS LINE FIXES EVERYTHING

  const res = await fetch(
    `http://localhost:3000/api/stock/${symbol}`,
    { cache: "no-store" }
  );
function formatNumber(num: number) {
  return (num / 1e7).toFixed(0) + " Cr";
}
  const data = await res.json();
  const f = data.fundamentals;
  return (
    <div className="p-10">
      <h1 className="text-3xl font-bold">{data.symbol}</h1>

        <div className="mt-8 grid grid-cols-3 gap-6">

  <Card title="Market Cap" value={`₹ ${formatNumber(f.marketCap)}`} />
  <Card title="Current Price" value={`₹ ${data.price}`} />
  <Card title="P/E" value={f.pe} />

  <Card title="Book Value" value={`₹ ${f.bookValue}`} />
  <Card title="Dividend Yield" value={`${(f.dividendYield * 100)?.toFixed(2)}%`} />
  <Card title="ROE" value={`${(f.roe * 100)?.toFixed(2)}%`} />

</div>

      {/* <p className="mt-2">Price: ₹{data.price}</p> */}
      {/* <p>Change: {data.change}</p> */}
        {/* <StockChart data={data.chartData} /> */}
        <StockChart symbol={symbol} />
        <PredictionChart symbol={symbol} />
      <div className="mt-4">
        <h2>Pros</h2>
        <ul>
          {data.pros?.map((p: string, i: number) => (
            <li key={i}>✅ {p}</li>
          ))}
        </ul>

        <h2 className="mt-4">Cons</h2>
        <ul>
          {data.cons?.map((c: string, i: number) => (
            <li key={i}>❌ {c}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}