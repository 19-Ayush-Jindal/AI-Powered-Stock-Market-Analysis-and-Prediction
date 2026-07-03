"use client";

import { useState, useEffect } from "react";
import SearchDropdown from "./searchdropdown";
import { useRouter } from "next/navigation";
import { Stock } from "@/types/stock";


export default function SearchBox() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  // const [results, setResults] = useState([]);
  const [results, setResults] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  
  useEffect(() => {
    
    const delay = setTimeout(() => {
      if (query.length >= 2) {
        setLoading(true);
        
        fetch(`/api/search?q=${query}`)
          .then((res) => res.json())
          .then(setResults)
          .finally(() => setLoading(false));
          setSelectedIndex(-1);
      }
    }, 300);

    return () => clearTimeout(delay);
  }, [query]);

  return (
    <div className="relative w-full max-w-xl">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full border px-4 py-3 rounded-lg"
        placeholder="Search stocks..."
        onKeyDown={(e) => {
  if (e.key === "ArrowDown") {
    setSelectedIndex((prev) =>
      prev < results.length - 1 ? prev + 1 : prev
    );
  }

  if (e.key === "ArrowUp") {
    setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
  }

  if (e.key === "Enter" && selectedIndex >= 0) {
    const selectedItem = results[selectedIndex];
    router.push(`/stock/${selectedItem.symbol}`);
  }
}}
      />
      {loading && <div className="mt-2 text-sm">Searching...</div>}
      <SearchDropdown results={results} selectedIndex={selectedIndex} />
    </div>
  );
}