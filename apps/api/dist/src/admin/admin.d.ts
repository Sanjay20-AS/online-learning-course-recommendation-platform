import { PrismaService } from '../prisma.service';
export declare class AdminController {
    private db;
    constructor(db: PrismaService);
    analytics(): Promise<{
        totalStudents: number;
        totalInstructors: number;
        totalCourses: number;
        totalEnrollments: number;
        completionRate: number;
        averageRating: number;
        quizPassRate: number;
        popularCourses: {
            id: string;
            title: string;
            level: import(".prisma/client").$Enums.Level;
            _count: {
                ratings: number;
                enrollments: number;
            };
        }[];
    }>;
}
