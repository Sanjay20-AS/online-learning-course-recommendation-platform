'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, token } from '@/lib/api';

export default function Nav() {
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);

  useEffect(() => {
    if (token()) {
      api('/auth/me').then(setUser).catch(() => setUser(null));
    }
  }, []);

  function logout() {
    localStorage.removeItem('learnhub_token');
    setUser(null);
    window.location.href = '/';
  }

  return (
    <header className="border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-5 py-4 flex justify-between items-center">
        <Link href="/" className="font-bold text-xl">
          Learn<span className="text-cyan-400">Hub</span>
        </Link>
        <nav className="flex gap-5 text-sm muted items-center">
          <Link href="/">Home</Link>
          <Link href="/courses">Explore</Link>
          {user && <Link href="/dashboard">Dashboard</Link>}
          {user?.role === 'ADMIN' && <Link href="/admin">Admin</Link>}
          {user ? (
            <button onClick={logout} className="text-cyan-300 hover:underline">
              Sign out ({user.name.split(' ')[0]})
            </button>
          ) : (
            <Link href="/login">Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
