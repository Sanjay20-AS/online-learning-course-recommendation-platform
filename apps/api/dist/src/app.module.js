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
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const prisma_service_1 = require("./prisma.service");
const auth_1 = require("./auth/auth");
const courses_1 = require("./courses/courses");
const enrollments_1 = require("./enrollments/enrollments");
const interactions_1 = require("./interactions/interactions");
const recommendations_1 = require("./recommendations/recommendations");
const quizzes_1 = require("./quizzes/quizzes");
const admin_1 = require("./admin/admin");
let HealthController = class HealthController {
    health() {
        return { status: 'ok' };
    }
};
__decorate([
    (0, common_1.Get)('health'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], HealthController.prototype, "health", null);
HealthController = __decorate([
    (0, common_1.Controller)()
], HealthController);
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            jwt_1.JwtModule.register({
                secret: process.env.JWT_SECRET || 'dev-only-change-me',
                signOptions: { expiresIn: '7d' },
            }),
        ],
        controllers: [
            HealthController,
            auth_1.AuthController,
            courses_1.CoursesController,
            enrollments_1.ProgressController,
            interactions_1.InteractionsController,
            recommendations_1.RecommendationsController,
            quizzes_1.QuizzesController,
            admin_1.AdminController,
        ],
        providers: [prisma_service_1.PrismaService, auth_1.AuthService, auth_1.JwtGuard, auth_1.RolesGuard],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map