'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Nav from '@/components/Nav';
import CourseCard from '@/components/CourseCard';
import { api, token } from '@/lib/api';

export default function Dashboard() {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [allSkills, setAllSkills] = useState<{ id: string; name: string }[]>([]);
  const [targetSkills, setTargetSkills] = useState<string[]>(['Machine Learning', 'SQL']);
  const [skillGap, setSkillGap] = useState<{ missing_skills: string[]; courses: any[] }>({
    missing_skills: [],
    courses: [],
  });
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!token()) {
      setErr('Please sign in to view your dashboard.');
      return;
    }
    api('/courses/me/enrollments').then(setEnrollments).catch((e) => setErr(e.message));
    api('/courses/me/wishlist').then(setWishlist).catch(() => {});
    api('/courses/skills/all').then(setAllSkills).catch(() => {});
  }, []);

  useEffect(() => {
    const owned = new Set<string>();
    enrollments.forEach((e) => {
      if (e.status === 'COMPLETED') {
        (e.course?.skills || []).forEach((s: any) => owned.add(s.name));
      }
    });
    if (targetSkills.length > 0) {
      api(
        `/recommendations/skillgap?user_skills=${encodeURIComponent(
          [...owned].join(','),
        )}&target_skills=${encodeURIComponent(targetSkills.join(','))}`,
      )
        .then(setSkillGap)
        .catch(() => {});
    } else {
      setSkillGap({ missing_skills: [], courses: [] });
    }
  }, [enrollments, targetSkills]);

  function toggleSkill(name: string) {
    setTargetSkills((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name],
    );
  }

  return (
    <>
      <Nav />
      <main className="max-w-6xl mx-auto px-5 py-10 space-y-12">
        <div>
          <h1 className="text-3xl font-bold">Student Dashboard</h1>
          <p className="muted mt-1">Track your learning progress, saved courses, and skill gaps.</p>
        </div>

        {err && <p className="text-amber-300">{err}</p>}

        <section>
          <h2 className="text-2xl font-bold mb-4">My Enrollments</h2>
          {enrollments.length === 0 ? (
            <p className="muted text-sm">
              No enrollments yet. <Link href="/courses" className="text-cyan-300 underline">Explore courses</Link>.
            </p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {enrollments.map((e) => {
                const total = e.course?.lessons?.length || 0;
                const done = (e.progress || []).filter((p: any) => p.completed).length;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                return (
                  <Link
                    key={e.id}
                    href={`/courses/${e.courseId}`}
                    className="panel p-5 block hover:border-cyan-500 transition"
                  >
                    <div className="flex justify-between items-center text-xs text-cyan-300 mb-2">
                      <span>{e.course?.level}</span>
                      <span>{e.status}</span>
                    </div>
                    <h3 className="font-semibold text-lg">{e.course?.title}</h3>
                    <div className="w-full bg-slate-800 h-2 rounded-full mt-4 overflow-hidden">
                      <div className="bg-cyan-400 h-2" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="muted text-xs mt-2">
                      {done} of {total} lessons completed ({pct}%)
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-4">Skill Gap Recommendations</h2>
          <p className="muted text-sm mb-3">Select your target skills to find courses that bridge the gap:</p>
          <div className="flex flex-wrap gap-2 mb-5">
            {allSkills.map((s) => {
              const active = targetSkills.includes(s.name);
              return (
                <button
                  key={s.id}
                  onClick={() => toggleSkill(s.name)}
                  className={`px-3 py-1.5 rounded text-sm border transition ${
                    active
                      ? 'bg-cyan-400 text-slate-950 border-cyan-400 font-semibold'
                      : 'border-slate-700 muted'
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
          {skillGap.missing_skills?.length > 0 && (
            <p className="text-xs text-cyan-300 mb-4">
              Missing skills: {skillGap.missing_skills.join(', ')}
            </p>
          )}
          <div className="grid md:grid-cols-3 gap-4">
            {(skillGap.courses || []).map((c: any) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-4">Saved Wishlist</h2>
          {wishlist.length === 0 ? (
            <p className="muted text-sm">No courses saved in your wishlist.</p>
          ) : (
            <div className="grid md:grid-cols-3 gap-4">
              {wishlist.map((w) => (
                <CourseCard key={w.id} course={w.course} />
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
