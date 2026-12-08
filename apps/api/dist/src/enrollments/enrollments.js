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
exports.ProgressController = void 0;
const common_1 = require("@nestjs/common");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma.service");
const auth_1 = require("../auth/auth");
class ProgressDto {
}
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ProgressDto.prototype, "enrollmentId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ProgressDto.prototype, "lessonId", void 0);
__decorate([
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ProgressDto.prototype, "completed", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], ProgressDto.prototype, "secondsWatched", void 0);
let ProgressController = class ProgressController {
    constructor(db) {
        this.db = db;
    }
    async update(d, user) { const e = await this.db.enrollment.findFirst({ where: { id: d.enrollmentId, userId: user.sub }, include: { course: { include: { lessons: true } } } }); if (!e)
        throw new Error('Enrollment not found'); const p = await this.db.progress.upsert({ where: { enrollmentId_lessonId: { enrollmentId: d.enrollmentId, lessonId: d.lessonId } }, create: d, update: { completed: d.completed, secondsWatched: d.secondsWatched } }); const done = await this.db.progress.count({ where: { enrollmentId: e.id, completed: true } }); if (done >= e.course.lessons.length && e.course.lessons.length > 0)
        await this.db.enrollment.update({ where: { id: e.id }, data: { status: 'COMPLETED', completedAt: new Date() } }); return p; }
};
exports.ProgressController = ProgressController;
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, auth_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ProgressDto, Object]),
    __metadata("design:returntype", Promise)
], ProgressController.prototype, "update", null);
exports.ProgressController = ProgressController = __decorate([
    (0, common_1.Controller)('progress'),
    (0, common_1.UseGuards)(auth_1.JwtGuard),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ProgressController);
//# sourceMappingURL=enrollments.js.map