import { PrismaService } from '../prisma.service';
export declare class RatingDto {
    stars: number;
    comment?: string;
}
export declare class CoursesController {
    private db;
    constructor(db: PrismaService);
    list(q?: string, level?: string): Promise<({
        author: {
            name: string;
        };
        skills: {
            id: string;
            name: string;
        }[];
        _count: {
            ratings: number;
            enrollments: number;
        };
    } & {
        id: string;
        title: string;
        subtitle: string | null;
        description: string;
        level: import(".prisma/client").$Enums.Level;
        tags: string[];
        thumbnailUrl: string | null;
        authorId: string;
        createdAt: Date;
    })[]>;
    myEnrollments(user: any): import(".prisma/client").Prisma.PrismaPromise<({
        course: {
            lessons: {
                id: string;
                title: string;
                courseId: string;
                contentMd: string;
                videoUrl: string | null;
                order: number;
                durationS: number;
            }[];
            skills: {
                id: string;
                name: string;
            }[];
        } & {
            id: string;
            title: string;
            subtitle: string | null;
            description: string;
            level: import(".prisma/client").$Enums.Level;
            tags: string[];
            thumbnailUrl: string | null;
            authorId: string;
            createdAt: Date;
        };
        progress: {
            id: string;
            enrollmentId: string;
            lessonId: string;
            completed: boolean;
            secondsWatched: number;
            updatedAt: Date;
        }[];
    } & {
        id: string;
        userId: string;
        courseId: string;
        status: import(".prisma/client").$Enums.EnrollStatus;
        startedAt: Date;
        completedAt: Date | null;
    })[]>;
    myWishlist(user: any): import(".prisma/client").Prisma.PrismaPromise<({
        course: {
            skills: {
                id: string;
                name: string;
            }[];
        } & {
            id: string;
            title: string;
            subtitle: string | null;
            description: string;
            level: import(".prisma/client").$Enums.Level;
            tags: string[];
            thumbnailUrl: string | null;
            authorId: string;
            createdAt: Date;
        };
    } & {
        id: string;
        createdAt: Date;
        userId: string;
        courseId: string;
    })[]>;
    allSkills(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
    }[]>;
    get(id: string): Promise<{
        quizzes: {
            items: any[];
            id: string;
            title: string;
            courseId: string;
            lessonId: string | null;
            passPct: number;
        }[];
        author: {
            name: string;
        };
        lessons: {
            id: string;
            title: string;
            courseId: string;
            contentMd: string;
            videoUrl: string | null;
            order: number;
            durationS: number;
        }[];
        ratings: ({
            user: {
                name: string;
            };
        } & {
            id: string;
            createdAt: Date;
            userId: string;
            courseId: string;
            stars: number;
            comment: string | null;
        })[];
        skills: {
            id: string;
            name: string;
        }[];
        id: string;
        title: string;
        subtitle: string | null;
        description: string;
        level: import(".prisma/client").$Enums.Level;
        tags: string[];
        thumbnailUrl: string | null;
        authorId: string;
        createdAt: Date;
    }>;
    enroll(courseId: string, user: any): Promise<{
        id: string;
        userId: string;
        courseId: string;
        status: import(".prisma/client").$Enums.EnrollStatus;
        startedAt: Date;
        completedAt: Date | null;
    }>;
    addWishlist(courseId: string, user: any): Promise<{
        id: string;
        createdAt: Date;
        userId: string;
        courseId: string;
    }>;
    removeWishlist(courseId: string, user: any): Promise<{
        removed: boolean;
    }>;
    rate(courseId: string, d: RatingDto, user: any): Promise<{
        user: {
            name: string;
        };
    } & {
        id: string;
        createdAt: Date;
        userId: string;
        courseId: string;
        stars: number;
        comment: string | null;
    }>;
}
