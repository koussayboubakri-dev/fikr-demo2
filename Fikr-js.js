let curriculum = FikrStore.getCurriculum();
let currentUser = FikrAuth.getCurrentUser();
let progress = FikrStore.getProgress(currentUser?.id || null);
let activeTrackFilter = currentUser?.preferences?.preferredTrack || "all";
let activeModuleId = curriculum[0]?.id || null;
let activeLessonId = curriculum[0]?.lessons[0]?.id || null;
let currentStage = 0;
let coachVisible = !!currentUser?.preferences?.coachModeDefault;

// DOM Elements
const modulesGrid = document.getElementById("modulesGrid");
const progressGrid = document.getElementById("progressGrid");
const heroModuleCount = document.getElementById("heroModuleCount");
const heroCompletedCount = document.getElementById("heroCompletedCount");
const lessonModuleSelect = document.getElementById("lessonModuleSelect");

// Studio Elements
const studioSection = document.getElementById("studioSection");
const toggleStudioBtn = document.getElementById("toggleStudioBtn");
const heroStudioBtn = document.getElementById("heroStudioBtn");
const addModuleForm = document.getElementById("addModuleForm");
const addLessonForm = document.getElementById("addLessonForm");
const studioToast = document.getElementById("studioToast");

// Player Elements
const playerModuleTag = document.getElementById("playerModuleTag");
const playerDuration = document.getElementById("playerDuration");
const playerTitle = document.getElementById("playerTitle");
const playerObjective = document.getElementById("playerObjective");
const playerConcept = document.getElementById("playerConcept");
const playerQuestion = document.getElementById("playerQuestion");
const playerOptions = document.getElementById("playerOptions");
const playerFeedback = document.getElementById("playerFeedback");
const playerProject = document.getElementById("playerProject");
const buildReflection = document.getElementById("buildReflection");
const coachToggleBtn = document.getElementById("coachToggleBtn");
const coachBox = document.getElementById("coachBox");
const coachNoteText = document.getElementById("coachNoteText");

function syncFilterButtons() {
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.filter === activeTrackFilter);
  });
}

function applyUserPersonalization() {
  const userBadge = document.getElementById("userBadge");
  const openAuthBtn = document.getElementById("openAuthBtn");
  const logoutBtn = document.getElementById("logoutBtn");
  const greetingText = document.getElementById("greetingText");
  const nextUpText = document.getElementById("nextUpText");
  const personalControls = document.getElementById("personalControls");
  const goalSelect = document.getElementById("goalSelect");

  let nextLesson = null;
  for (const mod of curriculum) {
    const found = mod.lessons.find((l) => !progress.completedLessons[l.id]);
    if (found) {
      nextLesson = { mod, lesson: found };
      break;
    }
  }

  if (currentUser) {
    userBadge.textContent = `${currentUser.name} (${currentUser.role})`;
    userBadge.hidden = false;
    openAuthBtn.hidden = true;
    logoutBtn.hidden = false;
    personalControls.hidden = false;
    goalSelect.value = String(currentUser.preferences?.weeklyGoal || 3);
    greetingText.textContent = `Welcome back, ${currentUser.name}`;
  } else {
    userBadge.hidden = true;
    openAuthBtn.hidden = false;
    logoutBtn.hidden = true;
    personalControls.hidden = true;
    greetingText.textContent = "Welcome, Guest Learner";
  }

  coachBox.hidden = !coachVisible;
  coachToggleBtn.textContent = coachVisible
    ? "Coach Notes: On"
    : "Coach Notes: Off";

  const completedCount = Object.keys(progress.completedLessons).length;
  const goal = currentUser?.preferences?.weeklyGoal || 3;
  const nextLabel = nextLesson
    ? `Next up: "${nextLesson.lesson.title}" in ${nextLesson.mod.title}.`
    : "All current lessons completed!";

  nextUpText.textContent = `Goal progress: ${completedCount}/${goal} lessons • ${nextLabel}`;
}

