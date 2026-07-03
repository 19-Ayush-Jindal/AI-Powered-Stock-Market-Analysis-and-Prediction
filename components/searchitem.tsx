"use client";
import { useRouter } from "next/navigation";

// // export default function SearchItem({ item }: any) {
// //   const router = useRouter();

// //   return (
// //     <div
// //       onClick={() => router.push(`/stock/${item.symbol}`)}
// //       className="px-4 py-2 hover:bg-blue-500 hover:text-white cursor-pointer flex justify-between"
// //     >
// //       <span>{item.name}</span>
// //       <span className="text-sm text-gray-400">{item.symbol}</span>
// //     </div>
// //   );
// // }
// export default function SearchItem({ item, isSelected }: any) {
  // const router = useRouter();

//   return (
//     <div
//       onClick={() => router.push(`/stock/${item.symbol}`)}
//       className={`px-4 py-2 cursor-pointer flex justify-between ${
//         isSelected
//           ? "bg-blue-500 text-white"
//           : "hover:bg-blue-100"
//       }`}
//     >
//       <span>{item.name}</span>
//       <span className="text-sm">{item.symbol}</span>
//     </div>
//   );
// }
export default function SearchItem({ item, isSelected }: any) {
  const router = useRouter();

  return (
    <div
    onClick={() => router.push(`/stock/${item.symbol}`)}
      className={`flex justify-between p-3 cursor-pointer transition
        ${
          isSelected
            ? "bg-blue-600 text-white"
            : "bg-gray-900 text-gray-200 hover:bg-gray-700 hover:text-white"
        }`}
    >
      <span>{item.name}</span>
      <span className="text-gray-400">{item.symbol}</span>
    </div>
  );
}