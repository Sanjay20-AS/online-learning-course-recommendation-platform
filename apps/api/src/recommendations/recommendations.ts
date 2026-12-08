import { Controller, Get, Query } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Controller('recommendations')
export class RecommendationsController {
  constructor(private db: PrismaService) {}

  private recoUrl() {
    return process.env.RECO_URL || 'http://localhost:8000';
  }

  @Get('sync')
  async sync() {
    const [courses, events] = await Promise.all([
      this.db.course.findMany({ include: { skills: true } }),
      this.db.interaction.findMany(),
    ]);
    const payload = {
      courses: courses.map((c) => ({
        id: c.id,
        title: c.title,
        description: c.description,
        tags: c.tags,
        skills: c.skills.map((s) => s.name),
      })),
      events: events.map((e) => ({
        user_id: e.userId,
        course_id: e.courseId,
        event: e.event,
        ts: e.ts.toISOString(),
      })),
    };
    try {
      const r = await fetch(`${this.recoUrl()}/_load`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (r.ok) return r.json();
    } catch {
      // Fallback if recommendation service is unavailable
    }
    return { ok: false, fallback: true, courses: courses.length, events: events.length };
  }

  @Get('user')
  async user(@Query('user_id') userId = 'guest', @Query('k') k = '8') {
    const limit = Math.max(1, Math.min(Number(k) || 8, 50));
    const events =
      userId && userId !== 'guest'
        ? await this.db.interaction.findMany({
            where: { userId },
            select: { courseId: true },
          })
        : [];
    const ids = [...new Set(events.map((e) => e.courseId))];

    try {
      const r = await fetch(
        `${this.recoUrl()}/recommend/user?user_id=${encodeURIComponent(userId)}&k=${limit}`,
        { method: 'GET' },
      );
      if (r.ok) {
        const data = await r.json();
        if (Array.isArray(data.items) && data.items.length > 0) {
          return this.db.course.findMany({
            where: { id: { in: data.items } },
            include: { skills: true },
          });
        }
      }
    } catch {
      // Graceful fallback
    }

    return this.db.course.findMany({
      where: ids.length ? { id: { notIn: ids } } : undefined,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { skills: true },
    });
  }

  @Get('similar')
  async similar(@Query('course_id') id: string, @Query('k') k = '6') {
    const limit = Math.max(1, Math.min(Number(k) || 6, 50));
    try {
      const r = await fetch(
        `${this.recoUrl()}/recommend/similar?course_id=${encodeURIComponent(id)}&k=${limit}`,
      );
      if (r.ok) {
        const data = await r.json();
        if (Array.isArray(data.items) && data.items.length > 0) {
          return this.db.course.findMany({
            where: { id: { in: data.items, not: id } },
            include: { skills: true },
          });
        }
      }
    } catch {
      // Graceful fallback
    }

    return this.db.course.findMany({
      where: { id: { not: id } },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { skills: true },
    });
  }

  @Get('skillgap')
  async skillgap(
    @Query('user_skills') userSkills = '',
    @Query('target_skills') targetSkills = '',
  ) {
    const owned = userSkills.split(',').map((s) => s.trim()).filter(Boolean);
    const target = targetSkills.split(',').map((s) => s.trim()).filter(Boolean);

    try {
      const r = await fetch(`${this.recoUrl()}/recommend/skillgap`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ user_skills: owned, target_skills: target }),
      });
      if (r.ok) {
        const data = await r.json();
        return {
          ...data,
          courses: await this.db.course.findMany({
            where: { id: { in: data.items || [] } },
            include: { skills: true },
          }),
        };
      }
    } catch {
      // Graceful fallback
    }

    const ownedSet = new Set(owned);
    const missing = target.filter((s) => !ownedSet.has(s));
    const courses = missing.length
      ? await this.db.course.findMany({
          where: { skills: { some: { name: { in: missing } } } },
          take: 10,
          include: { skills: true },
        })
      : [];
    return { missing_skills: missing, items: courses.map((c) => c.id), courses };
  }
}
