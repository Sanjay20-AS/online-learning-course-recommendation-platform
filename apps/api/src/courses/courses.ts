import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { PrismaService } from '../prisma.service';
import { CurrentUser, JwtGuard } from '../auth/auth';

export class RatingDto {
  @IsInt()
  @Min(1)
  @Max(5)
  stars!: number;

  @IsOptional()
  @IsString()
  comment?: string;
}

@Controller('courses')
export class CoursesController {
  constructor(private db: PrismaService) {}

  @Get()
  async list(@Query('q') q?: string, @Query('level') level?: string) {
    return this.db.course.findMany({
      where: {
        ...(level ? { level: level as any } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { description: { contains: q, mode: 'insensitive' } },
                { tags: { has: q } },
              ],
            }
          : {}),
      },
      include: {
        skills: true,
        author: { select: { name: true } },
        _count: { select: { enrollments: true, ratings: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get('me/enrollments')
  @UseGuards(JwtGuard)
  myEnrollments(@CurrentUser() user: any) {
    return this.db.enrollment.findMany({
      where: { userId: user.sub },
      include: {
        course: { include: { lessons: true, skills: true } },
        progress: true,
      },
      orderBy: { startedAt: 'desc' },
    });
  }

  @Get('me/wishlist')
  @UseGuards(JwtGuard)
  myWishlist(@CurrentUser() user: any) {
    return this.db.wishlist.findMany({
      where: { userId: user.sub },
      include: { course: { include: { skills: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get('skills/all')
  allSkills() {
    return this.db.skill.findMany({ orderBy: { name: 'asc' } });
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const course = await this.db.course.findUnique({
      where: { id },
      include: {
        skills: true,
        lessons: { orderBy: { order: 'asc' } },
        author: { select: { name: true } },
        quizzes: true,
        ratings: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!course) throw new NotFoundException('Course not found');

    // Strip answerIndex from quiz items before sending to clients
    const sanitizedQuizzes = course.quizzes.map((q) => ({
      ...q,
      items: Array.isArray(q.items)
        ? (q.items as any[]).map(({ answerIndex, ...rest }) => rest)
        : [],
    }));

    return { ...course, quizzes: sanitizedQuizzes };
  }

  @Post(':id/enroll')
  @UseGuards(JwtGuard)
  async enroll(@Param('id') courseId: string, @CurrentUser() user: any) {
    const enrollment = await this.db.enrollment.upsert({
      where: { userId_courseId: { userId: user.sub, courseId } },
      create: { userId: user.sub, courseId },
      update: { status: 'ACTIVE' },
    });
    await this.db.interaction.create({
      data: { userId: user.sub, courseId, event: 'enroll' },
    });
    return enrollment;
  }

  @Post(':id/wishlist')
  @UseGuards(JwtGuard)
  async addWishlist(@Param('id') courseId: string, @CurrentUser() user: any) {
    const item = await this.db.wishlist.upsert({
      where: { userId_courseId: { userId: user.sub, courseId } },
      create: { userId: user.sub, courseId },
      update: {},
    });
    await this.db.interaction.create({
      data: { userId: user.sub, courseId, event: 'wishlist' },
    });
    return item;
  }

  @Delete(':id/wishlist')
  @UseGuards(JwtGuard)
  async removeWishlist(@Param('id') courseId: string, @CurrentUser() user: any) {
    await this.db.wishlist.deleteMany({
      where: { userId: user.sub, courseId },
    });
    return { removed: true };
  }

  @Post(':id/ratings')
  @UseGuards(JwtGuard)
  async rate(
    @Param('id') courseId: string,
    @Body() d: RatingDto,
    @CurrentUser() user: any,
  ) {
    const rating = await this.db.rating.upsert({
      where: { userId_courseId: { userId: user.sub, courseId } },
      create: {
        userId: user.sub,
        courseId,
        stars: d.stars,
        comment: d.comment,
      },
      update: { stars: d.stars, comment: d.comment },
      include: { user: { select: { name: true } } },
    });
    await this.db.interaction.create({
      data: {
        userId: user.sub,
        courseId,
        event: 'rate',
        meta: { stars: d.stars },
      },
    });
    return rating;
  }
}
