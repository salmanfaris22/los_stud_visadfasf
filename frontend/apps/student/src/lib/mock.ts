// Demo mode: a fake API so the student portal can be previewed without the Go backend.
// Turn it on with NEXT_PUBLIC_MOCK=1 (see `make mock`). Never used otherwise.
import { Code, ConnectError, create, type Api } from "@lms/api-client";

export const mockEnabled = process.env.NEXT_PUBLIC_MOCK === "1";

const me = { id: "00000000-0000-4000-8000-000000000001", kind: "student", name: "Demo Student", email: "student@lms.local", studentCode: "DEMO-001" };
const mentor = { id: "00000000-0000-4000-8000-000000000002", name: "Maya Mentor", email: "mentor@lms.local", bio: "Builds automations for creators." };

type Lesson = { title: string; min: number; tasks?: number; approved?: number; done?: boolean; task?: string };
type DemoCourse = {
  n: number; title: string; subtitle: string; category: string; level: string; batch: string; price?: string;
  description: string; learn: string[]; lessons: Lesson[];
};

const courses: DemoCourse[] = [
  {
    n: 1, title: "Claude Reel Automation Masterclass", price: "₹2,999", subtitle: "Script, voice, edit and schedule 30 reels a month with AI.",
    category: "AI Automations", level: "beginner", batch: "Online",
    description: "Build a full reel pipeline: Claude writes the scripts, ElevenLabs voices them, and a scheduler posts them for you.\n\nEvery lesson ends with a small hands-on task a mentor reviews.",
    learn: ["Write hooks and scripts with Claude", "Clone your voice with ElevenLabs", "Edit reels fast with templates", "Schedule and auto-reply to DMs"],
    lessons: [
      { title: "Your First Video with Claude", min: 9.7, tasks: 1, task: "Sign up on Claude with Google and make a birthday video with a loved one's name → your birthday video" },
      { title: "Install Claude on Your Computer", min: 9.7, tasks: 1 },
      { title: "ChatGPT Writes Your Script", min: 6, tasks: 1 },
      { title: "Clone Your Voice with ElevenLabs", min: 6, tasks: 1 },
      { title: "Edit the Reel in Minutes", min: 7.5, tasks: 1 },
      { title: "Schedule a Month of Reels", min: 5.2, tasks: 1 },
      { title: "Auto DM Replies on Instagram", min: 4.8, tasks: 1 },
      { title: "Make Money with Reels", min: 5, tasks: 1 },
    ],
  },
  {
    n: 2, title: "Go Backend Bootcamp", price: "₹4,999", subtitle: "REST and gRPC APIs with Postgres, from zero to deployed.",
    category: "Backend", level: "intermediate", batch: "Kochi Weekend",
    description: "Learn Go by building a real API: routing, Postgres with sqlc, auth, tests and deployment.",
    learn: ["Write idiomatic Go", "Design REST and gRPC APIs", "Use Postgres with sqlc", "Test and deploy your service"],
    lessons: [
      { title: "Go in One Hour", min: 14, tasks: 1, approved: 1, done: true },
      { title: "Your First HTTP Server", min: 11, tasks: 1, approved: 1, done: true },
      { title: "Postgres and sqlc", min: 16, tasks: 2, approved: 1 },
      { title: "Auth with JWT Cookies", min: 13, tasks: 1 },
      { title: "gRPC with Connect", min: 12, tasks: 1 },
      { title: "Deploy to AWS", min: 10 },
    ],
  },
  {
    n: 3, title: "Next.js for Product Builders", price: "Free", subtitle: "Ship fast, good-looking web apps with React and Tailwind.",
    category: "Frontend", level: "beginner", batch: "Online",
    description: "From layout to data fetching: build and ship a polished Next.js app with Tailwind.",
    learn: ["App Router basics", "Tailwind layouts that look good", "Fetch data with React Query", "Deploy on Vercel"],
    lessons: [
      { title: "Project Setup", min: 6, done: true },
      { title: "Layouts and Pages", min: 9, done: true },
      { title: "Tailwind Crash Course", min: 12, done: true },
      { title: "Data Fetching", min: 10, done: true },
      { title: "Deploy It", min: 5, done: true },
    ],
  },
  {
    n: 4, title: "Canva to Pro Thumbnails", price: "Free", subtitle: "Design click-worthy thumbnails and posters.",
    category: "Design", level: "beginner", batch: "Online",
    description: "Practical design rules for thumbnails: contrast, faces, text and colour.",
    learn: ["Composition that reads at a glance", "Pick colours that pop", "Text that stays legible small"],
    lessons: [
      { title: "What Makes a Click", min: 7, tasks: 1 },
      { title: "Faces and Emotion", min: 8, tasks: 1 },
      { title: "Bold Text, Small Screens", min: 6, tasks: 1 },
    ],
  },
];

