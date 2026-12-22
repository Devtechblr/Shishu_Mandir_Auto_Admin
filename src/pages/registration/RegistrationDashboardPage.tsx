// Registration Admin home: how many applications are at each step
import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { StatusPill } from './applicationUi';

export const RegistrationDashboardPage: React.FC<{ basePath?: string }> = ({ basePath = '/registration' }) => {
  const { applications, session } = useApp();
  const unregistered = applications.filter((a) => a.status === 'In Progress');
  const completed = applications.filter((a) => a.status === 'Completed');
  const rejected = applications.filter((a) => a.status === 'Rejected');

  const card = (label: string, value: number, to: string, tone = 'text-slate-900') => (
    <Link to={to} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm hover:border-[#168D45]">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold ${tone}`}>{value}</p>
    </Link>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 font-heading">Hello, {session?.name?.split(' ')[0]}</h1>
        <p className="mt-1 text-sm text-slate-600">New lady driver applications, step by step.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {card('Registered', completed.length, `${basePath}/applications?filter=completed`, 'text-emerald-700')}
        {card('Unregistered', unregistered.length, `${basePath}/applications`, 'text-amber-600')}
        {card('Rejected', rejected.length, `${basePath}/applications?filter=rejected`, 'text-red-600')}
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Recently updated</h2>
        {applications.length === 0 ? (
          <p className="text-sm text-slate-500">No applications yet. Start with “New Application”.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {applications.slice(0, 8).map((a) => (
              <Link key={a.id} to={`${basePath}/applications/${a.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{a.fullName}</p>
                  <p className="text-xs text-slate-500">{a.phone} · {a.updatedAt}</p>
                </div>
                <StatusPill app={a} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
