// Date lock: drivers add daily entries for today only. The Super Admin can unlock past days here,
// choosing which drivers, from which date, and until when. Saved in settings/dateLock;
// the Firestore rules check it on every entry (firebase/firestore.rules in the driver app repo).
import React, { useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, setDoc, Timestamp } from 'firebase/firestore';
import { Lock, LockOpen, Search, Users } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { useApp } from '../context/AppContext';

interface DateLock {
  unlocked: boolean;
  fromDate: string;
  until: Date;
  drivers: string[];
}

// dates as the driver app sees them (India time)
const indiaDate = (ms = Date.now()) => new Date(ms + 330 * 60000).toISOString().slice(0, 10);
const daysAgo = (k: number) => indiaDate(Date.now() - k * 864e5);
const prettyDate = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const prettyTime = (d: Date) =>
  d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
// value for <input type="datetime-local"> in the admin's own time
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

const DURATIONS = [
  { label: '1 hour', hours: 1 },
  { label: '24 hours', hours: 24 },
  { label: '3 days', hours: 72 },
  { label: '7 days', hours: 168 },
];

export const DateLockCard: React.FC = () => {
  const { drivers, showToast } = useApp();
  const [lock, setLock] = useState<DateLock | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(Date.now());

  // form
  const [fromDate, setFromDate] = useState(daysAgo(7));
  const [until, setUntil] = useState(localInput(new Date(Date.now() + 24 * 3600e3)));
  const [who, setWho] = useState<'all' | 'some'>('all');
  const [picked, setPicked] = useState<string[]>([]);
  const [search, setSearch] = useState('');

  useEffect(
    () =>
      onSnapshot(
        doc(db, 'settings', 'dateLock'),
        (snap) => {
          const d = snap.data();
          setLock(
            d
              ? {
                  unlocked: !!d.unlocked,
                  fromDate: d.fromDate || '',
                  until: d.until?.toDate ? d.until.toDate() : new Date(0),
                  drivers: Array.isArray(d.drivers) ? d.drivers : [],
                }
              : null
          );
          setLoaded(true);
        },
        () => setLoaded(true)
      ),
    []
  );
  // the card switches to Locked by itself when the unlock time is over
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const appDrivers = useMemo(
    () => drivers.filter((d) => d.appUid).sort((a, b) => a.fullName.localeCompare(b.fullName)),
    [drivers]
  );
  const nameOf = (uid: string) => appDrivers.find((d) => d.appUid === uid)?.fullName || 'A removed driver';
  const isOpen = !!lock && lock.unlocked && lock.until.getTime() > now;
  const today = indiaDate(now);
  const yesterday = daysAgo(1);

  const startEditing = () => {
    if (isOpen && lock) {
      setFromDate(lock.fromDate);
      setUntil(localInput(lock.until));
      setWho(lock.drivers.length ? 'some' : 'all');
      setPicked(lock.drivers);
    } else {
      setFromDate(daysAgo(7));
      setUntil(localInput(new Date(Date.now() + 24 * 3600e3)));
      setWho('all');
      setPicked([]);
    }
    setSearch('');
    setEditing(true);
  };

  const save = async (data: { unlocked: boolean; fromDate: string; until: Date; drivers: string[] }) => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'dateLock'), {
        unlocked: data.unlocked,
        fromDate: data.fromDate,
        until: Timestamp.fromDate(data.until),
        drivers: data.drivers,
        updatedBy: auth.currentUser?.uid,
        updatedAt: serverTimestamp(),
      });
      return true;
    } catch (e) {
      showToast({ type: 'error', title: 'Could not save', message: e instanceof Error ? e.message : String(e) });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const untilDate = new Date(until);
    if (!fromDate || fromDate >= today)
      return showToast({ type: 'error', title: 'Pick a past date', message: 'The "from" date must be before today.' });
    if (isNaN(untilDate.getTime()) || untilDate.getTime() <= Date.now())
      return showToast({ type: 'error', title: 'Pick a later time', message: 'The unlock must end in the future.' });
    if (who === 'some' && picked.length === 0)
      return showToast({ type: 'error', title: 'Choose drivers', message: 'Tick at least one driver, or choose All drivers.' });
    const drivers = who === 'all' ? [] : picked;
    if (await save({ unlocked: true, fromDate, until: untilDate, drivers })) {
      setEditing(false);
      showToast({
        type: 'success',
        title: 'Past days unlocked',
        message: `${drivers.length ? `${drivers.length} driver(s)` : 'All drivers'} can add entries from ${prettyDate(fromDate)} until ${prettyTime(untilDate)}.`,
      });
    }
  };

  const lockNow = async () => {
    if (!lock) return;
    if (await save({ ...lock, unlocked: false })) {
      setEditing(false);
      showToast({ type: 'success', title: 'Locked', message: 'Drivers can add entries for today only.' });
    }
  };

  const shown = appDrivers.filter((d) =>
    (d.fullName + ' ' + d.phone).toLowerCase().includes(search.trim().toLowerCase())
  );
  const toggle = (uid: string) =>
    setPicked((p) => (p.includes(uid) ? p.filter((x) => x !== uid) : [...p, uid]));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
            isOpen ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-[#0D642F]'
          }`}
        >
          {isOpen ? <LockOpen className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-slate-900">Date lock for daily entries</h3>
          <p className="text-xs text-slate-500">
            {!loaded
              ? 'Loading…'
              : isOpen && lock
                ? `Unlocked: ${lock.drivers.length ? `${lock.drivers.length} driver(s)` : 'all drivers'} can add entries from ${prettyDate(lock.fromDate)}, until ${prettyTime(lock.until)}.`
                : 'Locked: drivers can add an entry for today only.'}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
            isOpen ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          {isOpen ? <LockOpen className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
          {isOpen ? 'Unlocked' : 'Locked'}
        </span>
        {loaded && !editing && (
          <div className="flex gap-2">
            {isOpen && (
              <button
                type="button"
                onClick={lockNow}
                disabled={saving}
                className="rounded-xl bg-[#0D642F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B5528] disabled:opacity-60"
              >
                Lock now
              </button>
            )}
            <button
              type="button"
              onClick={startEditing}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                isOpen
                  ? 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                  : 'bg-amber-500 text-white hover:bg-amber-600'
              }`}
            >
              {isOpen ? 'Change' : 'Unlock past days'}
            </button>
          </div>
        )}
      </div>

      {isOpen && lock && lock.drivers.length > 0 && !editing && (
        <p className="flex flex-wrap items-center gap-1.5 px-5 py-3 text-xs text-slate-600">
          <Users className="h-3.5 w-3.5 text-slate-400" />
          {lock.drivers.map((uid) => (
            <span key={uid} className="rounded-full bg-slate-100 px-2 py-0.5">
              {nameOf(uid)}
            </span>
          ))}
        </p>
      )}

      {editing && (
        <form onSubmit={unlock} className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">Allow entries from</span>
              <input
                type="date"
                value={fromDate}
                max={yesterday}
                onChange={(e) => setFromDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0D642F] focus:outline-none"
                required
              />
              <span className="mt-1 block text-[11px] text-slate-500">Drivers can add any missed day from this date up to today.</span>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-600">Lock again at</span>
              <input
                type="datetime-local"
                value={until}
                onChange={(e) => setUntil(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0D642F] focus:outline-none"
                required
              />
              <span className="mt-2 flex flex-wrap gap-1.5">
                {DURATIONS.map((d) => (
                  <button
                    key={d.hours}
                    type="button"
                    onClick={() => setUntil(localInput(new Date(Date.now() + d.hours * 3600e3)))}
                    className="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-[#0D642F] hover:text-[#0D642F]"
                  >
                    {d.label}
                  </button>
                ))}
              </span>
            </label>
          </div>

          <fieldset>
            <legend className="text-xs font-semibold text-slate-600">Which drivers</legend>
            <div className="mt-1 flex gap-2">
              {(['all', 'some'] as const).map((w) => (
                <label
                  key={w}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${
                    who === w ? 'border-[#0D642F] bg-emerald-50 text-[#0D642F]' : 'border-slate-200 text-slate-700'
                  }`}
                >
                  <input type="radio" name="who" checked={who === w} onChange={() => setWho(w)} className="accent-[#0D642F]" />
                  {w === 'all' ? 'All drivers' : 'Selected drivers'}
                </label>
              ))}
            </div>
            {who === 'some' && (
              <div className="mt-3 rounded-xl border border-slate-200">
                <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name or phone"
                    className="w-full text-sm focus:outline-none"
                  />
                  <span className="whitespace-nowrap text-xs text-slate-500">{picked.length} chosen</span>
                </div>
                <ul className="max-h-56 overflow-y-auto divide-y divide-slate-50">
                  {shown.length === 0 && <li className="px-3 py-3 text-sm text-slate-500">No drivers in the app match.</li>}
                  {shown.map((d) => (
                    <li key={d.appUid}>
                      <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={picked.includes(d.appUid!)}
                          onChange={() => toggle(d.appUid!)}
                          className="accent-[#0D642F]"
                        />
                        <span className="flex-1 truncate text-slate-800">{d.fullName}</span>
                        <span className="text-xs tabular-nums text-slate-500">{d.phone}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </fieldset>

          <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
            Each past entry still needs a km total above the driver's last one, and a meter photo. One entry per day.
          </p>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
            >
              {saving ? 'Saving…' : isOpen ? 'Save changes' : 'Unlock'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
