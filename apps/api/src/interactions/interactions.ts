import { Body, Controller, Post, UseGuards } from '@nestjs/common'; import { IsString, IsOptional } from 'class-validator'; import { PrismaService } from '../prisma.service'; import { JwtGuard, CurrentUser } from '../auth/auth';
class EventDto {@IsString() courseId!:string; @IsString() event!:string; @IsOptional() meta?:any;}
@Controller('interactions') @UseGuards(JwtGuard) export class InteractionsController {constructor(private db:PrismaService){} @Post() create(@Body() d:EventDto,@CurrentUser() user:any){return this.db.interaction.create({data:{...d,userId:user.sub}})}}
