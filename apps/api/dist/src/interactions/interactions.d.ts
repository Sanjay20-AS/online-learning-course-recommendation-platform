import { PrismaService } from '../prisma.service';
declare class EventDto {
    courseId: string;
    event: string;
    meta?: any;
}
export declare class InteractionsController {
    private db;
    constructor(db: PrismaService);
    create(d: EventDto, user: any): import(".prisma/client").Prisma.Prisma__InteractionClient<{
        id: string;
        event: string;
        ts: Date;
        meta: import("@prisma/client/runtime/library").JsonValue | null;
        userId: string;
        courseId: string;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import(".prisma/client").Prisma.PrismaClientOptions>;
}
export {};
