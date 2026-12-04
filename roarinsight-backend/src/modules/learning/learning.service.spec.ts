import { PrismaService } from '../../database/prisma.service';
import {
  EnrollmentStatus,
  PublishStatus,
} from '../../../generated/prisma/client';
import { LearningService } from './learning.service';

describe('LearningService', () => {
  let service: LearningService;
  const mockPrisma = {
    course: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    quiz: { findUnique: jest.fn() },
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
});
