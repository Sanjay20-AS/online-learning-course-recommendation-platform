"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecommendationsController = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma.service");
let RecommendationsController = class RecommendationsController {
    constructor(db) {
        this.db = db;
    }
    recoUrl() {
        return process.env.RECO_URL || 'http://localhost:8000';
    }
    async sync() {
        const [courses, events] = await Promise.all([
            this.db.course.findMany({ include: { skills: true } }),
            this.db.interaction.findMany(),
        ]);
        const payload = {
            courses: courses.map((c) => ({
                id: c.id,
                title: c.title,
                description: c.description,
                tags: c.tags,
                skills: c.skills.map((s) => s.name),
            })),
            events: events.map((e) => ({
                user_id: e.userId,
                course_id: e.courseId,
                event: e.event,
                ts: e.ts.toISOString(),
            })),
        };
        try {
            const r = await fetch(`${this.recoUrl()}/_load`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (r.ok)
                return r.json();
        }
        catch {
        }
        return { ok: false, fallback: true, courses: courses.length, events: events.length };
    }
    async user(userId = 'guest', k = '8') {
        const limit = Math.max(1, Math.min(Number(k) || 8, 50));
        const events = userId && userId !== 'guest'
            ? await this.db.interaction.findMany({
                where: { userId },
                select: { courseId: true },
            })
            : [];
        const ids = [...new Set(events.map((e) => e.courseId))];
        try {
            const r = await fetch(`${this.recoUrl()}/recommend/user?user_id=${encodeURIComponent(userId)}&k=${limit}`, { method: 'GET' });
            if (r.ok) {
                const data = await r.json();
                if (Array.isArray(data.items) && data.items.length > 0) {
                    return this.db.course.findMany({
                        where: { id: { in: data.items } },
                        include: { skills: true },
                    });
                }
            }
        }
        catch {
        }
        return this.db.course.findMany({
            where: ids.length ? { id: { notIn: ids } } : undefined,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: { skills: true },
        });
    }
    async similar(id, k = '6') {
        const limit = Math.max(1, Math.min(Number(k) || 6, 50));
        try {
            const r = await fetch(`${this.recoUrl()}/recommend/similar?course_id=${encodeURIComponent(id)}&k=${limit}`);
            if (r.ok) {
                const data = await r.json();
                if (Array.isArray(data.items) && data.items.length > 0) {
                    return this.db.course.findMany({
                        where: { id: { in: data.items, not: id } },
                        include: { skills: true },
                    });
                }
            }
        }
        catch {
        }
        return this.db.course.findMany({
            where: { id: { not: id } },
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: { skills: true },
        });
    }
    async skillgap(userSkills = '', targetSkills = '') {
        const owned = userSkills.split(',').map((s) => s.trim()).filter(Boolean);
        const target = targetSkills.split(',').map((s) => s.trim()).filter(Boolean);
        try {
            const r = await fetch(`${this.recoUrl()}/recommend/skillgap`, {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ user_skills: owned, target_skills: target }),
            });
            if (r.ok) {
                const data = await r.json();
                return {
                    ...data,
                    courses: await this.db.course.findMany({
                        where: { id: { in: data.items || [] } },
                        include: { skills: true },
                    }),
                };
            }
        }
        catch {
        }
        const ownedSet = new Set(owned);
        const missing = target.filter((s) => !ownedSet.has(s));
        const courses = missing.length
            ? await this.db.course.findMany({
                where: { skills: { some: { name: { in: missing } } } },
                take: 10,
                include: { skills: true },
            })
            : [];
        return { missing_skills: missing, items: courses.map((c) => c.id), courses };
    }
};
exports.RecommendationsController = RecommendationsController;
__decorate([
    (0, common_1.Get)('sync'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], RecommendationsController.prototype, "sync", null);
__decorate([
    (0, common_1.Get)('user'),
    __param(0, (0, common_1.Query)('user_id')),
    __param(1, (0, common_1.Query)('k')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], RecommendationsController.prototype, "user", null);
__decorate([
    (0, common_1.Get)('similar'),
    __param(0, (0, common_1.Query)('course_id')),
    __param(1, (0, common_1.Query)('k')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], RecommendationsController.prototype, "similar", null);
__decorate([
    (0, common_1.Get)('skillgap'),
    __param(0, (0, common_1.Query)('user_skills')),
    __param(1, (0, common_1.Query)('target_skills')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], RecommendationsController.prototype, "skillgap", null);
exports.RecommendationsController = RecommendationsController = __decorate([
    (0, common_1.Controller)('recommendations'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RecommendationsController);
//# sourceMappingURL=recommendations.js.map