import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../identity/decorators/current-user.decorator';
import { Permissions } from '../identity/decorators/permissions.decorator';
import { Public } from '../identity/decorators/public.decorator';
import { Roles } from '../identity/decorators/roles.decorator';
import { RoleName } from '../../common/constants/roles';
import { AuthenticatedUser } from '../identity/interfaces/authenticated-user.interface';
import { LessonVideoUploadDto } from '../media/dto';
import {
  CreateAssignmentDto,
  CreateCourseDto,
  CreateLessonDto,
  CreateManagedCourseDto,
  CreateModuleDto,
  CreateQuizDto,
  GradeSubmissionDto,
  SubmitAssignmentDto,
  SubmitQuizAttemptDto,
  UpdateInstructorCourseDto,
  UpdateLessonDto,
  UpdateManagedCourseDto,
  UpdateModuleDto,
} from './dto/learning.dto';
import { LearningService } from './learning.service';

@ApiTags('Future Tech Academy (LMS)')
@Controller('learning')
export class LearningController {
  constructor(private readonly learningService: LearningService) {}

  @Public()
  @Get('courses')
  @ApiOperation({ summary: 'List published Future Tech Academy courses' })
  @ApiQuery({ name: 'track', required: false })
  listCourses(@Query('track') track?: string) {
    return this.learningService.listCourses(track);
  }

  @Public()
  @Get('courses/:slug')
  @ApiOperation({ summary: 'Get course syllabus, modules & quizzes by slug' })
  getCourse(@Param('slug') slug: string) {
    return this.learningService.getCourseBySlug(slug);
  }

  @ApiBearerAuth()
  @Permissions('learning.courses.read')
  @Roles(RoleName.ADMIN, RoleName.MANAGER)
  @Get('management/courses')
  @ApiOperation({ summary: 'List courses and instructors for catalog managers' })
  listManagedCourses() {
    return this.learningService.listManagedCourses();
  }

  @ApiBearerAuth()
  @Permissions('learning.courses.create')
  @Roles(RoleName.ADMIN, RoleName.MANAGER)
  @Post('management/courses')
  @ApiOperation({ summary: 'Create a course' })
  createManagedCourse(
    @CurrentUser('id') actorId: string,
    @Body() dto: CreateManagedCourseDto,
  ) {
    return this.learningService.createManagedCourse(actorId, dto);
  }

  @ApiBearerAuth()
  @Permissions('learning.courses.update')
  @Roles(RoleName.ADMIN, RoleName.MANAGER)
  @Patch('management/courses/:id')
  @ApiOperation({ summary: 'Update a course' })
  updateManagedCourse(
    @Param('id') id: string,
    @Body() dto: UpdateManagedCourseDto,
  ) {
    return this.learningService.updateManagedCourse(id, dto);
  }

  @ApiBearerAuth()
  @Permissions('learning.courses.delete')
  @Roles(RoleName.ADMIN, RoleName.MANAGER)
  @Delete('management/courses/:id')
  @ApiOperation({ summary: 'Archive a course' })
  deleteManagedCourse(@Param('id') id: string) {
    return this.learningService.deleteManagedCourse(id);
  }

  @ApiBearerAuth()
  @Permissions('learning.courses.read')
  @Roles(RoleName.INSTRUCTOR, RoleName.ADMIN)
  @Get('instructor/courses')
  @ApiOperation({ summary: 'List courses owned by the current instructor' })
  listInstructorCourses(@CurrentUser('id') instructorId: string) {
    return this.learningService.listInstructorCourses(instructorId);
  }

  @ApiBearerAuth()
  @Permissions('learning.courses.update')
  @Roles(RoleName.INSTRUCTOR, RoleName.ADMIN)
  @Patch('instructor/courses/:id')
  @ApiOperation({ summary: 'Update a course owned by the current instructor' })
  updateInstructorCourse(
    @Param('id') id: string,
    @CurrentUser() instructor: AuthenticatedUser,
    @Body() dto: UpdateInstructorCourseDto,
  ) {
    return this.learningService.updateInstructorCourse(id, instructor, dto);
  }

  @ApiBearerAuth()
  @Permissions('learning.assignments.grade')
  @Roles(RoleName.INSTRUCTOR, RoleName.ADMIN)
  @Get('instructor/submissions')
  @ApiOperation({ summary: 'List assignment submissions for instructor courses' })
  listInstructorSubmissions(@CurrentUser('id') instructorId: string) {
    return this.learningService.listInstructorSubmissions(instructorId);
  }

  @ApiBearerAuth()
  @Permissions('learning.courses.create')
  @Post('courses')
  @ApiOperation({ summary: 'Create a course (Instructor/Admin)' })
  createCourse(
    @CurrentUser('id') instructorId: string,
    @Body() dto: CreateCourseDto,
  ) {
    return this.learningService.createCourse(instructorId, dto);
  }

  @ApiBearerAuth()
  @Permissions('learning.courses.update')
  @Post('courses/:courseId/modules')
  @ApiOperation({ summary: 'Add a module to a course' })
  addModule(
    @Param('courseId') courseId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateModuleDto,
  ) {
    return this.learningService.addModule(courseId, actor, dto);
  }

  @ApiBearerAuth()
  @Permissions('learning.lessons.create')
  @Post('modules/:moduleId/lessons')
  @ApiOperation({ summary: 'Add a lesson to a course module' })
  addLesson(
    @Param('moduleId') moduleId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateLessonDto,
  ) {
    return this.learningService.addLesson(moduleId, actor, dto);
  }