function renderAll() {
  curriculum = FikrStore.getCurriculum();
  currentUser = FikrAuth.getCurrentUser();
  progress = FikrStore.getProgress(currentUser?.id || null);

  syncFilterButtons();
  applyUserPersonalization();
  renderHeroStats();
  renderModuleSelect();
  renderCatalog();
  renderPlayer();
  renderProgress();
}

function renderHeroStats() {
  const totalLessons = curriculum.reduce((sum, m) => sum + m.lessons.length, 0);
  const completedCount = Object.keys(progress.completedLessons).length;
  heroModuleCount.textContent = `${curriculum.length} Modules • ${totalLessons} Lessons`;
  heroCompletedCount.textContent = `${completedCount} / ${totalLessons} Completed`;
}

function renderModuleSelect() {
  lessonModuleSelect.innerHTML = "";
  curriculum.forEach((mod) => {
    const opt = document.createElement("option");
    opt.value = mod.id;
    opt.textContent = mod.title;
    lessonModuleSelect.appendChild(opt);
  });
}

function renderCatalog() {
  modulesGrid.innerHTML = "";
  const filtered = curriculum.filter(
    (m) => activeTrackFilter === "all" || m.track === activeTrackFilter
  );

  if (filtered.length === 0) {
    modulesGrid.innerHTML = `<p>No modules in this track yet. Open Curriculum Studio to add one.</p>`;
    return;
  }

  filtered.forEach((mod) => {
    const card = document.createElement("article");
    card.className = "module-card";

    const trackLabel =
      mod.track === "junior"
        ? "Ages 7–10 • Foundation"
        : "Ages 11–14 • Builder";

    const lessonsHtml =
      mod.lessons.length === 0
        ? `<p>No lessons added yet.</p>`
        : `<ul class="lesson-list">
            ${mod.lessons
              .map((les) => {
                const done = !!progress.completedLessons[les.id];
                const isSelected = les.id === activeLessonId;
                return `
                  <li class="lesson-row ${isSelected ? "selected" : ""}">
                    <button type="button" class="lesson-launch" data-mod="${
                      mod.id
                    }" data-les="${les.id}">
                      <span class="status-dot ${done ? "done" : ""}">${
                  done ? "✓" : "○"
                }</span>
                      <span>${les.title}</span>
                      <small>${les.duration}</small>
                    </button>
                  </li>
                `;
              })
              .join("")}
          </ul>`;

    card.innerHTML = `
      <div class="module-top">
        <span class="track-meta">${trackLabel}</span>
        <span class="card-tag">${mod.skill}</span>
      </div>
      <h3>${mod.title}</h3>
      <p>${mod.description}</p>
      ${lessonsHtml}
    `;

    modulesGrid.appendChild(card);
  });

  document.querySelectorAll(".lesson-launch").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeModuleId = btn.dataset.mod;
      activeLessonId = btn.dataset.les;
      currentStage = 0;
      renderCatalog();
      renderPlayer();
      document
        .getElementById("workspace")
        .scrollIntoView({ behavior: "smooth" });
    });
  });
}

function getActiveLesson() {
  const mod = curriculum.find((m) => m.id === activeModuleId) || curriculum[0];
  if (!mod) return { mod: null, lesson: null };
  const lesson =
    mod.lessons.find((l) => l.id === activeLessonId) || mod.lessons[0] || null;
  return { mod, lesson };
}