/** Catalog-only courses: the demo student is not enrolled, so Home shows them locked. */
const extraCatalog = [
  { n: 5, title: "ChatGPT for Small Business", subtitle: "Automate replies, invoices and posts.", category: "AI Automations", level: "beginner", price: "Free", videos: 6, minutes: 48 },
  { n: 6, title: "Figma UI Design Basics", subtitle: "Design clean app screens from scratch.", category: "Design", level: "beginner", price: "₹1,499", videos: 10, minutes: 95 },
];

const uuid = (a: number, b = 0) => `00000000-0000-4000-8${String(a).padStart(3, "0")}-${String(b).padStart(12, "0")}`;
const courseId = (c: DemoCourse) => uuid(c.n);

function summary(c: DemoCourse) {
  const done = c.lessons.filter((l) => l.done).length;
  const totalTasks = c.lessons.reduce((s, l) => s + (l.tasks ?? 0), 0);
  const approvedTasks = c.lessons.reduce((s, l) => s + (l.approved ?? 0), 0);
  return {
    enrollmentId: uuid(100 + c.n), courseId: courseId(c), slug: c.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title: c.title, subtitle: c.subtitle, level: c.level, category: c.category, batchName: c.batch, status: "active",
    videoCount: c.lessons.length, totalTasks, approvedTasks, progressPct: Math.round((done / c.lessons.length) * 100),
  };
}

function detail(c: DemoCourse) {
  return {
    course: summary(c), description: c.description, whatYouLearn: c.learn, mentors: [mentor],
    playlist: c.lessons.map((l, i) => ({
      id: lessonId(c, i), title: l.title, position: i + 1, durationSeconds: Math.round(l.min * 60), provider: "youtube",
      taskCount: l.tasks ?? 0, approvedCount: l.approved ?? 0, done: !!l.done,
    })),
  };
}

const lessonId = (c: DemoCourse, i: number) => uuid(c.n, i + 1);
const taskId = (c: DemoCourse, i: number, t: number) => uuid(c.n, 1000 + i * 10 + t);
/** Task statuses changed in this tab (submitting a task moves it to "pending"). */
const submitted = new Set<string>();

function tasksOf(c: DemoCourse, i: number) {
  const l = c.lessons[i];
  return Array.from({ length: l.tasks ?? 0 }, (_, t) => {
    const id = taskId(c, i, t);
    const status = t < (l.approved ?? 0) ? "approved" : submitted.has(id) ? "pending" : "todo";
    return {
      id, title: t === 0 && l.task ? l.task : `Hands-on: ${l.title}${(l.tasks ?? 0) > 1 ? ` (part ${t + 1})` : ""}`,
      maxMarks: 10, allowedTypes: ["link", "text"], videoId: lessonId(c, i), videoTitle: l.title,
      courseId: courseId(c), courseTitle: c.title, status, attempt: status === "todo" ? 0 : 1,
    };
  });
}

function findLesson(id: unknown) {
  for (const c of courses) for (let i = 0; i < c.lessons.length; i++) if (lessonId(c, i) === id) return { c, i };
  throw new ConnectError("video not found", Code.NotFound);
}

function findTask(id: unknown) {
  for (const c of courses) for (let i = 0; i < c.lessons.length; i++) {
    const t = tasksOf(c, i).find((x) => x.id === id);
    if (t) return t;
  }
  throw new ConnectError("task not found", Code.NotFound);
}

