import { PrismaService } from '../prisma.service';
export declare class RecommendationsController {
    private db;
    constructor(db: PrismaService);
    private recoUrl;
    sync(): Promise<any>;
    user(userId?: string, k?: string): Promise<({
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
    })[]>;
    similar(id: string, k?: string): Promise<({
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
    })[]>;
    skillgap(userSkills?: string, targetSkills?: string): Promise<any>;
}
