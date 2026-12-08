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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminController = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma.service");
const auth_1 = require("../auth/auth");
let AdminController = class AdminController {
    constructor(db) {
        this.db = db;
    }
    async analytics() {
        const [totalStudents, totalInstructors, totalCourses, totalEnrollments, completedEnrollments, ratingAgg, totalQuizAttempts, passedQuizAttempts, popularCourses,] = await Promise.all([
            this.db.user.count({ where: { role: 'STUDENT' } }),
            this.db.user.count({ where: { role: 'INSTRUCTOR' } }),
            this.db.course.count(),
            this.db.enrollment.count(),
            this.db.enrollment.count({ where: { status: 'COMPLETED' } }),
            this.db.rating.aggregate({ _avg: { stars: true } }),
            this.db.quizAttempt.count(),
            this.db.quizAttempt.count({ where: { passed: true } }),
            this.db.course.findMany({
                take: 5,
                orderBy: { enrollments: { _count: 'desc' } },
                select: {
                    id: true,
                    title: true,
                    level: true,
                    _count: { select: { enrollments: true, ratings: true } },
                },
            }),
        ]);
        const completionRate = totalEnrollments > 0
            ? Math.round((completedEnrollments / totalEnrollments) * 100)
            : 0;
        const averageRating = ratingAgg._avg.stars
            ? Number(ratingAgg._avg.stars.toFixed(2))
            : 0;
        const quizPassRate = totalQuizAttempts > 0
            ? Math.round((passedQuizAttempts / totalQuizAttempts) * 100)
            : 0;
        return {
            totalStudents,
            totalInstructors,
            totalCourses,
            totalEnrollments,
            completionRate,
            averageRating,
            quizPassRate,
            popularCourses,
        };
    }
};
exports.AdminController = AdminController;
__decorate([
    (0, common_1.Get)('analytics'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], AdminController.prototype, "analytics", null);
exports.AdminController = AdminController = __decorate([
    (0, common_1.Controller)('admin'),
    (0, common_1.UseGuards)(auth_1.JwtGuard, auth_1.RolesGuard),
    (0, auth_1.Roles)('ADMIN'),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AdminController);
//# sourceMappingURL=admin.js.map