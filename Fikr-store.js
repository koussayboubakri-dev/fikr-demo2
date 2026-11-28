const STORAGE_KEYS = {
  CURRICULUM: "fikr_curriculum_v1",
  LEADS: "fikr_leads_v1",
};

const DEFAULT_CURRICULUM = [
  {
    id: "mod-patterns",
    title: "Module 1: Patterns & Decomposition",
    track: "junior",
    skill: "Pattern Recognition",
    description:
      "Learn how complex designs and problems are built from small repeating rules.",
    lessons: [
      {
        id: "les-tile-cycles",
        title: "Repeating Tile Cycles",
        duration: "15 min",
        objective:
          "Predict any item in a repeating sequence using cycle length.",
        concept:
          "Traditional geometric mosaics repeat a fixed core unit over and over. Instead of counting one by one to 100, find the length of one full cycle and check the remainder.",
        question:
          "A courtyard pattern repeats every 3 shapes: Star, Hexagon, Crescent. What is the 10th tile?",
        options: ["Star", "Hexagon", "Crescent", "Triangle"],
        answer: 0,
        explanation:
          "9 tiles complete 3 full cycles of 3, so the 10th tile starts a fresh cycle: Star.",
        project:
          "Design your own 4-shape repeating border on paper or in code and write the rule to find the 25th shape.",
        coachNote:
          "Ask the learner to point to where the pattern resets before doing any math.",
      },
    ],
  },
  {
    id: "mod-logic-flow",
    title: "Module 2: Sequences & State",
    track: "builder",
    skill: "Algorithmic Logic",
    description:
      "Trace how step-by-step instructions transform inputs and track state over time.",
    lessons: [
      {
        id: "les-growth-rules",
        title: "Iterative Growth Rules",
        duration: "25 min",
        objective: "Identify and express multi-step transformation rules.",
        concept:
          "An algorithm takes a starting value and applies the same transformation repeatedly. Tracking each step cleanly prevents off-by-one bugs.",
        question: "Which number completes the sequence: 2, 5, 11, 23, ?",
        options: ["35", "44", "47", "49"],
        answer: 2,
        explanation: "Each step follows (n × 2) + 1, so (23 × 2) + 1 = 47.",
        project:
          "Invent a two-operation number rule, generate the first 5 terms, and challenge a peer to reverse-engineer your rule.",
        coachNote:
          "Encourage testing the rule across at least three transitions, not just the first pair.",
      },
    ],
  },
];

const FikrStore = {
  _progressKey(userId) {
    return userId ? `fikr_progress_${userId}` : "fikr_progress_guest";
  },

  getCurriculum() {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRICULUM);
    if (!raw) {
      this.saveCurriculum(DEFAULT_CURRICULUM);
      return structuredClone(DEFAULT_CURRICULUM);
    }
    try {
      return JSON.parse(raw);
    } catch {
      return structuredClone(DEFAULT_CURRICULUM);
    }
  },

  saveCurriculum(data) {
    localStorage.setItem(STORAGE_KEYS.CURRICULUM, JSON.stringify(data));
  },

  addModule({ title, track, skill, description }) {
    const curriculum = this.getCurriculum();
    const newMod = {
      id: "mod-" + Date.now(),
      title,
      track,
      skill,
      description,
      lessons: [],
    };
    curriculum.push(newMod);
    this.saveCurriculum(curriculum);
    return newMod;
  },

  addLesson(moduleId, lessonData) {
    const curriculum = this.getCurriculum();
    const mod = curriculum.find((m) => m.id === moduleId);
    if (!mod) return null;

    const newLesson = {
      id: "les-" + Date.now(),
      ...lessonData,
    };
    mod.lessons.push(newLesson);
    this.saveCurriculum(curriculum);
    return newLesson;
  },

  resetCurriculum() {
    this.saveCurriculum(DEFAULT_CURRICULUM);
    return structuredClone(DEFAULT_CURRICULUM);
  },

  getProgress(userId = null) {
    try {
      return (
        JSON.parse(localStorage.getItem(this._progressKey(userId))) || {
          completedLessons: {},
          reflections: {},
        }
      );
    } catch {
      return { completedLessons: {}, reflections: {} };
    }
  },

  saveReflection(lessonId, text, userId = null) {
    const prog = this.getProgress(userId);
    prog.reflections[lessonId] = text;
    localStorage.setItem(this._progressKey(userId), JSON.stringify(prog));
  },

  markLessonComplete(lessonId, userId = null) {
    const prog = this.getProgress(userId);
    prog.completedLessons[lessonId] = true;
    localStorage.setItem(this._progressKey(userId), JSON.stringify(prog));
  },

  saveLead(lead) {
    const leads = JSON.parse(localStorage.getItem(STORAGE_KEYS.LEADS) || "[]");
    leads.push({ ...lead, createdAt: new Date().toISOString() });
    localStorage.setItem(STORAGE_KEYS.LEADS, JSON.stringify(leads));
  },
};