/** Demo resources: three on odd-numbered lessons, none on the others (so both states can be seen). */
function demoResources(i: number) {
  if (i % 2 === 1) return [];
  return [
    { title: "Lesson slides", url: "/api/v1/files/00000000-0000-4000-8000-00000000f001", kind: "file" },
    { title: "Prompt pack (Google Doc)", url: "https://docs.google.com/document/d/demo", kind: "link" },
    { title: "Claude", url: "https://claude.ai", kind: "link" },
  ];
}

function watchPage(videoId: unknown) {
  const { c, i } = findLesson(videoId);
  const l = c.lessons[i];
  const d = detail(c);
  return {
    video: { id: lessonId(c, i), courseId: courseId(c), position: i + 1, title: l.title, provider: "youtube", embedUrl: "about:blank",
      durationSeconds: Math.round(l.min * 60), resources: demoResources(i), description: `Lesson ${i + 1} of **${c.title}**.\n\nDemo mode: no real video is loaded.` },
    courseId: courseId(c), courseTitle: c.title, progressPct: d.course.progressPct, playlist: d.playlist, tasks: tasksOf(c, i),
    prevId: i > 0 ? lessonId(c, i - 1) : undefined, nextId: i < c.lessons.length - 1 ? lessonId(c, i + 1) : undefined,
  };
}

/** Fake responses by RPC name. Anything not listed returns an empty response. */
function respond(name: string, input: Record<string, unknown>): Record<string, unknown> {
  switch (name) {
    case "GetMe": return { me };
    case "ListMyCourses": return { items: courses.map(summary) };
    case "GetMyCourse": {
      const c = courses.find((x) => courseId(x) === input.id);
      if (!c) throw new ConnectError("course not found", Code.NotFound);
      return { course: detail(c) };
    }
    case "ListPublicCourses": return {
      items: courses.map((c) => ({ id: courseId(c), slug: summary(c).slug, title: c.title, subtitle: c.subtitle, level: c.level, category: c.category,
        language: "English", priceLabel: c.price ?? "", videoCount: c.lessons.length, totalSeconds: c.lessons.reduce((s, l) => s + l.min * 60, 0) | 0, studentCount: 120 }))
        .concat(extraCatalog.map((x) => ({ id: uuid(x.n), slug: x.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), title: x.title, subtitle: x.subtitle, level: x.level,
          category: x.category, language: "English", priceLabel: x.price, videoCount: x.videos, totalSeconds: x.minutes * 60, studentCount: 80 }))),
    };
    case "GetWatchPage": return { page: watchPage(input.videoId) };
    case "GetMyTask": {
      const t = findTask(input.id);
      return { page: {
        task: { id: t.id, title: t.title, instructions: "Share a link or a short note showing your work.", allowedTypes: t.allowedTypes, maxMarks: 10, passMarks: 5,
          videoId: t.videoId, videoTitle: t.videoTitle, courseId: t.courseId, courseTitle: t.courseTitle },
        rules: { maxFiles: 5, maxFileMb: 20, maxImageMb: 10, allowLate: true },
        status: t.status, canSubmit: t.status === "todo",
        reason: t.status === "approved" ? "Approved. Great work!" : "Submitted. Your mentor will review it soon.",
      } };
    }
    case "SubmitTask": submitted.add(String(input.taskId)); return {};
    default: return {};
  }
}

type Transport = Api["transport"];

export const mockTransport: Transport = {
  unary: (async (method: Parameters<Transport["unary"]>[0], _s: unknown, _t: unknown, _h: unknown, input: unknown) => {
    await new Promise((r) => setTimeout(r, 150));
    const message = create(method.output, respond(method.name, input as Record<string, unknown>) as never);
    return { stream: false, service: method.parent, method, header: new Headers(), trailer: new Headers(), message };
  }) as Transport["unary"],
  async stream() {
    throw new ConnectError("streaming is not available in demo mode", Code.Unimplemented);
  },
};
