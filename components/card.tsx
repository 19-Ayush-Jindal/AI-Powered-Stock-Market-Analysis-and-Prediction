export default function Card({ title, value }: any) {
  return (
    <div className="bg-gray-900 p-4 rounded-xl shadow">
      <p className="text-gray-400 text-sm">{title}</p>
      <p className="text-xl font-bold mt-1">{value || "N/A"}</p>
    </div>
  );
}