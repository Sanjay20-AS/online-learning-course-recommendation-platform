import { Controller, Get, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaService } from './prisma.service';
import { AuthController, AuthService, JwtGuard, RolesGuard } from './auth/auth';
import { CoursesController } from './courses/courses';
import { ProgressController } from './enrollments/enrollments';
import { InteractionsController } from './interactions/interactions';
import { RecommendationsController } from './recommendations/recommendations';
import { QuizzesController } from './quizzes/quizzes';
import { AdminController } from './admin/admin';

@Controller()
class HealthController {
  @Get('health')
  health() {
    return { status: 'ok' };
  }
}

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'dev-only-change-me',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [
    HealthController,
    AuthController,
    CoursesController,
    ProgressController,
    InteractionsController,
    RecommendationsController,
    QuizzesController,
    AdminController,
  ],
  providers: [PrismaService, AuthService, JwtGuard, RolesGuard],
})
export class AppModule {}
