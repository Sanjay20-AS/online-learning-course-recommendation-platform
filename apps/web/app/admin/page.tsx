'use client';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';
import { api, token } from '@/lib/api';

export default function AdminDashboard() {
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!token()) {
      setErr('Please sign in as an admin to view analytics.');
      return;
    }
    api('/admin/analytics').then(setData).catch((e) => setErr(e.message));
  }, []);

  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto px-5 py-10">
        <h1 className="text-3xl font-bold mb-2">Admin Analytics</h1>
        <p className="muted mb-8">Platform-wide metrics from PostgreSQL.</p>

        {err && <p className="text-amber-300">{err}</p>}

        {data && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
              <div className="panel p-5">
                <p className="muted text-xs">Total Students</p>
                <p className="text-3xl font-bold mt-1">{data.totalStudents}</p>
              </div>
              <div className="panel p-5">
                <p className="muted text-xs">Total Instructors</p>
                <p className="text-3xl font-bold mt-1">{data.totalInstructors}</p>
              </div>
              <div className="panel p-5">
                <p className="muted text-xs">Total Courses</p>
                <p className="text-3xl font-bold mt-1">{data.totalCourses}</p>
              </div>
              <div className="panel p-5">
                <p className="muted text-xs">Total Enrollments</p>
                <p className="text-3xl font-bold mt-1">{data.totalEnrollments}</p>
              </div>
              <div className="panel p-5">
                <p className="muted text-xs">Completion Rate</p>
                <p className="text-3xl font-bold mt-1 text-cyan-300">{data.completionRate}%</p>
              </div>
              <div className="panel p-5">
                <p className="muted text-xs">Average Rating</p>
                <p className="text-3xl font-bold mt-1 text-amber-300">{data.averageRating} ★</p>
              </div>
              <div className="panel p-5">
                <p className="muted text-xs">Quiz Pass Rate</p>
                <p className="text-3xl font-bold mt-1 text-emerald-400">{data.quizPassRate}%</p>
              </div>
            </div>

            <h2 className="text-2xl font-bold mb-4">Most Popular Courses</h2>
            <div className="panel overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-cyan-300">
                  <tr>
                    <th className="p-4">Course</th>
                    <th className="p-4">Level</th>
                    <th className="p-4">Enrollments</th>
                    <th className="p-4">Ratings</th>
                  </tr>
                </thead>
                <tbody>
                  {(data.popularCourses || []).map((c: any) => (
                    <tr key={c.id} className="border-b border-slate-800/60">
                      <td className="p-4 font-medium">{c.title}</td>
                      <td className="p-4 muted">{c.level}</td>
                      <td className="p-4">{c._count?.enrollments ?? 0}</td>
                      <td className="p-4">{c._count?.ratings ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </>
  );
}
