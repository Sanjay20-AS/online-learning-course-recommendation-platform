import { PrismaService } from '../prisma.service';
declare class ProgressDto {
    enrollmentId: string;
    lessonId: string;
    completed: boolean;
    secondsWatched: number;
}
export declare class ProgressController {
    private db;
    constructor(db: PrismaService);
    update(d: ProgressDto, user: any): Promise<{
        id: string;
        enrollmentId: string;
        lessonId: string;
        completed: boolean;
        secondsWatched: number;
        updatedAt: Date;
    }>;
}
export {};
