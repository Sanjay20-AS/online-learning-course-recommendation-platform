'use client';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';
import CourseCard from '@/components/CourseCard';
import { api, token } from '@/lib/api';

type Course = {
  id: string;
  title: string;
  description: string;
  level: string;
  skills: { name: string }[];
};

export default function Home() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [forYou, setForYou] = useState<Course[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/courses').then(setCourses).catch((e) => setError(e.message));
    if (token()) {
      api('/auth/me')
        .then((u) => api(`/recommendations/user?user_id=${encodeURIComponent(u.id)}&k=3`))
        .then(setForYou)
        .catch(() => {});
    } else {
      api('/recommendations/user?user_id=guest&k=3')
        .then(setForYou)
        .catch(() => {});
    }
  }, []);

  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto px-5 py-12">
        <div className="py-10">
          <p className="text-cyan-300 text-sm mb-3">LEARN AT YOUR PACE</p>
          <h1 className="text-4xl md:text-5xl font-bold max-w-2xl">
            Build skills that move you <span className="text-cyan-300">forward.</span>
          </h1>
          <p className="muted mt-5 max-w-xl">
            Explore practical courses, track your progress and discover what to learn next.
          </p>
          <a
            href="/courses"
            className="inline-block mt-7 bg-cyan-400 text-slate-950 px-5 py-3 rounded-lg font-semibold"
          >
            Explore courses
          </a>
        </div>

        {forYou.length > 0 && (
          <section className="mb-12">
            <div className="flex justify-between items-end mb-5">
              <div>
                <p className="text-cyan-300 text-sm">PERSONALIZED</p>
                <h2 className="text-2xl font-bold">For You</h2>
              </div>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {forYou.map((c) => (
                <CourseCard key={c.id} course={c} />
              ))}
            </div>
          </section>
        )}

        <div className="flex justify-between items-end mb-5">
          <div>
            <p className="text-cyan-300 text-sm">COURSE CATALOG</p>
            <h2 className="text-2xl font-bold">Popular learning paths</h2>
          </div>
          <a href="/courses" className="text-cyan-300 text-sm">
            View all →
          </a>
        </div>
        {error && (
          <p className="text-amber-300">
            {error}. Start the API and seed the database to load courses.
          </p>
        )}
        <div className="grid md:grid-cols-3 gap-4">
          {courses.slice(0, 6).map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>
      </main>
    </>
  );
}