function renderPlayer() {
  const { mod, lesson } = getActiveLesson();

  if (!mod || !lesson) {
    playerModuleTag.textContent = "No Lesson Selected";
    playerDuration.textContent = "";
    playerTitle.textContent = "Add or select a lesson to begin";
    playerObjective.textContent =
      "Use the Curriculum Studio above to populate lessons into your modules.";
    playerConcept.textContent = "";
    playerQuestion.textContent = "";
    playerOptions.innerHTML = "";
    playerProject.textContent = "";
    return;
  }

  activeModuleId = mod.id;
  activeLessonId = lesson.id;

  playerModuleTag.textContent = `${mod.title} • ${mod.skill}`;
  playerDuration.textContent = lesson.duration;
  playerTitle.textContent = lesson.title;
  playerObjective.textContent = "Objective: " + lesson.objective;
  playerConcept.textContent = lesson.concept;
  playerQuestion.textContent = lesson.question;
  playerProject.textContent = lesson.project;
  coachNoteText.textContent =
    lesson.coachNote ||
    "Guide the learner with questions rather than giving the answer.";
  buildReflection.value = progress.reflections[lesson.id] || "";

  playerOptions.innerHTML = "";
  playerFeedback.textContent = "";
  lesson.options.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option-btn";
    btn.textContent = optText;
    btn.addEventListener("click", () => {
      const all = playerOptions.querySelectorAll(".option-btn");
      all.forEach((b, i) => {
        b.disabled = true;
        if (i === lesson.answer) b.classList.add("correct");
      });
      if (idx === lesson.answer) {
        playerFeedback.textContent = "Correct! " + lesson.explanation;
      } else {
        btn.classList.add("wrong");
        playerFeedback.textContent = "Not quite. " + lesson.explanation;
      }
    });
    playerOptions.appendChild(btn);
  });

  setStage(currentStage);
}

function setStage(stageIdx) {
  currentStage = stageIdx;
  document.querySelectorAll(".stage-tab").forEach((tab) => {
    tab.classList.toggle("active", Number(tab.dataset.stage) === stageIdx);
  });
  [0, 1, 2].forEach((i) => {
    document.getElementById(`stage${i}`).hidden = i !== stageIdx;
  });
}

function renderProgress() {
  progressGrid.innerHTML = "";
  curriculum.forEach((mod) => {
    const total = mod.lessons.length;
    const done = mod.lessons.filter(
      (l) => progress.completedLessons[l.id]
    ).length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);

    const card = document.createElement("div");
    card.className = "progress-card";
    card.innerHTML = `
      <div class="progress-top">
        <span class="card-tag">${mod.skill}</span>
        <span>${done} / ${total} lessons</span>
      </div>
      <h3>${mod.title}</h3>
      <div class="progress-bar">
        <div class="progress-fill" style="width: ${pct}%"></div>
      </div>
    `;
    progressGrid.appendChild(card);
  });
}

// Stage Navigation & Player Controls
document.querySelectorAll(".stage-tab").forEach((tab) => {
  tab.addEventListener("click", () => setStage(Number(tab.dataset.stage)));
});
document
  .getElementById("toPracticeBtn")
  .addEventListener("click", () => setStage(1));
document
  .getElementById("backToLearnBtn")
  .addEventListener("click", () => setStage(0));
document
  .getElementById("toBuildBtn")
  .addEventListener("click", () => setStage(2));
document
  .getElementById("backToPracticeBtn")
  .addEventListener("click", () => setStage(1));

coachToggleBtn.addEventListener("click", () => {
  coachVisible = !coachVisible;
  coachBox.hidden = !coachVisible;
  coachToggleBtn.textContent = coachVisible
    ? "Coach Notes: On"
    : "Coach Notes: Off";
});

buildReflection.addEventListener("input", () => {
  if (activeLessonId) {
    FikrStore.saveReflection(
      activeLessonId,
      buildReflection.value,
      currentUser?.id || null
    );
  }
});

document.getElementById("completeLessonBtn").addEventListener("click", () => {
  if (!activeLessonId) return;
  FikrStore.markLessonComplete(activeLessonId, currentUser?.id || null);
  renderAll();
  document.getElementById("progress").scrollIntoView({ behavior: "smooth" });
});

// Track Filter
document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeTrackFilter = btn.dataset.filter;
    syncFilterButtons();
    renderCatalog();
  });
});

