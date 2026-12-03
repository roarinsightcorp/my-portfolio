import {
  CourseLevel,
  LessonContentType,
  PrismaClient,
  ProductType,
  PublishStatus,
} from "../../generated/prisma/client";

export async function seedAcademyAndContent(prisma: PrismaClient) {
  console.log("🌱 Seeding Future Tech Academy courses, articles, and products...");

  const admin = await prisma.user.findUnique({
    where: {
      email: process.env.DEFAULT_ADMIN_EMAIL ?? "admin@roarinsight.com",
    },
  });

  if (!admin) {
    throw new Error("Default administrator not found for academy/content seed.");
  }

  const aiCat = await prisma.category.upsert({
    where: { slug: "artificial-intelligence" },
    update: {},
    create: {
      slug: "artificial-intelligence",
      name: "Artificial Intelligence",
      description: "Practical AI, ML, and automation insights.",
      sortOrder: 1,
    },
  });

  const secCat = await prisma.category.upsert({
    where: { slug: "cybersecurity" },
    update: {},
    create: {
      slug: "cybersecurity",
      name: "Cybersecurity",
      description: "Defensive security architecture and best practices.",
      sortOrder: 2,
    },
  });

  const articles = [
    {
      slug: "intro-to-practical-ai",
      title: "Intro to Practical AI",
      excerpt:
        "A clear starting point for understanding how AI moves from theory into useful products, tools, and workflows.",
      content:
        "Artificial intelligence delivers real value when grounded in concrete business workflows—classification, retrieval, summarization, and human-in-the-loop automation.",
      categoryId: aiCat.id,
      readingTime: 4,
    },
    {
      slug: "cybersecurity-basics",
      title: "Cybersecurity Basics for Builders",
      excerpt:
        "Core security habits every developer should understand before shipping software to real users.",
      content:
        "Authentication, least-privilege RBAC, input validation, audit logging, and secret hygiene should be built in from day one.",
      categoryId: secCat.id,
      readingTime: 5,
    },
  ];

  for (const a of articles) {
    await prisma.article.upsert({
      where: { slug: a.slug },
      update: {},
      create: {
        ...a,
        authorId: admin.id,
        status: PublishStatus.PUBLISHED,
        publishedAt: new Date("2026-06-18T00:00:00Z"),
      },
    });
  }

  // Starter Digital Products
  await prisma.product.upsert({
    where: { slug: "roarinsight-n8n-lead-engine-blueprint" },
    update: {},
    create: {
      slug: "roarinsight-n8n-lead-engine-blueprint",
      title: "n8n Lead & Company Research Workflow Blueprint",
      shortDescription: "Production-ready n8n workflow template connecting Gmail, Google Sheets, and PostgreSQL.",
      description:
        "Modular workflow blueprint and schema guide for automating lead extraction and company research pipelines.",
      productType: ProductType.TEMPLATE,
      categoryId: aiCat.id,
      priceNgn: 45000,
      priceUsd: 30,
      status: PublishStatus.PUBLISHED,
    },
  });

  // Future Tech Academy Courses
  const pythonCourse = await prisma.course.upsert({
    where: { slug: "python-creators-foundation" },
    update: {},
    create: {
      slug: "python-creators-foundation",
      title: "Python Creators Foundation",
      shortSummary: "Learn Python from scratch by building practical problem-solving scripts and mini-tools.",
      description:
        "Part of RoarInsight Future Tech Academy—designed to help young innovators and beginners transition from technology users to builders.",
      track: "Programming",
      level: CourseLevel.BEGINNER,
      ageGroup: "8-15",
      priceNgn: 35000,
      priceUsd: 25,
      isFree: false,
      status: PublishStatus.PUBLISHED,
      instructorId: admin.id,
    },
  });

  const existingModules = await prisma.courseModule.count({
    where: { courseId: pythonCourse.id },
  });

  if (existingModules === 0) {
    const mod1 = await prisma.courseModule.create({
      data: {
        courseId: pythonCourse.id,
        title: "Module 1: Thinking Like a Builder",
        description: "Variables, logic, and writing your first Python scripts.",
        sortOrder: 1,
      },
    });

    await prisma.lesson.createMany({
      data: [
        {
          moduleId: mod1.id,
          slug: "welcome-to-python",
          title: "Welcome to Python & Setting Up",
          contentType: LessonContentType.ARTICLE,
          content: "Build the Future. Don't Just Use It. Let's write your first Python script.",
          durationMinutes: 15,
          isFreePreview: true,
          sortOrder: 1,
        },
        {
          moduleId: mod1.id,
          slug: "variables-and-decisions",
          title: "Variables, Input & Decisions",
          contentType: LessonContentType.EXERCISE,
          content: "Practice using strings, numbers, and if/else branching in Python.",
          durationMinutes: 25,
          isFreePreview: false,
          sortOrder: 2,
        },
      ],
    });

    const quiz = await prisma.quiz.create({
      data: {
        courseId: pythonCourse.id,
        title: "Module 1 Checkpoint Quiz",
        passingScore: 70,
      },
    });

    await prisma.quizQuestion.create({
      data: {
        quizId: quiz.id,
        prompt: "Which keyword is used in Python to make a conditional decision?",
        options: ["if", "loop", "def", "import"],
        correctAnswer: "if",
        explanation: "Python uses if / elif / else statements for conditional branching.",
        sortOrder: 1,
      },
    });

    await prisma.assignment.create({
      data: {
        courseId: pythonCourse.id,
        title: "Build a Smart Study Greeting Script",
        instructions: "Write a Python script that asks for a learner's name and goal and prints a custom study plan.",
        maxScore: 100,
      },
    });
  }

  console.log("✅ Seeded Future Tech Academy courses, articles, and products.");
}
