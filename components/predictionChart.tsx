// // "use client";

// // import { useEffect, useState } from "react";

// // export default function StockChart({ symbol }: { symbol: string }) {
// //   const [imageUrl, setImageUrl] = useState<string | null>(null);
// //   const [loading, setLoading] = useState(false);

// //   useEffect(() => {
// //     if (!symbol) return;

// //     let currentUrl: string;

// //     async function fetchGraph() {
// //       setLoading(true);

// //       const res = await fetch("http://127.0.0.1:5000/predict", {
// //         method: "POST",
// //         headers: {
// //           "Content-Type": "application/json",
// //         },
// //         body: JSON.stringify({ stock: symbol }),
// //       });

// //       const data = await res.json()

// // const imgSrc = `data:image/png;base64,${data.image}`
// // setImageUrl(imgSrc)

// // console.log("Future prices:", data.future_prices)

// //       // const blob = await res.blob();
// //       // currentUrl = URL.createObjectURL(blob);

// //       // setImageUrl(currentUrl);
// //       setLoading(false);
// //     }

// //     fetchGraph();

// //     // 🔥 cleanup old blob URL
// //     return () => {
// //       if (currentUrl) {
// //         URL.revokeObjectURL(currentUrl);
// //       }
// //     };
// //   }, [symbol]);

// //   return (
// //     <div className="mt-6">
// //       <h2 className="text-xl font-semibold">Prediction Chart</h2>

// //       {loading && <p>Loading graph...</p>}

// //       {imageUrl && (
// //         <img
// //           src={imageUrl}
// //           alt="Stock Graph"
// //           className="mt-4 rounded shadow-lg"
// //         />
// //       )}
// //       <ul>
// //   {data.future_prices.map((p, i) => (
// //     <li key={i}>Day {i + 1}: ₹{p.toFixed(2)}</li>
// //   ))}
// // </ul>
// //     </div>
// //   );
// // }
// "use client";

// import { useEffect, useState } from "react";

// export default function StockChart({ symbol }: { symbol: string }) {
//   const [imageUrl, setImageUrl] = useState<string | null>(null);
//   const [futurePrices, setFuturePrices] = useState<number[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   useEffect(() => {
//     if (!symbol) return;

//     async function fetchGraph() {
//       try {
//         setLoading(true);
//         setError(null);

//         const res = await fetch("http://127.0.0.1:5000/predict", {
//           method: "POST",
//           headers: {
//             "Content-Type": "application/json",
//           },
//           body: JSON.stringify({ stock: symbol }),
//         });

//         if (!res.ok) {
//           const err = await res.json();
//           setError(err.error || "API error");
//           return;
//         }

//         const data = await res.json();

//         const imgSrc = `data:image/png;base64,${data.image}`;
//         setImageUrl(imgSrc);
//         setFuturePrices(data.future_prices || []);
//         const baseDate = new Date(data.last_date);
//       } catch (err) {
//         console.error(err);
//         setError("Failed to load data");
//       } finally {
//         setLoading(false);
//       }
//     }

//     fetchGraph();
//   }, [symbol]);

//   return (
//     <div className="mt-6">
//       <h2 className="text-xl font-semibold">Prediction Chart</h2>

//       {loading && <p>Loading graph...</p>}
//       {error && <p className="text-red-500">{error}</p>}

//       {imageUrl && (
//         <img
//           src={imageUrl}
//           alt="Stock Graph"
//           className="mt-4 rounded shadow-lg"
//         />
//       )}

//       {futurePrices.length > 0 && (
//         <div className="mt-4">
//           <h3 className="font-semibold">Future Predictions</h3>
//           <ul>
//             {futurePrices.map((p, i) => (
//               <li key={i}>Day {i + 1}: ₹{p.toFixed(2)}</li>
//             ))}
//           </ul>
//         </div>
//       )}
//     </div>
//   );
// }
"use client";

import { useEffect, useState } from "react";

export default function StockChart({ symbol }: { symbol: string }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [futurePrices, setFuturePrices] = useState<number[]>([]);
  const [lastDate, setLastDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!symbol) return;

    async function fetchGraph() {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch("http://127.0.0.1:5000/predict", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ stock: symbol }),
        });

        if (!res.ok) {
          const err = await res.json();
          setError(err.error || "API error");
          return;
        }

        const data = await res.json();

        // 🖼️ Set graph image
        const imgSrc = `data:image/png;base64,${data.image}`;
        setImageUrl(imgSrc);

        // 📊 Set predictions
        setFuturePrices(data.future_prices || []);

        // 📅 Set base date (last trading date)
        if (data.last_date) {
          setLastDate(new Date(data.last_date));
        } else {
          setLastDate(new Date()); // fallback
        }

      } catch (err) {
        console.error(err);
        setError("Failed to load data");
      } finally {
        setLoading(false);
      }
    }

    fetchGraph();
  }, [symbol]);

  return (
    <div className="mt-6">
      <h2 className="text-xl font-semibold">Prediction Chart</h2>

      {loading && <p>Loading graph...</p>}
      {error && <p className="text-red-500">{error}</p>}

      {/* 📈 Graph */}
      {imageUrl && (
        <img
          src={imageUrl}
          alt="Stock Graph"
          className="mt-4 rounded shadow-lg"
        />
      )}

      {/* 📊 Future Predictions */}
      {futurePrices.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold">Future Predictions</h3>

          <ul className="mt-2 space-y-1">
            {futurePrices.map((price, i) => {
              const date = new Date(lastDate || new Date());
              date.setDate(date.getDate() + i + 1);

              const formattedDate = date.toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
              });

              return (
                <li key={i} className="flex justify-between w-60">
                  <span>{formattedDate}</span>
                  <span>₹{price.toFixed(2)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}