// Curriculum Studio Controls
function toggleStudio(forceOpen) {
  const shouldOpen =
    typeof forceOpen === "boolean" ? forceOpen : studioSection.hidden;
  studioSection.hidden = !shouldOpen;
  if (shouldOpen) {
    studioSection.scrollIntoView({ behavior: "smooth" });
  }
}

toggleStudioBtn.addEventListener("click", () => toggleStudio());
heroStudioBtn.addEventListener("click", () => toggleStudio(true));

addModuleForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = document.getElementById("modTitle").value.trim();
  const track = document.getElementById("modTrack").value;
  const skill = document.getElementById("modSkill").value.trim();
  const description = document.getElementById("modDesc").value.trim();

  if (!title || !skill || !description) return;
  const created = FikrStore.addModule({ title, track, skill, description });
  activeModuleId = created.id;
  addModuleForm.reset();
  renderAll();
  lessonModuleSelect.value = created.id;
  studioToast.textContent = `Module "${title}" created. Now add lessons to it on the right.`;
});

addLessonForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const moduleId = lessonModuleSelect.value;
  const options = document
    .getElementById("lessonOptions")
    .value.split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (options.length < 2) {
    studioToast.textContent =
      "Please provide at least 2 comma-separated options.";
    return;
  }

  const answerIdx = Math.min(
    Math.max(Number(document.getElementById("lessonAnswerIdx").value) - 1, 0),
    options.length - 1
  );

  const created = FikrStore.addLesson(moduleId, {
    title: document.getElementById("lessonTitle").value.trim(),
    duration: document.getElementById("lessonDuration").value.trim(),
    objective: document.getElementById("lessonObjective").value.trim(),
    concept: document.getElementById("lessonConcept").value.trim(),
    question: document.getElementById("lessonQuestion").value.trim(),
    options,
    answer: answerIdx,
    explanation: document.getElementById("lessonExplanation").value.trim(),
    project: document.getElementById("lessonProject").value.trim(),
    coachNote: document.getElementById("lessonCoachNote").value.trim(),
  });

  if (created) {
    activeModuleId = moduleId;
    activeLessonId = created.id;
    currentStage = 0;
    addLessonForm.reset();
    renderAll();
    studioToast.textContent = `Lesson "${created.title}" added and loaded into the Lesson Player.`;
  }
});

// Export / Import / Reset JSON
document.getElementById("exportJsonBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(curriculum, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "fikr-curriculum.json";
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("importJsonInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed)) throw new Error("Invalid format");
      FikrStore.saveCurriculum(parsed);
      activeModuleId = parsed[0]?.id || null;
      activeLessonId = parsed[0]?.lessons?.[0]?.id || null;
      renderAll();
      studioToast.textContent = "Curriculum JSON imported successfully.";
    } catch {
      studioToast.textContent =
        "Invalid JSON file. Expected an array of modules.";
    }
  };
  reader.readAsText(file);
});

document.getElementById("resetDataBtn").addEventListener("click", () => {
  FikrStore.resetCurriculum();
  activeModuleId = DEFAULT_CURRICULUM[0].id;
  activeLessonId = DEFAULT_CURRICULUM[0].lessons[0].id;
  renderAll();
  studioToast.textContent = "Curriculum reset to starter template.";
});

// Auth Modal & Personalization Listeners
const authModal = document.getElementById("authModal");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const tabLogin = document.getElementById("tabLogin");
const tabSignup = document.getElementById("tabSignup");
const authModalTitle = document.getElementById("authModalTitle");

function switchAuthTab(mode) {
  const isLogin = mode === "login";
  tabLogin.classList.toggle("active", isLogin);
  tabSignup.classList.toggle("active", !isLogin);
  loginForm.hidden = !isLogin;
  signupForm.hidden = isLogin;
  authModalTitle.textContent = isLogin ? "Sign In" : "Create Account";
  document.getElementById("loginError").textContent = "";
  document.getElementById("signupError").textContent = "";
}

