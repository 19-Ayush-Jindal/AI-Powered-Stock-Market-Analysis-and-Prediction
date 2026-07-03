import SearchItem from "./searchitem";

export default function SearchDropdown({ results, selectedIndex }: any) {
  if (!results.length) return null;

  return (
    // <div className="absolute w-full bg-white border mt-2 rounded-lg shadow">
    <div className="absolute w-full mt-2 bg-gray-900 border border-gray-700 rounded-xl shadow-lg z-50 overflow-hidden">
      {/* {results.map((item: any) => (
        <SearchItem key={item.symbol} item={item} />
      ))} */}
      {results.map((item: any, index: number) => (
  <SearchItem
    key={item.symbol}
    item={item}
    isSelected={index === selectedIndex}
  />
))}
    </div>
  );
}