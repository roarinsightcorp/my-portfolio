import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import {
  EnrollmentStatus,
  PublishStatus,
  SubmissionStatus,
} from '../../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';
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
import { CloudflareStreamService } from '../media/cloudflare-stream.service';
import { NotificationsService } from '../operations/notifications.service';
import { AuthenticatedUser } from '../identity/interfaces/authenticated-user.interface';
import { RoleName } from '../../common/constants/roles';

@Injectable()
export class LearningService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stream: CloudflareStreamService,
    @Optional() private readonly notifications?: NotificationsService,
  ) {}

  async listCourses(track?: string) {
    return this.prisma.course.findMany({
      where: {
        status: PublishStatus.PUBLISHED,
        deletedAt: null,
        ...(track ? { track } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        instructor: { select: { id: true, username: true } },
        _count: { select: { modules: true, enrollments: true } },
      },
    });
  }

  async getCourseBySlug(slug: string) {
    const course = await this.prisma.course.findUnique({
      where: { slug },
      include: {
        instructor: { select: { id: true, username: true } },
        modules: {
          orderBy: { sortOrder: 'asc' },
          include: {
            lessons: {
              orderBy: { sortOrder: 'asc' },
              select: {
                id: true,
                slug: true,
                title: true,
                contentType: true,
                durationMinutes: true,
                isFreePreview: true,
                sortOrder: true,
              },
            },
          },
        },
        quizzes: { select: { id: true, title: true, passingScore: true } },
        assignments: { select: { id: true, title: true, maxScore: true, dueDate: true } },
      },
    });

    if (!course || course.deletedAt || course.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException('Course not found.');
    }
    return course;
  }

  async listManagedCourses() {
    const [courses, instructors] = await Promise.all([
      this.prisma.course.findMany({
        orderBy: { updatedAt: 'desc' },
        include: {
          instructor: { select: { id: true, username: true, email: true } },
          modules: {
            orderBy: { sortOrder: 'asc' },
            include: {
              lessons: {
                orderBy: { sortOrder: 'asc' },
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  contentType: true,
                  durationMinutes: true,
                  isFreePreview: true,
                  sortOrder: true,
                },
              },
            },
          },
          _count: {
            select: { modules: true, enrollments: true, quizzes: true, assignments: true },
          },
        },
      }),
      this.prisma.user.findMany({
        where: {
          status: 'ACTIVE',
          deletedAt: null,
          roles: {
            some: {
              deletedAt: null,
              role: { name: 'INSTRUCTOR', deletedAt: null },
            },
          },
        },
        orderBy: { username: 'asc' },
        select: { id: true, username: true, email: true },
      }),
    ]);
    return { courses, instructors };
  }

  async listInstructorCourses(instructorId: string) {
    const courses = await this.prisma.course.findMany({
      where: { instructorId, deletedAt: null },
      orderBy: { updatedAt: 'desc' },
      include: {
        modules: {
          orderBy: { sortOrder: 'asc' },
          include: {
            lessons: {
              orderBy: { sortOrder: 'asc' },
              select: {
                id: true,
                title: true,
                slug: true,
                contentType: true,
                content: true,
                streamVideoUid: true,
                durationMinutes: true,
                isFreePreview: true,
                sortOrder: true,
              },
            },
          },
        },
        quizzes: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            title: true,
            passingScore: true,
            _count: { select: { questions: true } },
          },
        },
        assignments: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            title: true,
            maxScore: true,
            dueDate: true,
          },
        },
        _count: {
          select: { modules: true, enrollments: true, quizzes: true, assignments: true },
        },
      },
    });
    return courses.map((course) => ({
      ...course,
      modules: course.modules.map((mod) => ({
        ...mod,
        lessons: mod.lessons.map(({ streamVideoUid, ...lesson }) => ({
          ...lesson,
          hasVideo: Boolean(streamVideoUid),
        })),
      })),
    }));
  }

  async listInstructorSubmissions(instructorId: string) {
    return this.prisma.assignmentSubmission.findMany({
      where: { assignment: { course: { instructorId, deletedAt: null } } },
      orderBy: { submittedAt: 'desc' },
      include: {
        assignment: {
          include: {
            course: { select: { id: true, title: true } },
          },
        },
        student: {
          select: {
            id: true,
            username: true,
            profile: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });
  }

  async createManagedCourse(
    actorId: string,
    dto: CreateManagedCourseDto,
  ) {
    const instructorId = dto.instructorId ?? actorId;
    const instructor = await this.prisma.user.findUnique({
      where: { id: instructorId },
      select: { id: true },
    });
    if (!instructor) {
      throw new NotFoundException('Course instructor not found.');
    }

    return this.prisma.course.create({
      data: {
        slug: dto.slug,
        title: dto.title,
        shortSummary: dto.shortSummary,
        description: dto.description,
        track: dto.track,
        level: dto.level,
        ageGroup: dto.ageGroup,
        thumbnail: dto.thumbnail,
        priceNgn: dto.priceNgn ?? 0,
        priceUsd: dto.priceUsd ?? 0,
        isFree: dto.isFree ?? false,
        status: dto.status ?? PublishStatus.DRAFT,
        instructorId,
      },
    });
  }

  async updateManagedCourse(id: string, dto: UpdateManagedCourseDto) {
    const existing = await this.prisma.course.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Course not found.');
    }

    const { instructorId, ...courseData } = dto;
    if (instructorId) {
      const instructor = await this.prisma.user.findUnique({
        where: { id: instructorId },
        select: { id: true },
      });
      if (!instructor) {
        throw new NotFoundException('Course instructor not found.');
      }
    }

    return this.prisma.course.update({
      where: { id },
      data: {
        ...courseData,
        ...(instructorId ? { instructorId } : {}),
        ...(courseData.status && courseData.status !== PublishStatus.ARCHIVED
          ? { deletedAt: null }
          : {}),
      },
    });
  }

  async deleteManagedCourse(id: string) {
    const existing = await this.prisma.course.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Course not found.');
    }
    return this.prisma.course.update({
      where: { id },
      data: { status: PublishStatus.ARCHIVED, deletedAt: new Date() },
    });
  }

  async createCourse(instructorId: string, dto: CreateCourseDto) {
    return this.prisma.course.create({
      data: {
        slug: dto.slug,
        title: dto.title,
        shortSummary: dto.shortSummary,
        description: dto.description,
        track: dto.track,
        level: dto.level,
        ageGroup: dto.ageGroup,
        thumbnail: dto.thumbnail,
        priceNgn: dto.priceNgn ?? 0,
        priceUsd: dto.priceUsd ?? 0,
        isFree: dto.isFree ?? false,
        status: dto.status ?? PublishStatus.DRAFT,
        instructorId,
      },
    });
  }

  async updateInstructorCourse(
    id: string,
    actor: AuthenticatedUser,
    dto: UpdateInstructorCourseDto,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      select: { id: true, instructorId: true },
    });
    if (!course || course.instructorId !== actor.id) {
      throw new NotFoundException('Course not found.');
    }

    return this.prisma.course.update({
      where: { id },
      data: {
        ...dto,
        ...(dto.status && dto.status !== PublishStatus.ARCHIVED
          ? { deletedAt: null }
          : {}),
      },
    });
  }

  async addModule(
    courseId: string,
    actor: AuthenticatedUser,
    dto: CreateModuleDto,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { instructorId: true },
    });
    if (!course) {
      throw new NotFoundException('Course not found.');
    }
    this.assertCanManageCourse(actor, course.instructorId);

    return this.prisma.courseModule.create({
      data: {
        courseId,
        title: dto.title,
        description: dto.description,
        sortOrder: dto.sortOrder ?? 1,
      },
    });
  }

  async addLesson(
    moduleId: string,
    actor: AuthenticatedUser,
    dto: CreateLessonDto,
  ) {
    const module = await this.prisma.courseModule.findUnique({
      where: { id: moduleId },
      select: { course: { select: { instructorId: true } } },
    });
    if (!module) {
      throw new NotFoundException('Course module not found.');
    }
    this.assertCanManageCourse(actor, module.course.instructorId);

    return this.prisma.lesson.create({
      data: {
        moduleId,
        slug: dto.slug,
        title: dto.title,
        contentType: dto.contentType,
        content: dto.content,
        videoUrl: dto.videoUrl,
        durationMinutes: dto.durationMinutes ?? 15,
        isFreePreview: dto.isFreePreview ?? false,
        sortOrder: dto.sortOrder ?? 1,
      },
    });
  }

  async updateModule(
    moduleId: string,
    actor: AuthenticatedUser,
    dto: UpdateModuleDto,
  ) {
    const module = await this.prisma.courseModule.findUnique({
      where: { id: moduleId },
      select: { course: { select: { instructorId: true } } },
    });
    if (!module) {
      throw new NotFoundException('Course module not found.');
    }
    this.assertCanManageCourse(actor, module.course.instructorId);
    return this.prisma.courseModule.update({
      where: { id: moduleId },
      data: dto,
    });
  }

  async deleteModule(moduleId: string, actor: AuthenticatedUser) {
    const module = await this.prisma.courseModule.findUnique({
      where: { id: moduleId },
      select: { course: { select: { instructorId: true } } },
    });
    if (!module) {
      throw new NotFoundException('Course module not found.');
    }
    this.assertCanManageCourse(actor, module.course.instructorId);
    return this.prisma.courseModule.delete({ where: { id: moduleId } });
  }

  async updateLesson(
    lessonId: string,
    actor: AuthenticatedUser,
    dto: UpdateLessonDto,
  ) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { module: { select: { course: { select: { instructorId: true } } } } },
    });
    if (!lesson) {
      throw new NotFoundException('Lesson not found.');
    }
    this.assertCanManageCourse(actor, lesson.module.course.instructorId);
    return this.prisma.lesson.update({
      where: { id: lessonId },
      data: dto,
    });
  }

  async deleteLesson(lessonId: string, actor: AuthenticatedUser) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { module: { select: { course: { select: { instructorId: true } } } } },
    });
    if (!lesson) {
      throw new NotFoundException('Lesson not found.');
    }
    this.assertCanManageCourse(actor, lesson.module.course.instructorId);
    return this.prisma.lesson.delete({ where: { id: lessonId } });
  }

  async createQuiz(
    courseId: string,
    actor: AuthenticatedUser,
    dto: CreateQuizDto,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { instructorId: true },
    });
    if (!course) {
      throw new NotFoundException('Course not found.');
    }
    this.assertCanManageCourse(actor, course.instructorId);
    if (!dto.questions.length) {
      throw new BadRequestException('A quiz must include at least one question.');
    }

    return this.prisma.quiz.create({
      data: {
        courseId,
        title: dto.title,
        description: dto.description,
        passingScore: dto.passingScore ?? 70,
        questions: {
          create: dto.questions.map((question, index) => ({
            prompt: question.prompt,
            options: question.options,
            correctAnswer: question.correctAnswer,
            explanation: question.explanation,
            sortOrder: index + 1,
          })),
        },
      },
      include: { questions: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  async createAssignment(
    courseId: string,
    actor: AuthenticatedUser,
    dto: CreateAssignmentDto,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { instructorId: true },
    });
    if (!course) {
      throw new NotFoundException('Course not found.');
    }
    this.assertCanManageCourse(actor, course.instructorId);

    return this.prisma.assignment.create({
      data: {
        courseId,
        title: dto.title,
        instructions: dto.instructions,
        maxScore: dto.maxScore ?? 100,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      },
    });
  }

  async enrollInFreeCourse(userId: string, courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });
    if (!course || course.deletedAt || course.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException('Course not found.');
    }
    if (!course.isFree && course.priceNgn > 0) {
      throw new BadRequestException(
        'This course requires payment. Create a course order via /commerce/courses/:courseId/order.',
      );
    }

    return this.prisma.enrollment.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: {},
      create: { userId, courseId },
    });
  }

  async myEnrollments(userId: string) {
    return this.prisma.enrollment.findMany({
      where: { userId },
      orderBy: { enrolledAt: 'desc' },
      include: {
        course: { select: { id: true, slug: true, title: true, track: true, level: true } },
        certificate: true,
      },
    });
  }

  async getEnrolledCourse(userId: string, slug: string) {
    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        status: { not: EnrollmentStatus.SUSPENDED },
        course: {
          slug,
          status: PublishStatus.PUBLISHED,
          deletedAt: null,
        },
      },
      include: {
        course: {
          include: {
            instructor: { select: { username: true } },
            modules: {
              orderBy: { sortOrder: 'asc' },
              include: {
                lessons: {
                  orderBy: { sortOrder: 'asc' },
                  select: {
                    id: true,
                    title: true,
                    contentType: true,
                    content: true,
                    streamVideoUid: true,
                    durationMinutes: true,
                    sortOrder: true,
                  },
                },
              },
            },
            quizzes: {
              orderBy: { createdAt: 'asc' },
              include: {
                questions: {
                  orderBy: { sortOrder: 'asc' },
                  select: {
                    id: true,
                    prompt: true,
                    options: true,
                    sortOrder: true,
                  },
                },
                attempts: {
                  where: { userId },
                  orderBy: { submittedAt: 'desc' },
                  take: 5,
                },
              },
            },
            assignments: {
              orderBy: { createdAt: 'asc' },
              include: {
                submissions: {
                  where: { studentId: userId },
                  take: 1,
                },
              },
            },
          },
        },
        lessonProgress: {
          where: { completed: true },
          select: { lessonId: true, completedAt: true },
        },
        certificate: true,
      },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrolled course not found.');
    }

    return {
      ...enrollment,
      course: {
        ...enrollment.course,
        modules: enrollment.course.modules.map((module) => ({
          ...module,
          lessons: module.lessons.map(({ streamVideoUid, ...lesson }) => ({
            ...lesson,
            hasVideo: Boolean(streamVideoUid),
          })),
        })),
      },
    };
  }

  async createLessonVideoUpload(
    lessonId: string,
    actor: AuthenticatedUser,
    filename: string,
  ) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: { include: { course: { select: { instructorId: true } } } } },
    });
    if (!lesson) {
      throw new NotFoundException('Lesson not found.');
    }
    const canManageAnyCourse = actor.roles.some((role) =>
      [RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.MANAGER].includes(
        role as RoleName,
      ),
    );
    if (!canManageAnyCourse && lesson.module.course.instructorId !== actor.id) {
      throw new ForbiddenException('Only the course instructor can upload this video.');
    }

    const upload = await this.stream.createPrivateUpload(filename);
    await this.prisma.lesson.update({
      where: { id: lessonId },
      data: { streamVideoUid: upload.uid },
    });
    return { uploadUrl: upload.uploadUrl, expiresIn: 3600 };
  }

  async getLessonVideoToken(userId: string, lessonId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: {
        streamVideoUid: true,
        module: {
          select: {
            courseId: true,
            course: {
              select: {
                status: true,
                deletedAt: true,
              },
            },
          },
        },
      },
    });
    if (
      !lesson ||
      !lesson.streamVideoUid ||
      lesson.module.course.deletedAt ||
      lesson.module.course.status !== PublishStatus.PUBLISHED
    ) {
      throw new NotFoundException('Lesson video not found.');
    }
    const enrollment = await this.prisma.enrollment.findUnique({
      where: {
        userId_courseId: { userId, courseId: lesson.module.courseId },
      },
      select: { status: true },
    });
    if (!enrollment || enrollment.status === EnrollmentStatus.SUSPENDED) {
      throw new ForbiddenException('You are not enrolled in this course.');
    }
    return this.stream.createPlaybackToken(lesson.streamVideoUid);
  }

  async completeLesson(userId: string, lessonId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: { select: { courseId: true } } },
    });
    if (!lesson) {
      throw new NotFoundException('Lesson not found.');
    }

    const courseId = lesson.module.courseId;
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment || enrollment.status === EnrollmentStatus.SUSPENDED) {
      throw new ForbiddenException('You are not enrolled in this course.');
    }

    await this.prisma.lessonProgress.upsert({
      where: {
        enrollmentId_lessonId: { enrollmentId: enrollment.id, lessonId },
      },
      update: { completed: true, completedAt: new Date() },
      create: { enrollmentId: enrollment.id, lessonId, completed: true },
    });

    const [totalLessons, completedLessons] = await Promise.all([
      this.prisma.lesson.count({ where: { module: { courseId } } }),
      this.prisma.lessonProgress.count({
        where: { enrollmentId: enrollment.id, completed: true },
      }),
    ]);

    const progressPercent =
      totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 100;
    const completed = progressPercent >= 100;

    const updated = await this.prisma.enrollment.update({
      where: { id: enrollment.id },
      data: {
        progressPercent,
        status: completed ? EnrollmentStatus.COMPLETED : EnrollmentStatus.ACTIVE,
        completedAt: completed ? new Date() : null,
      },
    });

    let certificate: unknown = null;
    if (completed) {
      certificate = await this.prisma.certificate.upsert({
        where: { enrollmentId: enrollment.id },
        update: {},
        create: {
          certificateCode: `RIC-CERT-${randomBytes(4).toString('hex').toUpperCase()}`,
          userId,
          courseId,
          enrollmentId: enrollment.id,
        },
      });
      await this.notifications
        ?.send({
          userId,
          type: 'CERTIFICATE_ISSUED',
          title: 'Course certificate issued',
          body: 'You completed 100% of your course. Your certificate is ready to view and verify.',
        })
        .catch(() => undefined);
    }

    return { enrollment: updated, certificate };
  }

  async attemptQuiz(userId: string, quizId: string, dto: SubmitQuizAttemptDto) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: { questions: true },
    });
    if (!quiz) {
      throw new NotFoundException('Quiz not found.');
    }

    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: quiz.courseId } },
    });
    if (!enrollment) {
      throw new ForbiddenException('You must be enrolled to attempt this quiz.');
    }

    const totalQuestions = quiz.questions.length;
    const correctCount = quiz.questions.filter(
      (q) => dto.answers[q.id] === q.correctAnswer,
    ).length;
    const score =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 100;
    const passed = score >= quiz.passingScore;

    const attempt = await this.prisma.quizAttempt.create({
      data: {
        quizId,
        userId,
        answers: dto.answers,
        score,
        passed,
      },
    });
    return {
      ...attempt,
      breakdown: quiz.questions.map((q) => ({
        questionId: q.id,
        isCorrect: dto.answers[q.id] === q.correctAnswer,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation ?? null,
      })),
    };
  }

  async submitAssignment(
    userId: string,
    assignmentId: string,
    dto: SubmitAssignmentDto,
  ) {
    const assignment = await this.prisma.assignment.findUnique({
      where: { id: assignmentId },
    });
    if (!assignment) {
      throw new NotFoundException('Assignment not found.');
    }

    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: assignment.courseId } },
    });
    if (!enrollment) {
      throw new ForbiddenException('You must be enrolled to submit this assignment.');
    }

    return this.prisma.assignmentSubmission.upsert({
      where: {
        assignmentId_studentId: { assignmentId, studentId: userId },
      },
      update: {
        submissionUrl: dto.submissionUrl,
        content: dto.content,
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
      },
      create: {
        assignmentId,
        studentId: userId,
        submissionUrl: dto.submissionUrl,
        content: dto.content,
      },
    });
  }

  async gradeSubmission(
    submissionId: string,
    grader: AuthenticatedUser,
    dto: GradeSubmissionDto,
  ) {
    const submission = await this.prisma.assignmentSubmission.findUnique({
      where: { id: submissionId },
      include: {
        assignment: {
          select: {
            maxScore: true,
            course: { select: { instructorId: true } },
          },
        },
      },
    });
    if (!submission) {
      throw new NotFoundException('Submission not found.');
    }
    this.assertCanManageCourse(
      grader,
      submission.assignment.course.instructorId,
    );
    if (dto.score > submission.assignment.maxScore) {
      throw new BadRequestException('The score cannot exceed the assignment maximum.');
    }

    const updated = await this.prisma.assignmentSubmission.update({
      where: { id: submissionId },
      data: {
        score: dto.score,
        feedback: dto.feedback,
        status: SubmissionStatus.GRADED,
        gradedById: grader.id,
        gradedAt: new Date(),
      },
    });
    await this.notifications
      ?.send({
        userId: submission.studentId,
        type: 'ASSIGNMENT_GRADED',
        title: 'Assignment graded',
        body: `Your submission was graded (${dto.score}/${submission.assignment.maxScore}).`,
      })
      .catch(() => undefined);
    return updated;
  }

  async verifyCertificate(code: string) {
    const certificate = await this.prisma.certificate.findUnique({
      where: { certificateCode: code },
      include: {
        user: { select: { username: true, profile: { select: { firstName: true, lastName: true } } } },
        course: { select: { title: true, track: true, level: true } },
      },
    });
    if (!certificate) {
      throw new NotFoundException('Certificate not found.');
    }
    return certificate;
  }

  private assertCanManageCourse(
    actor: AuthenticatedUser,
    instructorId: string,
  ) {
    const canManageAnyCourse = actor.roles.some((role) =>
      [RoleName.SUPER_ADMIN, RoleName.ADMIN, RoleName.MANAGER].includes(
        role as RoleName,
      ),
    );
    if (!canManageAnyCourse && instructorId !== actor.id) {
      throw new ForbiddenException('You can only manage your own courses.');
    }
  }
}
