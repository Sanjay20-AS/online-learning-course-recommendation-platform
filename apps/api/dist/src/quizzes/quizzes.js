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
exports.QuizzesController = exports.CreateQuizDto = exports.SubmitQuizDto = void 0;
const common_1 = require("@nestjs/common");
const class_validator_1 = require("class-validator");
const prisma_service_1 = require("../prisma.service");
const auth_1 = require("../auth/auth");
class SubmitQuizDto {
}
exports.SubmitQuizDto = SubmitQuizDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], SubmitQuizDto.prototype, "answers", void 0);
class CreateQuizDto {
}
exports.CreateQuizDto = CreateQuizDto;
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateQuizDto.prototype, "title", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateQuizDto.prototype, "lessonId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], CreateQuizDto.prototype, "passPct", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], CreateQuizDto.prototype, "items", void 0);
let QuizzesController = class QuizzesController {
    constructor(db) {
        this.db = db;
    }
    async submit(quizId, d, user) {
        const quiz = await this.db.quiz.findUnique({ where: { id: quizId } });
        if (!quiz)
            throw new common_1.NotFoundException('Quiz not found');
        const items = Array.isArray(quiz.items) ? quiz.items : [];
        const total = items.length;
        let correct = 0;
        for (let i = 0; i < total; i++) {
            if (d.answers[i] === items[i]?.answerIndex) {
                correct++;
            }
        }
        const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;
        const passed = scorePct >= quiz.passPct;
        const attempt = await this.db.quizAttempt.create({
            data: {
                quizId,
                userId: user.sub,
                scorePct,
                passed,
            },
        });
        return {
            scorePct,
            passed,
            correctCount: correct,
            totalQuestions: total,
            passPct: quiz.passPct,
            attempt,
        };
    }
    attempts(quizId, user) {
        return this.db.quizAttempt.findMany({
            where: { quizId, userId: user.sub },
            orderBy: { ts: 'desc' },
        });
    }
    create(courseId, d) {
        return this.db.quiz.create({
            data: {
                courseId,
                lessonId: d.lessonId,
                title: d.title,
                passPct: d.passPct ?? 70,
                items: d.items,
            },
        });
    }
};
exports.QuizzesController = QuizzesController;
__decorate([
    (0, common_1.Post)('quizzes/:id/submit'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, auth_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, SubmitQuizDto, Object]),
    __metadata("design:returntype", Promise)
], QuizzesController.prototype, "submit", null);
__decorate([
    (0, common_1.Get)('quizzes/:id/attempts'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, auth_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], QuizzesController.prototype, "attempts", null);
__decorate([
    (0, common_1.Post)('courses/:courseId/quizzes'),
    (0, common_1.UseGuards)(auth_1.RolesGuard),
    (0, auth_1.Roles)('INSTRUCTOR', 'ADMIN'),
    __param(0, (0, common_1.Param)('courseId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, CreateQuizDto]),
    __metadata("design:returntype", void 0)
], QuizzesController.prototype, "create", null);
exports.QuizzesController = QuizzesController = __decorate([
    (0, common_1.Controller)(),
    (0, common_1.UseGuards)(auth_1.JwtGuard),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], QuizzesController);
//# sourceMappingURL=quizzes.js.map