import { PrismaService } from '../../database/prisma.service';
import {
  EnrollmentStatus,
  PublishStatus,
  UserStatus,
} from '../../../generated/prisma/client';
import { AuthenticatedUser } from '../identity/interfaces/authenticated-user.interface';
import { LearningService } from './learning.service';

describe('LearningService', () => {
  let service: LearningService;
  const mockPrisma = {
    course: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    assignmentSubmission: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    quiz: { findUnique: jest.fn(), create: jest.fn() },
    assignment: { create: jest.fn() },
    enrollment: { findFirst: jest.fn(), findUnique: jest.fn() },
    quizAttempt: { create: jest.fn() },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new LearningService(
      mockPrisma as unknown as PrismaService,
      {} as never,
    );
  });

  function instructor(id: string): AuthenticatedUser {
    return {
      id,
      email: `${id}@example.com`,
      username: id,
      status: UserStatus.ACTIVE,
      roles: ['INSTRUCTOR'],
      sessionId: 'session-1',
      jwtId: 'jwt-1',
    };
  }

  it('scores quiz attempts accurately and marks pass/fail', async () => {
    mockPrisma.quiz.findUnique.mockResolvedValue({
      id: 'quiz-1',
      courseId: 'course-1',
      passingScore: 70,
      questions: [
        { id: 'q1', correctAnswer: 'if' },
        { id: 'q2', correctAnswer: 'def' },
      ],
    });
    mockPrisma.enrollment.findUnique.mockResolvedValue({
      id: 'enr-1',
      userId: 'user-1',
      courseId: 'course-1',
    });
    mockPrisma.quizAttempt.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: 'att-1', ...data }),
    );

    const passAttempt = await service.attemptQuiz('user-1', 'quiz-1', {
      answers: { q1: 'if', q2: 'def' },
    });
    expect(passAttempt.score).toBe(100);
    expect(passAttempt.passed).toBe(true);

    const failAttempt = await service.attemptQuiz('user-1', 'quiz-1', {
      answers: { q1: 'if', q2: 'wrong' },
    });
    expect(failAttempt.score).toBe(50);
    expect(failAttempt.passed).toBe(false);
  });

  it('archives courses without removing their enrollments or course content', async () => {
    mockPrisma.course.findUnique.mockResolvedValue({ id: 'course-1' });
    mockPrisma.course.update.mockResolvedValue({ id: 'course-1' });

    await service.deleteManagedCourse('course-1');

    expect(mockPrisma.course.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'course-1' },
        data: {
          status: PublishStatus.ARCHIVED,
          deletedAt: expect.any(Date),
        },
      }),
    );
  });

  it('only returns learning content to the enrolled learner', async () => {
    mockPrisma.enrollment.findFirst.mockResolvedValue({
      id: 'enrollment-1',
      userId: 'student-1',
      course: { slug: 'practical-ai', modules: [] },
      lessonProgress: [],
      certificate: null,
    });

    await service.getEnrolledCourse('student-1', 'practical-ai');

    expect(mockPrisma.enrollment.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'student-1',
          status: { not: EnrollmentStatus.SUSPENDED },
          course: {
            slug: 'practical-ai',
            status: PublishStatus.PUBLISHED,
            deletedAt: null,
          },
        },
      }),
    );
  });

  it('does not expose course content when the user has no enrollment', async () => {
    mockPrisma.enrollment.findFirst.mockResolvedValue(null);

    await expect(
      service.getEnrolledCourse('student-1', 'practical-ai'),
    ).rejects.toThrow('Enrolled course not found.');
  });

  it('limits instructor grading to submissions from their own courses', async () => {
    mockPrisma.assignmentSubmission.findUnique.mockResolvedValue({
      id: 'submission-1',
      assignment: {
        maxScore: 100,
        course: { instructorId: 'another-instructor' },
      },
    });

    await expect(
      service.gradeSubmission(
        'submission-1',
        instructor('instructor-1'),
        { score: 80 },
      ),
    ).rejects.toThrow('You can only manage your own courses.');

    expect(mockPrisma.assignmentSubmission.update).not.toHaveBeenCalled();
  });

  it('rejects grades above the assignment maximum', async () => {
    mockPrisma.assignmentSubmission.findUnique.mockResolvedValue({
      id: 'submission-1',
      assignment: {
        maxScore: 50,
        course: { instructorId: 'instructor-1' },
      },
    });

    await expect(
      service.gradeSubmission(
        'submission-1',
        instructor('instructor-1'),
        { score: 51 },
      ),
    ).rejects.toThrow('The score cannot exceed the assignment maximum.');

    expect(mockPrisma.assignmentSubmission.update).not.toHaveBeenCalled();
  });

  it('allows a course instructor to create a quiz with questions', async () => {
    mockPrisma.course.findUnique.mockResolvedValue({ instructorId: 'instructor-1' });
    mockPrisma.quiz.create.mockResolvedValue({ id: 'quiz-1', title: 'Check-in' });

    const created = await service.createQuiz('course-1', instructor('instructor-1'), {
      title: 'Check-in',
      passingScore: 70,
      questions: [
        { prompt: '2+2?', options: ['3', '4'], correctAnswer: '4' },
      ],
    });

    expect(created.id).toBe('quiz-1');
    expect(mockPrisma.quiz.create).toHaveBeenCalled();
  });

  it('blocks non-owners from creating assignments on another instructor course', async () => {
    mockPrisma.course.findUnique.mockResolvedValue({ instructorId: 'owner-1' });

    await expect(
      service.createAssignment('course-1', instructor('other-2'), {
        title: 'Build',
        instructions: 'Submit repo',
      }),
    ).rejects.toThrow('You can only manage your own courses.');
  });
});
