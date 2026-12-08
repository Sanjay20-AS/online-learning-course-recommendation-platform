'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Nav from '@/components/Nav';
import CourseCard from '@/components/CourseCard';
import { api, token } from '@/lib/api';

type Lesson = {
  id: string;
  title: string;
  contentMd: string;
  videoUrl?: string | null;
  order: number;
  durationS: number;
};

type QuizItem = {
  q: string;
  options: string[];
};

type Quiz = {
  id: string;
  title: string;
  passPct: number;
  items: QuizItem[];
};

type Rating = {
  id: string;
  stars: number;
  comment?: string | null;
  user?: { name: string };
};

type Course = {
  id: string;
  title: string;
  description: string;
  level: string;
  lessons: Lesson[];
  skills: { name: string }[];
  quizzes: Quiz[];
  ratings: Rating[];
};

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>();
  const [course, setCourse] = useState<Course | null>(null);
  const [similar, setSimilar] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [enrollment, setEnrollment] = useState<any>(null);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [wishlisted, setWishlisted] = useState(false);

  // Quiz state
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [quizResult, setQuizResult] = useState<Record<string, any>>({});

  // Rating state
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');

  useEffect(() => {
    api(`/courses/${id}`)
      .then((c) => {
        setCourse(c);
        if (c.lessons?.length) setActiveLesson(c.lessons[0]);
      })
      .catch((e) => setMsg(e.message));

    api(`/recommendations/similar?course_id=${encodeURIComponent(id)}&k=3`)
      .then(setSimilar)
      .catch(() => {});

    if (token()) {
      api('/interactions', {
        method: 'POST',
        body: JSON.stringify({ courseId: id, event: 'view' }),
      }).catch(() => {});

      api('/courses/me/enrollments')
        .then((list: any[]) => {
          const found = list.find((e) => e.courseId === id);
          if (found) {
            setEnrollment(found);
            const done = new Set<string>(
              (found.progress || [])
                .filter((p: any) => p.completed)
                .map((p: any) => p.lessonId),
            );
            setCompletedLessons(done);
          }
        })
        .catch(() => {});

      api('/courses/me/wishlist')
        .then((list: any[]) => {
          setWishlisted(list.some((w) => w.courseId === id));
        })
        .catch(() => {});
    }
  }, [id]);

  async function enroll() {
    try {
      const e = await api(`/courses/${id}/enroll`, { method: 'POST' });
      setEnrollment(e);
      setMsg('You are enrolled!');
    } catch (e: any) {
      setMsg(token() ? 'Could not enroll: ' + e.message : 'Please sign in before enrolling.');
    }
  }

  async function toggleWishlist() {
    if (!token()) {
      setMsg('Please sign in to save courses to your wishlist.');
      return;
    }
    try {
      if (wishlisted) {
        await api(`/courses/${id}/wishlist`, { method: 'DELETE' });
        setWishlisted(false);
      } else {
        await api(`/courses/${id}/wishlist`, { method: 'POST' });
        setWishlisted(true);
      }
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  async function openLesson(l: Lesson) {
    setActiveLesson(l);
    if (token()) {
      api('/interactions', {
        method: 'POST',
        body: JSON.stringify({ courseId: id, event: 'lesson_start', meta: { lessonId: l.id } }),
      }).catch(() => {});
    }
  }

  async function markCompleted(lessonId: string) {
    if (!enrollment) {
      setMsg('Enroll in this course first to track progress.');
      return;
    }
    try {
      await api('/progress', {
        method: 'POST',
        body: JSON.stringify({
          enrollmentId: enrollment.id,
          lessonId,
          completed: true,
          secondsWatched: activeLesson?.durationS || 300,
        }),
      });
      setCompletedLessons((prev) => new Set(prev).add(lessonId));
      await api('/interactions', {
        method: 'POST',
        body: JSON.stringify({ courseId: id, event: 'lesson_complete', meta: { lessonId } }),
      }).catch(() => {});
      setMsg('Lesson marked as completed!');
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  async function submitQuiz(quizId: string, totalItems: number) {
    if (!token()) {
      setMsg('Please sign in to submit quizzes.');
      return;
    }
    const selected = answers[quizId] || Array(totalItems).fill(-1);
    try {
      const res = await api(`/quizzes/${quizId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers: selected }),
      });
      setQuizResult((prev) => ({ ...prev, [quizId]: res }));
    } catch (e: any) {
      setMsg(e.message);
    }
  }

  async function submitRating(e: React.FormEvent) {
    e.preventDefault();
    if (!token()) {
      setMsg('Please sign in to rate this course.');
      return;
    }
    try {
      const r = await api(`/courses/${id}/ratings`, {
        method: 'POST',
        body: JSON.stringify({ stars, comment }),
      });
      setCourse((prev) =>
        prev
          ? {
              ...prev,
              ratings: [r, ...prev.ratings.filter((x) => x.id !== r.id)],
            }
          : prev,
      );
      setComment('');
      setMsg('Thank you for your review!');
    } catch (err: any) {
      setMsg(err.message);
    }
  }

  const totalLessons = course?.lessons?.length || 0;
  const completedCount = completedLessons.size;
  const pct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  return (
    <>
      <Nav />
      <main className="max-w-4xl mx-auto px-5 py-10">
        {!course ? (
          <p className="muted">{msg || 'Loading course...'}</p>
        ) : (
          <>
            <div className="flex justify-between items-start gap-4 flex-wrap">
              <div>
                <p className="text-cyan-300 text-sm">{course.level}</p>
                <h1 className="text-4xl font-bold mt-2">{course.title}</h1>
              </div>
              {enrollment && (
                <span className="bg-slate-800 border border-cyan-500/40 text-cyan-300 px-3 py-1 rounded-full text-sm">
                  {pct === 100 ? 'Completed (100%)' : `Progress: ${pct}%`}
                </span>
              )}
            </div>

            <p className="muted mt-4">{course.description}</p>
            <div className="flex gap-2 flex-wrap mt-4">
              {course.skills?.map((s) => (
                <span key={s.name} className="bg-slate-800 rounded px-3 py-1 text-sm">
                  {s.name}
                </span>
              ))}
            </div>

            <div className="flex gap-3 mt-7 flex-wrap">
              <button
                onClick={enroll}
                className="bg-cyan-400 text-slate-950 px-5 py-3 rounded-lg font-semibold"
              >
                {enrollment ? 'Enrolled' : 'Enroll now'}
              </button>
              <button
                onClick={toggleWishlist}
                className="border border-slate-700 px-5 py-3 rounded-lg text-sm hover:border-cyan-400"
              >
                {wishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </button>
            </div>
            {msg && <p className="mt-3 text-sm text-cyan-200">{msg}</p>}

            <h2 className="text-2xl font-bold mt-12 mb-4">Course lessons</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-2">
                {course.lessons?.map((l) => {
                  const isDone = completedLessons.has(l.id);
                  const isActive = activeLesson?.id === l.id;
                  return (
                    <button
                      key={l.id}
                      onClick={() => openLesson(l)}
                      className={`w-full text-left panel p-4 transition ${
                        isActive ? 'border-cyan-400' : ''
                      }`}
                    >
                      <div className="flex justify-between items-center text-sm">
                        <span className="font-semibold">
                          {l.order}. {l.title}
                        </span>
                        {isDone && <span className="text-emerald-400 text-xs">Done</span>}
                      </div>
                      <span className="muted text-xs">{Math.ceil(l.durationS / 60)} min</span>
                    </button>
                  );
                })}
              </div>

              <div className="md:col-span-2 panel p-6">
                {activeLesson ? (
                  <>
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-xl font-bold">
                        {activeLesson.order}. {activeLesson.title}
                      </h3>
                      {enrollment && !completedLessons.has(activeLesson.id) && (
                        <button
                          onClick={() => markCompleted(activeLesson.id)}
                          className="bg-emerald-500 text-slate-950 px-3 py-1.5 rounded text-sm font-semibold"
                        >
                          Mark completed
                        </button>
                      )}
                    </div>
                    {activeLesson.videoUrl && (
                      <p className="text-xs text-cyan-300 mb-3">
                        Video: {activeLesson.videoUrl}
                      </p>
                    )}
                    <div className="muted text-sm whitespace-pre-line leading-relaxed">
                      {activeLesson.contentMd.replaceAll('#', '')}
                    </div>
                  </>
                ) : (
                  <p className="muted">Select a lesson to start learning.</p>
                )}
              </div>
            </div>

            {course.quizzes?.length > 0 && (
              <section className="mt-12">
                <h2 className="text-2xl font-bold mb-4">Knowledge Check</h2>
                {course.quizzes.map((quiz) => {
                  const res = quizResult[quiz.id];
                  return (
                    <div key={quiz.id} className="panel p-6 space-y-5">
                      <div className="flex justify-between items-center">
                        <h3 className="text-lg font-semibold">{quiz.title}</h3>
                        <span className="muted text-xs">Pass: {quiz.passPct}%</span>
                      </div>
                      {quiz.items.map((item, qIdx) => (
                        <div key={qIdx} className="space-y-2">
                          <p className="font-medium text-sm">
                            {qIdx + 1}. {item.q}
                          </p>
                          <div className="space-y-1.5">
                            {item.options.map((opt, oIdx) => (
                              <label
                                key={oIdx}
                                className="flex items-center gap-2 text-sm muted cursor-pointer"
                              >
                                <input
                                  type="radio"
                                  name={`quiz-${quiz.id}-${qIdx}`}
                                  checked={(answers[quiz.id]?.[qIdx] ?? -1) === oIdx}
                                  onChange={() => {
                                    setAnswers((prev) => {
                                      const arr = [
                                        ...(prev[quiz.id] || Array(quiz.items.length).fill(-1)),
                                      ];
                                      arr[qIdx] = oIdx;
                                      return { ...prev, [quiz.id]: arr };
                                    });
                                  }}
                                />
                                {opt}
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={() => submitQuiz(quiz.id, quiz.items.length)}
                        className="bg-cyan-400 text-slate-950 px-4 py-2 rounded font-semibold text-sm"
                      >
                        Submit Quiz
                      </button>
                      {res && (
                        <p
                          className={`text-sm font-semibold ${
                            res.passed ? 'text-emerald-400' : 'text-amber-300'
                          }`}
                        >
                          Score: {res.scorePct}% ({res.correctCount}/{res.totalQuestions}) —{' '}
                          {res.passed ? 'Passed!' : 'Try again'}
                        </p>
                      )}
                    </div>
                  );
                })}
              </section>
            )}

            <section className="mt-12">
              <h2 className="text-2xl font-bold mb-4">Ratings & Reviews</h2>
              <form onSubmit={submitRating} className="panel p-5 mb-5 space-y-3">
                <div className="flex items-center gap-3">
                  <label className="text-sm">Rating:</label>
                  <select
                    value={stars}
                    onChange={(e) => setStars(Number(e.target.value))}
                    className="bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-sm"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} Stars
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your experience with this course..."
                  className="w-full bg-slate-900 border border-slate-700 rounded p-3 text-sm"
                  rows={2}
                />
                <button className="bg-cyan-400 text-slate-950 px-4 py-2 rounded text-sm font-semibold">
                  Submit Review
                </button>
              </form>
              <div className="space-y-3">
                {course.ratings?.map((r) => (
                  <div key={r.id} className="panel p-4">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold">{r.user?.name || 'Student'}</span>
                      <span className="text-amber-300">{'★'.repeat(r.stars)}</span>
                    </div>
                    {r.comment && <p className="muted text-sm mt-1">{r.comment}</p>}
                  </div>
                ))}
              </div>
            </section>

            {similar.length > 0 && (
              <section className="mt-12">
                <h2 className="text-2xl font-bold mb-4">Similar Courses</h2>
                <div className="grid md:grid-cols-3 gap-4">
                  {similar.map((c) => (
                    <CourseCard key={c.id} course={c} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </>
  );
}
