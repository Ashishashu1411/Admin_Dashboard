import { useMemo, useState } from "react";

const DataTable = ({ columns, data, placeholder = "Search..." }) => {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query) return data;
    return data.filter((row) => JSON.stringify(row).toLowerCase().includes(query.toLowerCase()));
  }, [data, query]);

  return (
    <div className="glass spark-card rounded-2xl p-4 shadow-glass">
      <input
        className="mb-4 w-full rounded-xl border border-slate-200 bg-white/70 p-2 text-sm outline-none focus:border-cyan-400 dark:border-slate-700 dark:bg-slate-800/40"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              {columns.map((col) => (
                <th key={col.key} className="px-3 py-2 font-semibold text-slate-500 dark:text-slate-300">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, idx) => (
              <tr key={idx} className="border-b border-slate-100 dark:border-slate-800">
                {columns.map((col) => (
                  <td key={col.key} className="px-3 py-2">
                    {col.render ? col.render(row[col.key], row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DataTable;
