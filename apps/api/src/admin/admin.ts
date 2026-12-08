import { Controller, Get, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { JwtGuard, Roles, RolesGuard } from '../auth/auth';

@Controller('admin')
@UseGuards(JwtGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private db: PrismaService) {}

  @Get('analytics')
  async analytics() {
    const [
      totalStudents,
      totalInstructors,
      totalCourses,
      totalEnrollments,
      completedEnrollments,
      ratingAgg,
      totalQuizAttempts,
      passedQuizAttempts,
      popularCourses,
    ] = await Promise.all([
      this.db.user.count({ where: { role: 'STUDENT' } }),
      this.db.user.count({ where: { role: 'INSTRUCTOR' } }),
      this.db.course.count(),
      this.db.enrollment.count(),
      this.db.enrollment.count({ where: { status: 'COMPLETED' } }),
      this.db.rating.aggregate({ _avg: { stars: true } }),
      this.db.quizAttempt.count(),
      this.db.quizAttempt.count({ where: { passed: true } }),
      this.db.course.findMany({
        take: 5,
        orderBy: { enrollments: { _count: 'desc' } },
        select: {
          id: true,
          title: true,
          level: true,
          _count: { select: { enrollments: true, ratings: true } },
        },
      }),
    ]);

    const completionRate =
      totalEnrollments > 0
        ? Math.round((completedEnrollments / totalEnrollments) * 100)
        : 0;
    const averageRating = ratingAgg._avg.stars
      ? Number(ratingAgg._avg.stars.toFixed(2))
      : 0;
    const quizPassRate =
      totalQuizAttempts > 0
        ? Math.round((passedQuizAttempts / totalQuizAttempts) * 100)
        : 0;

    return {
      totalStudents,
      totalInstructors,
      totalCourses,
      totalEnrollments,
      completionRate,
      averageRating,
      quizPassRate,
      popularCourses,
    };
  }
}