document.getElementById("openAuthBtn").addEventListener("click", () => {
  switchAuthTab("login");
  authModal.hidden = false;
});
document
  .getElementById("closeAuthModal")
  .addEventListener("click", () => (authModal.hidden = true));
authModal.addEventListener("click", (e) => {
  if (e.target === authModal) authModal.hidden = true;
});
tabLogin.addEventListener("click", () => switchAuthTab("login"));
tabSignup.addEventListener("click", () => switchAuthTab("signup"));

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const res = FikrAuth.login(
    document.getElementById("loginEmail").value,
    document.getElementById("loginPassword").value
  );
  if (!res.ok) {
    document.getElementById("loginError").textContent = res.error;
    return;
  }
  currentUser = res.user;
  activeTrackFilter = currentUser.preferences?.preferredTrack || "all";
  coachVisible = !!currentUser.preferences?.coachModeDefault;
  authModal.hidden = true;
  loginForm.reset();
  renderAll();
});

signupForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value;
  if (name.length < 2) {
    document.getElementById("signupError").textContent =
      "Please enter your name.";
    return;
  }
  if (!email.includes("@") || !email.includes(".")) {
    document.getElementById("signupError").textContent =
      "Please enter a valid email.";
    return;
  }
  if (password.length < 4) {
    document.getElementById("signupError").textContent =
      "Password must be at least 4 characters.";
    return;
  }

  const res = FikrAuth.register({
    name,
    email,
    password,
    role: document.getElementById("signupRole").value,
    preferredTrack: document.getElementById("signupTrack").value,
  });
  if (!res.ok) {
    document.getElementById("signupError").textContent = res.error;
    return;
  }
  currentUser = res.user;
  activeTrackFilter = currentUser.preferences?.preferredTrack || "all";
  coachVisible = !!currentUser.preferences?.coachModeDefault;
  authModal.hidden = true;
  signupForm.reset();
  renderAll();
});

document.getElementById("logoutBtn").addEventListener("click", () => {
  FikrAuth.logout();
  currentUser = null;
  activeTrackFilter = "all";
  coachVisible = false;
  renderAll();
});

document.getElementById("goalSelect").addEventListener("change", (e) => {
  if (!currentUser) return;
  currentUser = FikrAuth.updatePreferences(currentUser.id, {
    weeklyGoal: Number(e.target.value),
  });
  applyUserPersonalization();
});

// Cohort Modal & Mobile Menu
const modal = document.getElementById("accessModal");
const accessForm = document.getElementById("accessForm");
const formError = document.getElementById("formError");
const formSuccess = document.getElementById("formSuccess");

document.querySelectorAll(".open-modal").forEach((btn) => {
  btn.addEventListener("click", () => {
    modal.hidden = false;
    accessForm.hidden = false;
    formSuccess.hidden = true;
    formError.textContent = "";
  });
});

document
  .getElementById("closeModal")
  .addEventListener("click", () => (modal.hidden = true));
modal.addEventListener("click", (e) => {
  if (e.target === modal) modal.hidden = true;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!modal.hidden) modal.hidden = true;
    if (!authModal.hidden) authModal.hidden = true;
  }
});

accessForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("parentName").value.trim();
  const email = document.getElementById("emailInput").value.trim();
  const track = document.getElementById("trackSelect").selectedOptions[0].text;

  if (name.length < 2) {
    formError.textContent = "Please enter your name.";
    return;
  }
  if (!email.includes("@") || !email.includes(".")) {
    formError.textContent = "Please enter a valid email address.";
    return;
  }

  FikrStore.saveLead({ name, email, track });
  formError.textContent = "";
  accessForm.hidden = true;
  formSuccess.hidden = false;
  document.getElementById(
    "successMsg"
  ).textContent = `Thank you, ${name}. Saved registration for ${track}.`;
  accessForm.reset();
});

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
menuToggle.addEventListener("click", () => navLinks.classList.toggle("open"));

// Boot
renderAll();
