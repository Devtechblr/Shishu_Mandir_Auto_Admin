// Admin: summary cards (total drivers, km, earnings) and drivers who have not reported.
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Route,
  IndianRupee,
  Users,
  Search,
  Calendar,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const km = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString('en-IN')} km`;
const shortDay = (key: string) => new Date(key + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

export const AdminDashboardPage: React.FC = () => {
  const { drivers, dailyEntries } = useApp();
  const today = isoDay(new Date());
  const [day, setDay] = useState(today);
  const [searchQuery, setSearchQuery] = useState('');

  const data = useMemo(() => {
    const dayEntries = dailyEntries.filter((e) => e.date === day);
    const byDriver = new Map<string, { km: number; earnings: number }>();
    for (const e of dayEntries) {
      const prev = byDriver.get(e.driverId) || { km: 0, earnings: 0 };
      byDriver.set(e.driverId, { km: prev.km + e.km, earnings: prev.earnings + e.earnings });
    }

    const rows = drivers.map((d) => {
      const totals = byDriver.get(d.id) || { km: 0, earnings: 0 };
      return { d, km: totals.km, earnings: totals.earnings };
    });

    return {
      rows,
      dayKm: dayEntries.reduce((s, e) => s + e.km, 0),
      dayEarnings: dayEntries.reduce((s, e) => s + e.earnings, 0),
    };
  }, [drivers, dailyEntries, day]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.rows;
    return data.rows.filter(({ d }) =>
      [d.fullName, d.phone, d.autoRegistrationNumber, d.id].some((v) => (v || '').toLowerCase().includes(q)),
    );
  }, [data.rows, searchQuery]);

  const tiles = [
    { label: 'Total drivers', value: String(drivers.length), icon: Users, tone: 'text-[#168D45]' },
    { label: 'Kilometres', value: km(data.dayKm), icon: Route, tone: 'text-[#168D45]' },
    { label: 'Earnings', value: inr(data.dayEarnings), icon: IndianRupee, tone: 'text-[#168D45]' },
  ];

  return (
    <div className="space-y-6">
      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {tiles.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
              <Icon className={`h-4 w-4 shrink-0 ${tone}`} />
            </div>
            <p className="mt-2 truncate text-xl font-extrabold text-slate-900 font-heading sm:text-2xl">{value}</p>
          </div>
        ))}
      </div>

      {/* Search + Date icon below the 3 cards */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search driver by name, phone or auto number"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-800 shadow-sm focus:border-[#168D45] focus:outline-none"
          />
        </div>

        <label
          className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-[#168D45] hover:text-[#0D642F]"
          title={shortDay(day)}
          aria-label="Select date"
        >
          <Calendar className="h-5 w-5" />
          <input
            type="date"
            value={day}
            max={today}
            onChange={(e) => e.target.value && setDay(e.target.value)}
            onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label="Day"
          />
        </label>
      </div>

      {/* Drivers table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {filteredRows.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">
            {searchQuery.trim() ? 'No matching drivers found.' : 'No drivers yet.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 sm:px-5">Sl No</th>
                  <th className="px-4 py-3 sm:px-5">Driver Name</th>
                  <th className="px-4 py-3 sm:px-5">Phone No</th>
                  <th className="px-4 py-3 sm:px-5 text-right">KM</th>
                  <th className="px-4 py-3 sm:px-5 text-right">Earnings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map(({ d, km: driverKm, earnings }, idx) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 sm:px-5 tabular-nums text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-3 sm:px-5 font-semibold text-slate-900">
                      <Link to={`/admin/drivers/${d.id}/report`} className="hover:text-[#0D642F] hover:underline">
                        {d.fullName}
                      </Link>
                    </td>
                    <td className="px-4 py-3 sm:px-5 tabular-nums text-slate-600">{d.phone}</td>
                    <td className="px-4 py-3 sm:px-5 text-right tabular-nums text-slate-700">{km(driverKm)}</td>
                    <td className="px-4 py-3 sm:px-5 text-right font-semibold tabular-nums text-slate-900">{inr(earnings)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
