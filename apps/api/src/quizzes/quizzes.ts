import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IsArray, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { PrismaService } from '../prisma.service';
import { CurrentUser, JwtGuard, Roles, RolesGuard } from '../auth/auth';

export class SubmitQuizDto {
  @IsArray()
  answers!: number[];
}

export class CreateQuizDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  lessonId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  passPct?: number;

  @IsArray()
  items!: { q: string; options: string[]; answerIndex: number }[];
}

@Controller()
@UseGuards(JwtGuard)
export class QuizzesController {
  constructor(private db: PrismaService) {}

  @Post('quizzes/:id/submit')
  async submit(
    @Param('id') quizId: string,
    @Body() d: SubmitQuizDto,
    @CurrentUser() user: any,
  ) {
    const quiz = await this.db.quiz.findUnique({ where: { id: quizId } });
    if (!quiz) throw new NotFoundException('Quiz not found');

    const items = Array.isArray(quiz.items) ? (quiz.items as any[]) : [];
    const total = items.length;
    let correct = 0;
    for (let i = 0; i < total; i++) {
      if (d.answers[i] === items[i]?.answerIndex) {
        correct++;
      }
    }

    const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const passed = scorePct >= quiz.passPct;

    const attempt = await this.db.quizAttempt.create({
      data: {
        quizId,
        userId: user.sub,
        scorePct,
        passed,
      },
    });

    return {
      scorePct,
      passed,
      correctCount: correct,
      totalQuestions: total,
      passPct: quiz.passPct,
      attempt,
    };
  }

  @Get('quizzes/:id/attempts')
  attempts(@Param('id') quizId: string, @CurrentUser() user: any) {
    return this.db.quizAttempt.findMany({
      where: { quizId, userId: user.sub },
      orderBy: { ts: 'desc' },
    });
  }

  @Post('courses/:courseId/quizzes')
  @UseGuards(RolesGuard)
  @Roles('INSTRUCTOR', 'ADMIN')
  create(
    @Param('courseId') courseId: string,
    @Body() d: CreateQuizDto,
  ) {
    return this.db.quiz.create({
      data: {
        courseId,
        lessonId: d.lessonId,
        title: d.title,
        passPct: d.passPct ?? 70,
        items: d.items,
      },
    });
  }
}
