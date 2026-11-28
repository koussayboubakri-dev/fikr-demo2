const AUTH_KEYS = {
  USERS: "fikr_users_v1",
  SESSION: "fikr_session_v1",
};

const FikrAuth = {
  getUsers() {
    try {
      return JSON.parse(localStorage.getItem(AUTH_KEYS.USERS)) || [];
    } catch {
      return [];
    }
  },

  saveUsers(users) {
    localStorage.setItem(AUTH_KEYS.USERS, JSON.stringify(users));
  },

  getCurrentUser() {
    const sessionId = localStorage.getItem(AUTH_KEYS.SESSION);
    if (!sessionId) return null;
    return this.getUsers().find((u) => u.id === sessionId) || null;
  },

  register({
    name,
    email,
    password,
    role = "student",
    preferredTrack = "all",
    weeklyGoal = 3,
  }) {
    const users = this.getUsers();
    const normalizedEmail = email.trim().toLowerCase();

    if (users.some((u) => u.email === normalizedEmail)) {
      return { ok: false, error: "An account with this email already exists." };
    }

    const newUser = {
      id: "usr_" + Date.now(),
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      preferences: {
        preferredTrack,
        weeklyGoal: Number(weeklyGoal) || 3,
        coachModeDefault: role === "coach",
      },
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    this.saveUsers(users);
    localStorage.setItem(AUTH_KEYS.SESSION, newUser.id);
    return { ok: true, user: newUser };
  },

  login(email, password) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = this.getUsers().find(
      (u) => u.email === normalizedEmail && u.password === password
    );

    if (!user) {
      return { ok: false, error: "Invalid email or password." };
    }

    localStorage.setItem(AUTH_KEYS.SESSION, user.id);
    return { ok: true, user };
  },

  logout() {
    localStorage.removeItem(AUTH_KEYS.SESSION);
  },

  updatePreferences(userId, partialPrefs) {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;

    users[idx].preferences = {
      ...users[idx].preferences,
      ...partialPrefs,
    };
    this.saveUsers(users);
    return users[idx];
  },
};
