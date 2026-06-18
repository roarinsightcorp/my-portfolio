module.exports = [
"[project]/.next-internal/server/app/teaching/[slug]/page/actions.js [app-rsc] (server actions loader, ecmascript)", ((__turbopack_context__, module, exports) => {

}),
"[project]/app/layout.tsx [app-rsc] (ecmascript, Next.js Server Component)", ((__turbopack_context__) => {

__turbopack_context__.n(__turbopack_context__.i("[project]/app/layout.tsx [app-rsc] (ecmascript)"));
}),
"[project]/app/not-found.tsx [app-rsc] (ecmascript, Next.js Server Component)", ((__turbopack_context__) => {

__turbopack_context__.n(__turbopack_context__.i("[project]/app/not-found.tsx [app-rsc] (ecmascript)"));
}),
"[project]/components/ui/Badge.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Badge",
    ()=>Badge
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
;
const tones = {
    cyan: "border-cyan/35 bg-cyan/10 text-cyan",
    green: "border-success/35 bg-success/10 text-success",
    amber: "border-amber/35 bg-amber/10 text-amber",
    violet: "border-violet/35 bg-violet/10 text-violet"
};
function Badge({ children, tone = "cyan" }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
        className: `inline-flex rounded-md border px-3 py-1 text-xs font-semibold ${tones[tone]}`,
        children: children
    }, void 0, false, {
        fileName: "[project]/components/ui/Badge.tsx",
        lineNumber: 15,
        columnNumber: 5
    }, this);
}
}),
"[project]/content/teaching/articles.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "articles",
    ()=>articles
]);
const articles = [
    {
        slug: "intro-to-practical-ai",
        title: "Intro to Practical AI",
        summary: "A clear starting point for understanding how AI moves from theory into useful products, tools, and workflows.",
        category: "AI",
        date: "2026-06-18",
        readTime: "4 min read"
    },
    {
        slug: "cybersecurity-basics",
        title: "Cybersecurity Basics for Builders",
        summary: "Core security habits every developer should understand before shipping software to real users.",
        category: "Cybersecurity",
        date: "2026-06-18",
        readTime: "5 min read"
    }
];
}),
"[project]/lib/teaching.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ACADEMY",
    ()=>ACADEMY,
    "getArticleBySlug",
    ()=>getArticleBySlug,
    "getArticles",
    ()=>getArticles
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$content$2f$teaching$2f$articles$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/content/teaching/articles.ts [app-rsc] (ecmascript)");
;
function getArticles() {
    return __TURBOPACK__imported__module__$5b$project$5d2f$content$2f$teaching$2f$articles$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["articles"];
}
function getArticleBySlug(slug) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$content$2f$teaching$2f$articles$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["articles"].find((article)=>article.slug === slug);
}
const ACADEMY = {
    computing: {
        title: "School of Computing",
        description: "Foundational and applied computing skills for building software systems.",
        subjects: [
            "digital_literacy",
            "coding",
            "web_development"
        ]
    },
    ai: {
        title: "School of Artificial Intelligence",
        description: "Machine intelligence, automation, and future technologies.",
        subjects: [
            "ai_emerging_tech",
            "innovation_entrepreneurship"
        ]
    },
    cyber: {
        title: "School of Cyber & Digital Safety",
        description: "Security-first thinking for the modern digital world.",
        subjects: [
            "cybersecurity"
        ]
    },
    creative_engineering: {
        title: "School of Creative Technology & Engineering",
        description: "Where engineering meets creativity and real-world building.",
        subjects: [
            "robotics",
            "digital_design",
            "capstone_lab"
        ]
    }
};
}),
"[project]/lib/curriculum.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CURRICULUM",
    ()=>CURRICULUM
]);
const CURRICULUM = {
    digital_literacy: {
        id: "digital_literacy",
        title: "Digital Literacy & Computer Studies",
        level: "Foundation",
        age: "8–15",
        purpose: "Build confidence using computers and digital tools.",
        keywords: [
            "digital literacy",
            "computer studies",
            "computers",
            "basic computing"
        ],
        modules: [
            "Computer Fundamentals",
            "Operating Systems",
            "Internet & Research",
            "Email & Communication",
            "Cloud Tools"
        ],
        outcome: "Students become confident digital users and collaborators."
    },
    coding: {
        id: "coding",
        title: "Computational Thinking & Coding",
        level: "Core",
        age: "8–15",
        purpose: "Develop logical reasoning and programming skills.",
        keywords: [
            "coding",
            "programming",
            "python",
            "computational thinking",
            "software"
        ],
        modules: [
            "Algorithms",
            "Flowcharts",
            "Scratch / Blockly",
            "Python Basics",
            "Data Structures"
        ],
        outcome: "Students can build simple software and solve problems logically."
    },
    web_development: {
        id: "web_development",
        title: "Web Design & Development",
        level: "Core",
        age: "11–15",
        purpose: "Teach how websites are built and deployed.",
        keywords: [
            "web development",
            "web design",
            "html",
            "css",
            "frontend",
            "website"
        ],
        modules: [
            "HTML & CSS",
            "Responsive Design",
            "UI/UX Basics",
            "Hosting Concepts",
            "Portfolio Projects"
        ],
        outcome: "Students can build and deploy real websites."
    },
    ai_emerging_tech: {
        id: "ai_emerging_tech",
        title: "Artificial Intelligence & Emerging Tech",
        level: "Advanced",
        age: "10–15",
        purpose: "Understand and use AI responsibly.",
        keywords: [
            "ai",
            "artificial intelligence",
            "machine learning",
            "prompt engineering"
        ],
        modules: [
            "AI Fundamentals",
            "Machine Learning Basics",
            "Prompt Engineering",
            "AI Tools",
            "Ethics & Safety"
        ],
        outcome: "Students understand AI and can apply it in real tasks."
    },
    cybersecurity: {
        id: "cybersecurity",
        title: "Cybersecurity & Digital Safety",
        level: "Core",
        age: "8–15",
        purpose: "Build safe and responsible digital behavior.",
        keywords: [
            "cybersecurity",
            "security",
            "privacy",
            "digital safety",
            "hacking awareness"
        ],
        modules: [
            "Password Security",
            "Threat Awareness",
            "Privacy",
            "Social Engineering",
            "Safe Browsing"
        ],
        outcome: "Students become cyber-aware digital citizens."
    },
    robotics: {
        id: "robotics",
        title: "Robotics & Automation",
        level: "Advanced",
        age: "9–15",
        purpose: "Introduce engineering + automation thinking.",
        keywords: [
            "robotics",
            "automation",
            "engineering",
            "iot",
            "hardware"
        ],
        modules: [
            "Sensors & Actuators",
            "Logic Systems",
            "Automation",
            "Smart Systems",
            "Robotics Projects"
        ],
        outcome: "Students understand how machines interact with the world."
    },
    digital_design: {
        id: "digital_design",
        title: "Digital Design & Creative Tech",
        level: "Creative",
        age: "8–15",
        purpose: "Combine creativity with technology.",
        keywords: [
            "design",
            "graphic design",
            "creative",
            "video editing",
            "content creation"
        ],
        modules: [
            "Graphic Design",
            "Canva & Tools",
            "Video Editing",
            "Storytelling",
            "Content Creation"
        ],
        outcome: "Students become creative digital producers."
    },
    innovation_entrepreneurship: {
        id: "innovation_entrepreneurship",
        title: "Innovation & Entrepreneurship",
        level: "Strategic",
        age: "12–15",
        purpose: "Turn ideas into real-world solutions.",
        keywords: [
            "entrepreneurship",
            "startup",
            "innovation",
            "business",
            "product thinking"
        ],
        modules: [
            "Design Thinking",
            "Startup Basics",
            "Pitching Ideas",
            "Product Thinking"
        ],
        outcome: "Students learn to build and pitch solutions."
    },
    capstone_lab: {
        id: "capstone_lab",
        title: "STEM Projects & Capstone Lab",
        level: "Mastery",
        age: "8–15",
        purpose: "Apply everything into real projects.",
        keywords: [
            "capstone",
            "project",
            "portfolio",
            "stem",
            "final project"
        ],
        modules: [
            "Team Projects",
            "Documentation",
            "Presentations",
            "Portfolio Building"
        ],
        outcome: "Students build real-world portfolios."
    }
};
}),
"[project]/app/teaching/[slug]/page.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>ArticlePage,
    "generateMetadata",
    ()=>generateMetadata,
    "generateStaticParams",
    ()=>generateStaticParams
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$api$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/api/navigation.react-server.js [app-rsc] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$components$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/components/navigation.react-server.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Badge$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/ui/Badge.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$teaching$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/teaching.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$curriculum$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/curriculum.ts [app-rsc] (ecmascript)");
;
;
;
;
;
function generateStaticParams() {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$teaching$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getArticles"])().map((article)=>({
            slug: article.slug
        }));
}
async function generateMetadata({ params }) {
    const { slug } = await params;
    const article = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$teaching$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getArticleBySlug"])(slug);
    return {
        title: article?.title ?? "Article"
    };
}
async function ArticlePage({ params }) {
    const { slug } = await params;
    const article = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$teaching$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getArticleBySlug"])(slug);
    const subject = Object.values(__TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$curriculum$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["CURRICULUM"]).find((c)=>c.keywords.some((k)=>article.category?.toLowerCase().includes(k.toLowerCase())));
    if (!article) {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$components$2f$navigation$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["notFound"])();
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
        className: "px-5 py-20 md:px-8",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "mx-auto max-w-3xl",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex flex-wrap gap-2",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Badge$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Badge"], {
                            children: article.category
                        }, void 0, false, {
                            fileName: "[project]/app/teaching/[slug]/page.tsx",
                            lineNumber: 40,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$ui$2f$Badge$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Badge"], {
                            tone: "violet",
                            children: article.readTime
                        }, void 0, false, {
                            fileName: "[project]/app/teaching/[slug]/page.tsx",
                            lineNumber: 41,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/teaching/[slug]/page.tsx",
                    lineNumber: 39,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                    className: "mt-6 text-4xl font-black leading-tight text-white md:text-5xl",
                    children: article.title
                }, void 0, false, {
                    fileName: "[project]/app/teaching/[slug]/page.tsx",
                    lineNumber: 43,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "mt-5 text-lg leading-8 text-steel",
                    children: article.summary
                }, void 0, false, {
                    fileName: "[project]/app/teaching/[slug]/page.tsx",
                    lineNumber: 44,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "prose prose-invert mt-10 max-w-none rounded-lg border border-steel/15 bg-panel/60 p-6",
                    children: subject && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mt-8 rounded-lg border border-steel/20 bg-panel/60 p-5",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                className: "text-white font-semibold",
                                children: "Learning Path Context"
                            }, void 0, false, {
                                fileName: "[project]/app/teaching/[slug]/page.tsx",
                                lineNumber: 58,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-2 text-sm text-steel",
                                children: subject.purpose
                            }, void 0, false, {
                                fileName: "[project]/app/teaching/[slug]/page.tsx",
                                lineNumber: 62,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mt-4",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-xs text-steel uppercase",
                                        children: "Modules"
                                    }, void 0, false, {
                                        fileName: "[project]/app/teaching/[slug]/page.tsx",
                                        lineNumber: 67,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                                        className: "mt-2 text-sm text-steel space-y-1",
                                        children: subject.modules.map((m)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                                children: [
                                                    "• ",
                                                    m
                                                ]
                                            }, m, true, {
                                                fileName: "[project]/app/teaching/[slug]/page.tsx",
                                                lineNumber: 73,
                                                columnNumber: 21
                                            }, this))
                                    }, void 0, false, {
                                        fileName: "[project]/app/teaching/[slug]/page.tsx",
                                        lineNumber: 71,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/teaching/[slug]/page.tsx",
                                lineNumber: 66,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-4 text-xs text-cyan",
                                children: [
                                    "Expected Outcome: ",
                                    subject.outcome
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/teaching/[slug]/page.tsx",
                                lineNumber: 78,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/teaching/[slug]/page.tsx",
                        lineNumber: 57,
                        columnNumber: 13
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/app/teaching/[slug]/page.tsx",
                    lineNumber: 45,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/teaching/[slug]/page.tsx",
            lineNumber: 38,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/app/teaching/[slug]/page.tsx",
        lineNumber: 37,
        columnNumber: 5
    }, this);
}
}),
"[project]/app/teaching/[slug]/page.tsx [app-rsc] (ecmascript, Next.js Server Component)", ((__turbopack_context__) => {

__turbopack_context__.n(__turbopack_context__.i("[project]/app/teaching/[slug]/page.tsx [app-rsc] (ecmascript)"));
}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__259b1d94._.js.map