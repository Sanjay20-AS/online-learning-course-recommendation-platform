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
exports.CoursesController = exports.RatingDto = void 0;
const common_1 = require("@nestjs/common");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma.service");
const auth_1 = require("../auth/auth");
class RatingDto {
}
exports.RatingDto = RatingDto;
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(5),
    __metadata("design:type", Number)
], RatingDto.prototype, "stars", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RatingDto.prototype, "comment", void 0);
let CoursesController = class CoursesController {
    constructor(db) {
        this.db = db;
    }
    async list(q, level) {
        return this.db.course.findMany({
            where: {
                ...(level ? { level: level } : {}),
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
    myEnrollments(user) {
        return this.db.enrollment.findMany({
            where: { userId: user.sub },
            include: {
                course: { include: { lessons: true, skills: true } },
                progress: true,
            },
            orderBy: { startedAt: 'desc' },
        });
    }
    myWishlist(user) {
        return this.db.wishlist.findMany({
            where: { userId: user.sub },
            include: { course: { include: { skills: true } } },
            orderBy: { createdAt: 'desc' },
        });
    }
    allSkills() {
        return this.db.skill.findMany({ orderBy: { name: 'asc' } });
    }
    async get(id) {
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
        if (!course)
            throw new common_1.NotFoundException('Course not found');
        const sanitizedQuizzes = course.quizzes.map((q) => ({
            ...q,
            items: Array.isArray(q.items)
                ? q.items.map(({ answerIndex, ...rest }) => rest)
                : [],
        }));
        return { ...course, quizzes: sanitizedQuizzes };
    }
    async enroll(courseId, user) {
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
    async addWishlist(courseId, user) {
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
    async removeWishlist(courseId, user) {
        await this.db.wishlist.deleteMany({
            where: { userId: user.sub, courseId },
        });
        return { removed: true };
    }
    async rate(courseId, d, user) {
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
};
exports.CoursesController = CoursesController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Query)('q')),
    __param(1, (0, common_1.Query)('level')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], CoursesController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('me/enrollments'),
    (0, common_1.UseGuards)(auth_1.JwtGuard),
    __param(0, (0, auth_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CoursesController.prototype, "myEnrollments", null);
__decorate([
    (0, common_1.Get)('me/wishlist'),
    (0, common_1.UseGuards)(auth_1.JwtGuard),
    __param(0, (0, auth_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], CoursesController.prototype, "myWishlist", null);
__decorate([
    (0, common_1.Get)('skills/all'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CoursesController.prototype, "allSkills", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], CoursesController.prototype, "get", null);
__decorate([
    (0, common_1.Post)(':id/enroll'),
    (0, common_1.UseGuards)(auth_1.JwtGuard),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, auth_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], CoursesController.prototype, "enroll", null);
__decorate([
    (0, common_1.Post)(':id/wishlist'),
    (0, common_1.UseGuards)(auth_1.JwtGuard),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, auth_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], CoursesController.prototype, "addWishlist", null);
__decorate([
    (0, common_1.Delete)(':id/wishlist'),
    (0, common_1.UseGuards)(auth_1.JwtGuard),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, auth_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], CoursesController.prototype, "removeWishlist", null);
__decorate([
    (0, common_1.Post)(':id/ratings'),
    (0, common_1.UseGuards)(auth_1.JwtGuard),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, auth_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, RatingDto, Object]),
    __metadata("design:returntype", Promise)
], CoursesController.prototype, "rate", null);
exports.CoursesController = CoursesController = __decorate([
    (0, common_1.Controller)('courses'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CoursesController);
//# sourceMappingURL=courses.js.map