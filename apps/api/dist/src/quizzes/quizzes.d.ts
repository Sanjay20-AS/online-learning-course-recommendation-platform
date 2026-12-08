import { PrismaService } from '../prisma.service';
export declare class SubmitQuizDto {
    answers: number[];
}
export declare class CreateQuizDto {
    title: string;
    lessonId?: string;
    passPct?: number;
    items: {
        q: string;
        options: string[];
        answerIndex: number;
    }[];
}
export declare class QuizzesController {
    private db;
    constructor(db: PrismaService);
    submit(quizId: string, d: SubmitQuizDto, user: any): Promise<{
        scorePct: number;
        passed: boolean;
        correctCount: number;
        totalQuestions: number;
        passPct: number;
        attempt: {
            id: string;
            scorePct: number;
            passed: boolean;
            ts: Date;
            quizId: string;
            userId: string;
        };
    }>;
    attempts(quizId: string, user: any): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        scorePct: number;
        passed: boolean;
        ts: Date;
        quizId: string;
        userId: string;
    }[]>;
    create(courseId: string, d: CreateQuizDto): import(".prisma/client").Prisma.Prisma__QuizClient<{
        id: string;
        courseId: string;
        lessonId: string | null;
        title: string;
        items: import("@prisma/client/runtime/library").JsonValue;
        passPct: number;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import(".prisma/client").Prisma.PrismaClientOptions>;
}