  @ApiBearerAuth()
  @Permissions('learning.courses.update')
  @Patch('modules/:moduleId')
  @ApiOperation({ summary: 'Update a course module' })
  updateModule(
    @Param('moduleId') moduleId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: UpdateModuleDto,
  ) {
    return this.learningService.updateModule(moduleId, actor, dto);
  }

  @ApiBearerAuth()
  @Permissions('learning.courses.update')
  @Delete('modules/:moduleId')
  @ApiOperation({ summary: 'Delete a course module' })
  deleteModule(
    @Param('moduleId') moduleId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.learningService.deleteModule(moduleId, actor);
  }

  @ApiBearerAuth()
  @Permissions('learning.lessons.update')
  @Patch('lessons/:lessonId')
  @ApiOperation({ summary: 'Update a lesson' })
  updateLesson(
    @Param('lessonId') lessonId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: UpdateLessonDto,
  ) {
    return this.learningService.updateLesson(lessonId, actor, dto);
  }

  @ApiBearerAuth()
  @Permissions('learning.lessons.delete')
  @Delete('lessons/:lessonId')
  @ApiOperation({ summary: 'Delete a lesson' })
  deleteLesson(
    @Param('lessonId') lessonId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.learningService.deleteLesson(lessonId, actor);
  }

  @ApiBearerAuth()
  @Permissions('learning.quizzes.create')
  @Post('courses/:courseId/quizzes')
  @ApiOperation({ summary: 'Create a quiz with questions for a course' })
  createQuiz(
    @Param('courseId') courseId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateQuizDto,
  ) {
    return this.learningService.createQuiz(courseId, actor, dto);
  }

  @ApiBearerAuth()
  @Permissions('learning.assignments.create')
  @Post('courses/:courseId/assignments')
  @ApiOperation({ summary: 'Create an assignment for a course' })
  createAssignment(
    @Param('courseId') courseId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateAssignmentDto,
  ) {
    return this.learningService.createAssignment(courseId, actor, dto);
  }

  @ApiBearerAuth()
  @Post('courses/:courseId/enroll')
  @ApiOperation({ summary: 'Enroll in a free Future Tech Academy course' })
  enroll(
    @CurrentUser('id') userId: string,
    @Param('courseId') courseId: string,
  ) {
    return this.learningService.enrollInFreeCourse(userId, courseId);
  }

  @ApiBearerAuth()
  @Get('enrollments/mine')
  @ApiOperation({ summary: 'List current user course enrollments & certificates' })
  myEnrollments(@CurrentUser('id') userId: string) {
    return this.learningService.myEnrollments(userId);
  }

  @ApiBearerAuth()
  @Get('enrollments/:slug')
  @ApiOperation({ summary: 'Get course learning content for an enrolled student' })
  getEnrolledCourse(
    @CurrentUser('id') userId: string,
    @Param('slug') slug: string,
  ) {
    return this.learningService.getEnrolledCourse(userId, slug);
  }

  @ApiBearerAuth()
  @Permissions('learning.lessons.create')
  @Post('lessons/:lessonId/video/upload-url')
  @ApiOperation({ summary: 'Create a private Cloudflare Stream upload for a lesson' })
  createLessonVideoUpload(
    @Param('lessonId') lessonId: string,
    @CurrentUser() user: import('../identity/interfaces/authenticated-user.interface').AuthenticatedUser,
    @Body() dto: LessonVideoUploadDto,
  ) {
    return this.learningService.createLessonVideoUpload(
      lessonId,
      user,
      dto.filename,
    );
  }

  @ApiBearerAuth()
  @Get('lessons/:lessonId/video-token')
  @ApiOperation({ summary: 'Create a short-lived enrolled-student video playback URL' })
  getLessonVideoToken(
    @Param('lessonId') lessonId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.learningService.getLessonVideoToken(userId, lessonId);
  }

  @ApiBearerAuth()
  @Post('lessons/:lessonId/complete')
  @ApiOperation({ summary: 'Mark a lesson completed and auto-issue certificate at 100%' })
  completeLesson(
    @CurrentUser('id') userId: string,
    @Param('lessonId') lessonId: string,
  ) {
    return this.learningService.completeLesson(userId, lessonId);
  }

  @ApiBearerAuth()
  @Post('quizzes/:quizId/attempt')
  @ApiOperation({ summary: 'Submit quiz answers and receive instant score' })
  attemptQuiz(
    @CurrentUser('id') userId: string,
    @Param('quizId') quizId: string,
    @Body() dto: SubmitQuizAttemptDto,
  ) {
    return this.learningService.attemptQuiz(userId, quizId, dto);
  }

  @ApiBearerAuth()
  @Post('assignments/:assignmentId/submit')
  @ApiOperation({ summary: 'Submit an assignment solution' })
  submitAssignment(
    @CurrentUser('id') userId: string,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: SubmitAssignmentDto,
  ) {
    return this.learningService.submitAssignment(userId, assignmentId, dto);
  }

  @ApiBearerAuth()
  @Permissions('learning.assignments.grade')
  @Patch('submissions/:submissionId/grade')
  @ApiOperation({ summary: 'Grade a student assignment submission (Instructor/Admin)' })
  gradeSubmission(
    @Param('submissionId') submissionId: string,
    @CurrentUser() grader: AuthenticatedUser,
    @Body() dto: GradeSubmissionDto,
  ) {
    return this.learningService.gradeSubmission(submissionId, grader, dto);
  }

  @Public()
  @Get('certificates/verify/:code')
  @ApiOperation({ summary: 'Verify an issued Future Tech Academy certificate by code' })
  verifyCertificate(@Param('code') code: string) {
    return this.learningService.verifyCertificate(code);
  }
}
