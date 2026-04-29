const dayName = (date) =>
  date.toLocaleDateString("en-US", { weekday: "long" });

export const buildWeeklyPlan = (tasks, availableHoursPerDay = 3) => {
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    return {
      date,
      dateLabel: date.toISOString().split("T")[0],
      day: dayName(date),
      plannedHours: 0,
      sessions: []
    };
  });

  const sorted = [...tasks].sort((a, b) => {
    const dueDiff = new Date(a.dueDate) - new Date(b.dueDate);
    if (dueDiff !== 0) return dueDiff;
    return b.priority - a.priority;
  });

  for (const task of sorted) {
    let remaining = task.estimatedHours;
    for (const day of days) {
      if (remaining <= 0) break;
      const free = availableHoursPerDay - day.plannedHours;
      if (free <= 0) continue;

      const block = Number(Math.min(remaining, free).toFixed(1));
      day.plannedHours += block;
      remaining = Number((remaining - block).toFixed(1));
      day.sessions.push({
        taskId: task._id,
        taskTitle: task.title,
        subjectName: task.subject?.name || "General",
        hours: block,
        dueDate: task.dueDate,
        priority: task.priority
      });
    }
  }

  return days;
};
