const DB_NAME = "food-diet-fine-tuner";
const DB_VERSION = 1;
const STORE_NAMES = ["foods", "entries", "dayNotes"];
const symptomNames = ["Pain", "Bloating", "Urgency", "Fatigue", "Nausea", "Diarrhea"];
const dayContextNames = ["Poor sleep", "High stress", "Medication change", "Travel day", "Flare day", "Feeling steady"];

const state = {
  foods: [],
  entries: [],
  dayNotes: [],
  view: "today",
  chartZoom: 1,
  calendarMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  selectedCalendarDay: todayKey(),
};

const elements = {
  addFoodDialog: document.querySelector("#addFoodDialog"),
  addFoodForm: document.querySelector("#addFoodForm"),
  addFoodName: document.querySelector("#addFoodName"),
  closeAddFoodButton: document.querySelector("#closeAddFoodButton"),
  closeMealButton: document.querySelector("#closeMealButton"),
  closeTrackerButton: document.querySelector("#closeTrackerButton"),
  eatButton: document.querySelector("#eatButton"),
  fastElapsed: document.querySelector("#fastElapsed"),
  fastHistory: document.querySelector("#fastHistory"),
  fastInfoCard: document.querySelector("#fastInfoCard"),
  fastStatus: document.querySelector("#fastStatus"),
  mealAddFoodButton: document.querySelector("#mealAddFoodButton"),
  mealDialog: document.querySelector("#mealDialog"),
  mealFoodChoices: document.querySelector("#mealFoodChoices"),
  mealForm: document.querySelector("#mealForm"),
  setupDialog: document.querySelector("#setupDialog"),
  setupForm: document.querySelector("#setupForm"),
  setupFoods: document.querySelector("#setupFoods"),
  calendarGrid: document.querySelector("#calendarGrid"),
  calendarMonthLabel: document.querySelector("#calendarMonthLabel"),
  calendarPanel: document.querySelector("#calendarPanel"),
  calendarToggleButton: document.querySelector("#calendarToggleButton"),
  chartPanel: document.querySelector("#chartPanel"),
  chartZoomInButton: document.querySelector("#chartZoomInButton"),
  chartZoomOutButton: document.querySelector("#chartZoomOutButton"),
  chartZoomValue: document.querySelector("#chartZoomValue"),
  chartToggleButton: document.querySelector("#chartToggleButton"),
  closeFoodListButton: document.querySelector("#closeFoodListButton"),
  closeWeedStreakButton: document.querySelector("#closeWeedStreakButton"),
  foodListAddButton: document.querySelector("#foodListAddButton"),
  foodListButton: document.querySelector("#foodListButton"),
  foodListDialog: document.querySelector("#foodListDialog"),
  homeAddFoodButton: document.querySelector("#homeAddFoodButton"),
  nextMonthButton: document.querySelector("#nextMonthButton"),
  previousMonthButton: document.querySelector("#previousMonthButton"),
  savedFoodList: document.querySelector("#savedFoodList"),
  selectedDayEntries: document.querySelector("#selectedDayEntries"),
  selectedDayLabel: document.querySelector("#selectedDayLabel"),
  startFastButton: document.querySelector("#startFastButton"),
  stopFastButton: document.querySelector("#stopFastButton"),
  trackerButton: document.querySelector("#trackerButton"),
  trackerChart: document.querySelector("#trackerChart"),
  trackerDialog: document.querySelector("#trackerDialog"),
  trackerManageFoodsButton: document.querySelector("#trackerManageFoodsButton"),
  weedConsumeButton: document.querySelector("#weedConsumeButton"),
  weedCurrentStreak: document.querySelector("#weedCurrentStreak"),
  weedGapNote: document.querySelector("#weedGapNote"),
  weedMeterFill: document.querySelector("#weedMeterFill"),
  weedMeterNote: document.querySelector("#weedMeterNote"),
  weedStreakButton: document.querySelector("#weedStreakButton"),
  weedStreakDialog: document.querySelector("#weedStreakDialog"),
  weedStreakRecords: document.querySelector("#weedStreakRecords"),
  weedStageCard: document.querySelector("#weedStageCard"),
  weedStatus: document.querySelector("#weedStatus"),
};

let db;
let fastTimer;

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.addEventListener("success", () => resolve(request.result));
    request.addEventListener("error", () => reject(request.error));
  });
}

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.addEventListener("complete", () => resolve());
    transaction.addEventListener("abort", () => reject(transaction.error));
    transaction.addEventListener("error", () => reject(transaction.error));
  });
}

async function openDatabase() {
  const request = indexedDB.open(DB_NAME, DB_VERSION);
  request.addEventListener("upgradeneeded", () => {
    const database = request.result;
    const foods = database.createObjectStore("foods", { keyPath: "id" });
    const entries = database.createObjectStore("entries", { keyPath: "id" });
    const notes = database.createObjectStore("dayNotes", { keyPath: "date" });
    foods.createIndex("name", "name", { unique: false });
    entries.createIndex("createdAt", "createdAt", { unique: false });
    notes.createIndex("updatedAt", "updatedAt", { unique: false });
  });
  db = await requestToPromise(request);
}

async function getAll(storeName) {
  return requestToPromise(db.transaction(storeName).objectStore(storeName).getAll());
}

async function saveRecord(storeName, record) {
  const transaction = db.transaction(storeName, "readwrite");
  transaction.objectStore(storeName).put(record);
  await transactionDone(transaction);
}

async function deleteRecord(storeName, key) {
  const transaction = db.transaction(storeName, "readwrite");
  transaction.objectStore(storeName).delete(key);
  await transactionDone(transaction);
}

async function replaceStore(storeName, records) {
  const transaction = db.transaction(storeName, "readwrite");
  const store = transaction.objectStore(storeName);
  store.clear();
  records.forEach((record) => store.put(record));
  await transactionDone(transaction);
}

function uid(prefix) {
  const id = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${id}`;
}

function todayKey(date = new Date()) {
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return offsetDate.toISOString().slice(0, 10);
}

function displayDay(dateKey) {
  return new Date(`${dateKey}T12:00:00`).toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function displayChartDay(dateKey) {
  return new Date(`${dateKey}T12:00:00`).toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

function displayTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function displayMonthDayTime(iso) {
  return new Date(iso).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function displayTimestamp(iso) {
  return new Date(iso).toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDuration(milliseconds) {
  const totalMinutes = Math.max(0, Math.round(milliseconds / 60000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours || days) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  return parts.join(" ");
}

function currentWeekLabels() {
  const today = new Date();
  const sunday = new Date(today);
  sunday.setDate(today.getDate() - today.getDay());
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(sunday);
    date.setDate(sunday.getDate() + index);
    return {
      day: date.toLocaleDateString([], { weekday: "short" }),
      date: date.toLocaleDateString([], { month: "short", day: "numeric" }),
    };
  });
}

function escapeText(text) {
  const span = document.createElement("span");
  span.textContent = text;
  return span.innerHTML;
}

function normalizeFoodNames(text) {
  const seen = new Set(state.foods.map((food) => food.name.trim().toLowerCase()));
  return text
    .split(/\r?\n|,/)
    .map((name) => name.trim())
    .filter((name) => name && !seen.has(name.toLowerCase()))
    .filter((name) => {
      seen.add(name.toLowerCase());
      return true;
    });
}

async function loadState() {
  const [foods, entries, dayNotes] = await Promise.all(STORE_NAMES.map(getAll));
  state.foods = foods.sort((a, b) => a.name.localeCompare(b.name));
  state.entries = entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  state.dayNotes = dayNotes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function entrySearchText(entry) {
  if (entry.type === "meal") {
    return `${entry.foodName} ${entry.details?.join(" ") || ""} ${entry.note || ""}`;
  }
  return `${entry.symptoms?.join(" ") || ""} ${entry.note || ""}`;
}

function dayNotesAsEvents() {
  return state.dayNotes
    .filter((note) => note.text?.trim() || note.tags?.length)
    .map((note) => ({
      id: `note-${note.date}`,
      type: "note",
      createdAt: note.updatedAt,
      date: note.date,
      note: note.text,
      tags: note.tags || [],
    }));
}

function renderEvents(target, events, emptyMessage) {
  target.innerHTML = "";
  if (!events.length) {
    target.innerHTML = `<li class="empty-state">${escapeText(emptyMessage)}</li>`;
    return;
  }

  target.innerHTML = events
    .map((entry) => {
      if (entry.type === "meal") {
        const mealDetails = entry.details?.join(", ") || entry.note || "";
        return `
          <li class="event">
            <div class="event-topline">
              <strong>${escapeText(entry.foodName)}</strong>
              <span class="event-badge">${displayTime(entry.createdAt)}</span>
            </div>
            ${mealDetails ? `<p>${escapeText(mealDetails)}</p>` : ""}
          </li>
        `;
      }

      if (entry.type === "symptom") {
        const symptoms = entry.symptoms.join(", ");
        return `
          <li class="event">
            <div class="event-topline">
              <strong>${escapeText(symptoms)}</strong>
              <span class="event-badge symptom">${entry.severity} / 5 at ${displayTime(entry.createdAt)}</span>
            </div>
            ${entry.note ? `<p>${escapeText(entry.note)}</p>` : ""}
          </li>
        `;
      }

      return `
        <li class="event">
          <div class="event-topline">
            <strong>${displayDay(entry.date)} context</strong>
            <span class="event-badge note">Day context</span>
          </div>
          <p>${escapeText(entry.tags?.join(", ") || entry.note)}</p>
        </li>
      `;
    })
    .join("");
}

function renderFoods() {
  elements.foodCount.textContent = `${state.foods.length} saved`;
  elements.foodList.innerHTML = state.foods
    .map((food) => `
      <li class="food-row">
        <div>
          <strong>${escapeText(food.name)}</strong>
          <small>${food.status === "eliminated" ? "Currently eliminated" : "Available to log"}</small>
        </div>
        <button
          class="status-toggle ${food.status === "eliminated" ? "is-eliminated" : ""}"
          data-food-id="${food.id}"
          type="button"
        >
          ${food.status === "eliminated" ? "Re-test" : "Eliminate"}
        </button>
      </li>
    `)
    .join("");
}

function renderMealChoices() {
  elements.mealFoodChoices.innerHTML = state.foods
    .map((food) => `
      <div class="meal-option">
        <button class="track-food-button" data-track-food-id="${food.id}" type="button">
          ${escapeText(food.name)}${food.status === "eliminated" ? " - re-test" : ""}
        </button>
        <button class="delete-entry delete-food" data-picker-food-id="${food.id}" type="button" aria-label="Delete ${escapeText(food.name)} from food choices">
          Delete
        </button>
      </div>
    `)
    .join("");
}

function renderToday() {
  const key = todayKey();
  const todayEntries = state.entries.filter((entry) => todayKey(new Date(entry.createdAt)) === key);
  const mealCount = todayEntries.filter((entry) => entry.type === "meal").length;
  const symptomCount = todayEntries.filter((entry) => entry.type === "symptom").length;
  const note = state.dayNotes.find((dayNote) => dayNote.date === key);

  elements.dayNoteDate.textContent = displayDay(key);
  elements.dayContextChoices.querySelectorAll("input").forEach((input) => {
    input.checked = Boolean(note?.tags?.includes(input.value));
  });
  elements.todayCount.textContent = `${mealCount} food ${mealCount === 1 ? "log" : "logs"}, ${symptomCount} symptoms`;
  elements.todaySummary.textContent = mealCount
    ? `${mealCount} food ${mealCount === 1 ? "log" : "logs"} recorded today.`
    : "Tap the green button whenever you eat.";
  renderEvents(elements.todayEvents, todayEntries, "No foods or symptoms logged today yet.");
}

function renderHistory() {
  const type = elements.historyType.value;
  const events = [...state.entries, ...dayNotesAsEvents()]
    .filter((entry) => type === "all" || entry.type === type)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  renderEvents(elements.historyEvents, events, "No history matches that filter.");
}

function render() {
  renderMealChoices();
  renderSavedFoodList();
  renderFastPanel();
  renderWeedMeter();
  renderTracker();
}

function renderSavedFoodList() {
  elements.savedFoodList.innerHTML = state.foods.length
    ? state.foods
        .map(
          (food) => `
            <li class="tracker-entry">
              <strong>${escapeText(food.name)}</strong>
              <button class="delete-entry delete-food" data-saved-food-id="${food.id}" type="button" aria-label="Delete ${escapeText(food.name)} from food list">
                Delete
              </button>
            </li>
          `,
        )
        .join("")
    : '<li class="empty-state">No saved foods yet.</li>';
}

function foodEntries() {
  const logs = state.entries.filter((entry) => entry.type === "meal" || entry.type === "track");
  if (!new URLSearchParams(location.search).has("previewSaturday")) {
    return logs;
  }
  return [
    ...logs,
    {
      id: "preview-saturday-yogurt",
      type: "track",
      foodName: "yogurt",
      createdAt: "2026-05-23T08:18:00-04:00",
    },
    {
      id: "preview-saturday-eggs",
      type: "track",
      foodName: "eggs",
      createdAt: "2026-05-23T09:02:00-04:00",
    },
    {
      id: "preview-saturday-walnuts",
      type: "track",
      foodName: "walnuts",
      createdAt: "2026-05-23T13:11:00-04:00",
    },
  ];
}

function activeFast() {
  return state.entries.find((entry) => entry.type === "fast" && entry.status === "active");
}

function completedFasts() {
  return state.entries.filter((entry) => entry.type === "fast" && entry.status === "completed" && entry.endedAt);
}

function fastingInfoForDuration(milliseconds) {
  const hours = milliseconds / 3600000;
  if (hours < 4) {
    return {
      title: "Fed state",
      text: "Your body is mostly using recent food energy. Insulin is typically higher after eating, and fasting adaptations are just beginning.",
    };
  }
  if (hours < 12) {
    return {
      title: "Between meals",
      text: "Your body may start leaning more on stored glycogen between meals. Hunger can rise and fall in waves.",
    };
  }
  if (hours < 18) {
    return {
      title: "Glycogen shifting",
      text: "Liver glycogen may be trending lower, so fat use can begin increasing. Hydration and electrolytes can matter more here.",
    };
  }
  if (hours < 24) {
    return {
      title: "Fat use rising",
      text: "Fat-burning and ketone production may be increasing. Autophagy-related cleanup may be starting to rise, but timing varies by person.",
    };
  }
  if (hours < 36) {
    return {
      title: "Autophagy may be increasing",
      text: "Cellular recycling signals may be more active during longer fasts. This is not a guaranteed switch, and Crohn's symptoms or medications can change what is safe.",
    };
  }
  return {
    title: "Extended fast",
    text: "This is a longer fast. Autophagy and ketones may be higher, but extended fasting can carry risks. Consider medical guidance, especially with Crohn's.",
  };
}

function cannabisEntries() {
  return state.entries.filter((entry) => entry.type === "cannabis");
}

function todayCannabisEntries() {
  const key = todayKey();
  return cannabisEntries().filter((entry) => todayKey(new Date(entry.createdAt)) === key);
}

function cannabisGaps(entries) {
  const sorted = entries.slice().sort((left, right) => left.createdAt.localeCompare(right.createdAt));
  return sorted
    .slice(1)
    .map((entry, index) => ({
      startedAt: sorted[index].createdAt,
      endedAt: entry.createdAt,
      duration: new Date(entry.createdAt) - new Date(sorted[index].createdAt),
    }))
    .sort((left, right) => right.duration - left.duration);
}

const cannabisDailyGuide = [
  { title: "Not too bad", points: ["Cravings may come and go.", "Use the early motivation while it is here.", "Notice sleep and appetite without judging them."] },
  { title: "Settling in", points: ["The change is becoming real.", "Keep the streak simple today.", "A short walk, shower, or meal can help reset cravings."] },
  { title: "First checkpoint", points: ["You have real evidence that you can pause.", "Sleep may already feel different.", "Expect a craving wave, then let it pass."] },
  { title: "The slog begins", points: ["Irritability can rise here.", "Socializing may feel less rewarding.", "Do one useful thing before asking whether the streak is worth it."] },
  { title: "Low-motivation day", points: ["Motivation can feel flatter today.", "Keep the bar low and protect the streak.", "Food, water, and sleep matter more than intensity."] },
  { title: "Libido dip watch", points: ["A temporary libido drop can happen around here.", "Do not over-read it as permanent.", "Your body is recalibrating."] },
  { title: "One week", points: ["A full week is a real milestone.", "Cravings can argue convincingly now.", "Confidence grows when you keep promises through discomfort."] },
  { title: "Second wind check", points: ["Sleep may still be messy.", "Irritability can come in bursts.", "Look for one sober thing that feels even slightly easier."] },
  { title: "Doubt day", points: ["You may think weed was not causing that many problems.", "Check your actual notes before trusting the craving story.", "Stay curious rather than dramatic."] },
  { title: "End of the hardest stretch", points: ["The slog may still be present, but you are through ten days.", "Energy can start flickering back.", "Keep the next goal small."] },
  { title: "Glimmers starting", points: ["Natural enjoyment may show up in small flashes.", "Sleep can begin improving.", "A flat day does not mean failure."] },
  { title: "Energy waves", points: ["Energy may come and go.", "Use the better moments without chasing them.", "Rest when the low wave arrives."] },
  { title: "Relearning reward", points: ["Small things can start feeling more rewarding.", "Music, food, movement, or conversation may hit differently.", "Let your brain practice sober pleasure."] },
  { title: "Two weeks", points: ["Two weeks is a strong signal.", "Cravings may still surprise you.", "Compare today with day four, not with perfection."] },
  { title: "Flat but forward", points: ["Some days feel flat here.", "Flat is still progress.", "Keep routines boring and reliable."] },
  { title: "Confidence from evidence", points: ["Confidence is starting to come from real experience.", "You have proof you can handle urges.", "Notice what triggers are getting easier."] },
  { title: "Social recalibration", points: ["Socializing can still feel odd.", "Do not force a personality test today.", "Practice one normal sober interaction."] },
  { title: "Sleep repair", points: ["Sleep may become more predictable.", "Dreams can feel vivid.", "Protect your bedtime like part of the streak."] },
  { title: "Enjoyment returns unevenly", points: ["Some moments feel great, others feel dull.", "That unevenness is normal.", "Track what felt genuinely good today."] },
  { title: "Almost three weeks", points: ["The streak is becoming part of your identity.", "Old habits may make one more sales pitch.", "Name the craving without obeying it."] },
  { title: "Three-week mark", points: ["You are entering the identity phase.", "Ask what you actually enjoy without weed.", "Try one hobby, date, or social plan sober."] },
  { title: "Identity phase", points: ["The question becomes less physical and more personal.", "Who are you without the automatic shortcut?", "Answer with actions, not pressure."] },
  { title: "Sober relaxing", points: ["Relaxing sober is a skill.", "Try a low-stimulation reset.", "Do not expect the old feeling; look for a new one."] },
  { title: "Dating and confidence", points: ["Confidence may feel more earned now.", "Dating or flirting sober can feel exposed.", "That exposure is practice."] },
  { title: "Hobby check", points: ["Hobbies can start feeling more natural.", "Give them more than five minutes.", "Enjoyment may be quieter but cleaner."] },
  { title: "Trigger map", points: ["You probably know some triggers now.", "Boredom, stress, and loneliness each need different plans.", "Write down the one that showed up today."] },
  { title: "Four-week approach", points: ["You are close to a month.", "The streak has weight now.", "Do not let a random urge negotiate with the whole month."] },
  { title: "Four weeks", points: ["A month is within reach or already here.", "Psychological habits can linger.", "Keep making sober life more convenient."] },
  { title: "Less withdrawal, more choice", points: ["Physical withdrawal is often lighter now.", "Choices become clearer.", "Use that clarity to design your environment."] },
  { title: "Natural mood check", points: ["Baseline mood may still move around.", "You are seeing more of your real patterns.", "That information is useful."] },
  { title: "Sharper moments", points: ["You may notice sharper thinking.", "Capture one benefit you do not want to lose.", "Let that benefit compete with cravings."] },
  { title: "Social normalizing", points: ["Sober social time can feel more natural.", "Small wins count.", "Do not compare yourself to your high version."] },
  { title: "Stress test", points: ["Stress may ask for the old tool.", "Pause before reacting.", "Use a replacement before deciding anything."] },
  { title: "Emotional steadiness", points: ["Emotions can feel more available.", "That can be uncomfortable and healthy.", "Let feelings pass through without turning them into commands."] },
  { title: "Five weeks", points: ["Five weeks is durable progress.", "Your identity is getting more room.", "Do something that confirms the person you are becoming."] },
  { title: "Routine over intensity", points: ["The streak is maintained by routine now.", "Keep meals, sleep, and movement steady.", "Boring support beats heroic willpower."] },
  { title: "Craving surprise", points: ["A random craving can still appear.", "Surprise does not mean setback.", "Treat it like weather."] },
  { title: "Real enjoyment", points: ["Enjoyment may feel more authentic.", "Notice what you actually want to repeat.", "Let sober rewards accumulate."] },
  { title: "Almost six weeks", points: ["You are nearing the end of the identity phase.", "Questions may remain, but you have lived answers.", "Keep going one ordinary day at a time."] },
  { title: "Six weeks", points: ["Six weeks is a serious reset point.", "You may feel less pulled by old rituals.", "Protect the progress without getting rigid."] },
  { title: "Reset deepens", points: ["Baseline mood may stabilize more.", "Sleep can be more predictable.", "Cravings can still appear, but less often."] },
  { title: "Clearer patterns", points: ["Patterns are easier to see now.", "Notice stress, dating, appetite, and sleep together.", "The tracker becomes more powerful with time."] },
  { title: "Unexpected urge watch", points: ["An unexpected urge can still hit.", "It is a moment, not a prophecy.", "Wait it out before making a decision."] },
  { title: "Emotional clarity", points: ["Many people feel more emotionally stable here.", "Stability can feel quiet.", "Quiet is not the same as boring."] },
  { title: "Sharper baseline", points: ["Thinking may feel sharper.", "Use the clarity for one practical decision.", "Keep the streak connected to real benefits."] },
  { title: "Confidence maintenance", points: ["Confidence now comes from repeated proof.", "Do not gamble the proof casually.", "Celebrate without needing to escape."] },
  { title: "Two-month approach", points: ["You are approaching the reset window.", "Cravings may be less frequent.", "Keep your replacement routines close."] },
  { title: "Reset window", points: ["Mood and sleep may feel more predictable.", "The streak can feel normal now.", "Normal is a win."] },
  { title: "Longer view", points: ["You can compare weeks now, not just days.", "Look for what got easier.", "Let the evidence guide you."] },
  { title: "Stability practice", points: ["Stability needs practice too.", "Do one thing that supports tomorrow.", "Your future self benefits from boring consistency."] },
  { title: "Craving distance", points: ["Cravings may feel farther away.", "If one appears, it does not erase progress.", "Distance is built by repeated no's."] },
  { title: "Sober identity", points: ["Sober routines can feel more like yours.", "You do not need a dramatic explanation.", "Just keep living the evidence."] },
  { title: "Reward system repair", points: ["Natural rewards keep strengthening.", "Notice subtle satisfaction.", "Subtle can become enough."] },
  { title: "Month-two marker", points: ["You are deep into the reset phase.", "Sleep and mood may be steadier.", "Keep tracking so patterns stay visible."] },
  { title: "Resilience check", points: ["Stress may still test the streak.", "Your response options are broader now.", "Use the option that protects your momentum."] },
  { title: "Sharper and steadier", points: ["Many people feel clearer here.", "Trust the steady gains.", "Do not require every day to feel amazing."] },
  { title: "Social confidence", points: ["Social confidence may be more grounded.", "Less performance, more presence.", "That is real progress."] },
  { title: "Trigger confidence", points: ["Triggers may feel more manageable.", "You know more about your own patterns.", "Use that knowledge early."] },
  { title: "Approaching three months", points: ["You are nearing a major reset window.", "Cravings can still pop up unexpectedly.", "Have a plan for surprise, not just struggle."] },
  { title: "Two-month checkpoint", points: ["This is a meaningful long streak.", "Baseline mood may be much more stable.", "Keep the almanac as proof of what you built."] },
  { title: "Steady reset", points: ["The reset is still deepening.", "Cravings may be less loud but can still be sneaky.", "Keep your reasons close and visible."] },
  { title: "Quiet confidence", points: ["Confidence may feel less dramatic now.", "Quiet confidence still counts.", "Notice one way life is easier than it was."] },
  { title: "Routine protection", points: ["The streak is protected by routine.", "Keep sleep, food, and plans simple.", "Make the healthy choice the easy choice."] },
  { title: "Emotional range", points: ["Your emotional range may feel wider.", "That can feel raw and honest.", "Let feelings be information, not emergencies."] },
  { title: "Unexpected craving drill", points: ["A craving may show up when things are going well.", "That does not mean you secretly want to go back.", "Pause, move, and let the urge lose heat."] },
  { title: "Sharper decisions", points: ["Clearer thinking can lead to better decisions.", "Use that sharpness gently.", "Pick one practical win today."] },
  { title: "Sober boredom", points: ["Boredom can still be a trigger.", "Boredom is not danger.", "Try curiosity before escape."] },
  { title: "Relationships check", points: ["Relationships may feel more direct now.", "You may notice who energizes you and who drains you.", "That information is useful."] },
  { title: "Repair momentum", points: ["Your reward system is still repairing.", "Small pleasures may feel more available.", "Do not dismiss quiet satisfaction."] },
  { title: "Ten-week energy", points: ["Energy may feel more reliable.", "Some days will still be off.", "Reliability is built across many normal days."] },
  { title: "Trigger confidence", points: ["You have survived many urges already.", "Use that evidence today.", "A trigger is a prompt to use your plan."] },
  { title: "Sleep trust", points: ["Sleep may feel easier to trust.", "Protect it from screens, stress, and late-night bargaining.", "Good sleep is part of the streak."] },
  { title: "Social ease", points: ["Sober socializing can feel less forced.", "You may be more present than you realize.", "Let connection be enough."] },
  { title: "Motivation without THC", points: ["Motivation may come from values now.", "That kind of motivation is steadier.", "Do one thing that matches who you want to be."] },
  { title: "Identity settling", points: ["Your sober identity may feel less like a project.", "It can simply be how you live.", "That ordinary feeling is progress."] },
  { title: "Craving memory", points: ["Cravings may become more like memories than commands.", "Still respect them.", "Stay alert without being afraid."] },
  { title: "Mood baseline", points: ["Baseline mood may be easier to read.", "You can see patterns with less fog.", "Use the tracker to connect mood, food, sleep, and use."] },
  { title: "Healthy pride", points: ["Pride can be healthy here.", "You built this streak through repeated choices.", "Let pride support you, not pressure you."] },
  { title: "Almost eleven weeks", points: ["You are approaching another major marker.", "Protect the streak from casual testing.", "You do not need to prove control by risking it."] },
  { title: "Eleven-week checkpoint", points: ["The streak has history now.", "Your almanac is becoming real evidence.", "Notice the longest gap you have built."] },
  { title: "Future self", points: ["Think about the person who wakes up tomorrow.", "Make one choice that helps them.", "Long streaks are built through small favors to future you."] },
  { title: "Reset perspective", points: ["You may be far enough out to compare clearly.", "What improved, what stayed hard, what surprised you?", "That perspective is valuable."] },
  { title: "Craving rarity", points: ["Cravings may be less frequent.", "A rare craving can feel dramatic because it is rare.", "Treat it calmly and keep moving."] },
  { title: "Sober reward", points: ["Reward may feel more connected to real life.", "Enjoyment can be quieter but more stable.", "Let that count."] },
  { title: "Stress without shortcut", points: ["Stress can still make the old shortcut appealing.", "Use the skills you have practiced.", "You are not starting from day one."] },
  { title: "Trust the evidence", points: ["You have weeks of evidence now.", "Trust the pattern more than the impulse.", "The streak is data."] },
  { title: "Almost three months", points: ["You are close to the three-month reset.", "Stay steady through the finish line feeling.", "Milestones are markers, not permission slips."] },
  { title: "Three-month approach", points: ["The reset window is right in front of you.", "Cravings can still appear unexpectedly.", "Your plan still matters."] },
  { title: "Final reset day", points: ["You are one day from the three-month marker.", "Let the progress feel real.", "Keep tomorrow protected from celebration drift."] },
  { title: "Three-month reset", points: ["Three months is a major reset marker.", "Mood, sleep, and clarity may be much steadier.", "Use the almanac as proof of what you built."] },
];

function cannabisStageForDuration(milliseconds) {
  const interval = Math.max(1, Math.floor(milliseconds / 43200000) + 1);
  const day = Math.ceil(interval / 2);
  const half = interval % 2 === 1 ? "first 12h" : "second 12h";
  const dailyGuide = cannabisDailyGuide[day - 1];
  if (dailyGuide) {
    return {
      label: `Day ${day}, ${half}: ${dailyGuide.title}`,
      points: cannabisHalfDayPoints(day, interval, dailyGuide.points),
    };
  }
  return {
    label: `Day ${day}, ${half}: Long-term streak`,
    points: ["Past two months, the app keeps tracking your streak and gaps.", "Watch triggers, sleep, libido, mood, and appetite as your long-term baseline becomes clearer."],
  };
}

function cannabisHalfDayPoints(day, interval, dailyPoints) {
  const halfIndex = interval % 2 === 1 ? 0 : 1;
  const phasePoint = dailyPoints[halfIndex] || dailyPoints[0];
  const secondaryPoint = dailyPoints[halfIndex + 1] || dailyPoints[dailyPoints.length - 1];
  return [phasePoint, cannabisWithdrawalFocus(day, halfIndex), secondaryPoint];
}

function cannabisWithdrawalFocus(day, halfIndex) {
  if (day <= 3) {
    return halfIndex
      ? "Early withdrawal can show up as sleep changes, appetite weirdness, restlessness, or irritability."
      : "Cravings may come in waves; a wave is a body signal, not a command.";
  }
  if (day <= 10) {
    return halfIndex
      ? "Libido can temporarily dip or feel inconsistent during this stretch; that does not mean it is permanent."
      : "This is often the peak withdrawal zone: sleep, mood, appetite, and motivation may feel rough.";
  }
  if (day <= 21) {
    return halfIndex
      ? "The DMN is the brain's mind-wandering/self-talk network; you may notice more sober reflection or rumination."
      : "Sleep and appetite may begin normalizing, though vivid dreams or flat mood can still happen.";
  }
  if (day <= 42) {
    return halfIndex
      ? "DMN-style self-talk can become identity work here: who you are, what you enjoy, and how you relax without THC."
      : "Social confidence, libido, and motivation may return unevenly; look for trends, not one perfect day.";
  }
  if (day <= 60) {
    return halfIndex
      ? "By this phase, many people notice steadier mood and clearer thinking, while surprise cravings can still appear."
      : "Use the streak as data: sleep, sex drive, focus, appetite, and mood may show your new baseline.";
  }
  return "Longer streaks are about maintenance: triggers can still appear, but they often lose intensity with repetition.";
}

function weeklyTrackerEntries() {
  return [
    ...foodEntries().map((entry) => ({
      ...entry,
      chartType: "food",
      chartDayAt: entry.createdAt,
      chartLabel: entry.foodName,
      chartTime: displayTimestamp(entry.createdAt),
    })),
    ...completedFasts().map((entry) => ({
      ...entry,
      chartType: "fast",
      chartDayAt: entry.endedAt,
      chartLabel: "Fasting",
      chartTime: `${formatDuration(new Date(entry.endedAt) - new Date(entry.startedAt || entry.createdAt))} ended ${displayTimestamp(entry.endedAt)}`,
    })),
    ...cannabisEntries().map((entry) => ({
      ...entry,
      chartType: "cannabis",
      chartDayAt: entry.createdAt,
      chartLabel: "Weed meter",
      chartTime: displayTimestamp(entry.createdAt),
    })),
  ].sort((left, right) => right.chartDayAt.localeCompare(left.chartDayAt));
}

function renderWeedMeter() {
  const allEntries = cannabisEntries().sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  const todayCount = todayCannabisEntries().length;
  const meterLevel = Math.min(7, todayCount);
  const fill = (meterLevel / 7) * 100;
  const levelColors = ["#4f9a3a", "#66a63d", "#86b544", "#b7bd38", "#f2b230", "#f28c28", "#e2502d", "#d71920"];
  const lastEntry = allEntries[0];
  const previousEntry = allEntries[1];
  elements.weedMeterFill.style.height = `${fill}%`;
  elements.weedMeterFill.style.setProperty("--weed-fill-color", levelColors[meterLevel]);
  elements.weedStatus.textContent = `${meterLevel} / 7`;
  elements.weedMeterNote.textContent = lastEntry
    ? `Since last: ${formatDuration(new Date() - new Date(lastEntry.createdAt))}`
    : "Since last: no logs yet";
  elements.weedGapNote.textContent = previousEntry
    ? `Last gap: ${formatDuration(new Date(lastEntry.createdAt) - new Date(previousEntry.createdAt))}`
    : "Last gap appears after two logs.";
  elements.weedCurrentStreak.textContent = allEntries.length
    ? `Current streak: ${formatDuration(new Date() - new Date(allEntries[0].createdAt))}`
    : "Current streak: no consume logs yet";
  if (allEntries.length) {
    const stage = cannabisStageForDuration(new Date() - new Date(allEntries[0].createdAt));
    elements.weedStageCard.innerHTML = `
      <strong>${escapeText(stage.label)}</strong>
      <ul>
        ${stage.points.map((point) => `<li>${escapeText(point)}</li>`).join("")}
      </ul>
    `;
  } else {
    elements.weedStageCard.innerHTML = `
      <strong>No streak stage yet</strong>
      <p>Tap consume once to start tracking time between uses.</p>
    `;
  }
  renderWeedStreakRecords();
}

function renderWeedStreakRecords() {
  const longestGaps = cannabisGaps(cannabisEntries()).slice(0, 20);
  elements.weedStreakRecords.innerHTML = longestGaps.length
    ? longestGaps
        .map(
          (gap) => `
            <li class="tracker-entry streak-entry">
              <strong>${formatDuration(gap.duration)}</strong>
              <span class="tracker-entry-meta">
                <time datetime="${gap.endedAt}">${displayMonthDayTime(gap.startedAt)} to ${displayMonthDayTime(gap.endedAt)} - ${escapeText(cannabisStageForDuration(gap.duration).label)}</time>
              </span>
            </li>
          `,
        )
        .join("")
    : '<li class="empty-state">Longest streak records will appear after a few consume logs.</li>';
}

function renderFastPanel() {
  const currentFast = activeFast();
  const lastFast = completedFasts().sort((left, right) => right.endedAt.localeCompare(left.endedAt))[0];

  if (currentFast) {
    const startedAt = currentFast.startedAt || currentFast.createdAt;
    const elapsed = new Date() - new Date(startedAt);
    const info = fastingInfoForDuration(elapsed);
    elements.fastStatus.textContent = "Fasting now";
    elements.fastElapsed.textContent = `${formatDuration(elapsed)} so far, started ${displayMonthDayTime(startedAt)}`;
    elements.fastInfoCard.innerHTML = `
      <strong>${escapeText(info.title)}</strong>
      <p>${escapeText(info.text)}</p>
    `;
    elements.startFastButton.disabled = true;
    elements.stopFastButton.disabled = false;
  } else {
    elements.fastStatus.textContent = "Not fasting";
    elements.fastElapsed.textContent = "Start a fast when you begin.";
    elements.fastInfoCard.innerHTML = `
      <strong>Not fasting yet</strong>
      <p>Start a fast to see what may be happening over time.</p>
    `;
    elements.startFastButton.disabled = false;
    elements.stopFastButton.disabled = true;
  }

  elements.fastHistory.innerHTML = lastFast
    ? `
      <li>
        <span>Last fast</span>
        <strong>${formatDuration(new Date(lastFast.endedAt) - new Date(lastFast.startedAt || lastFast.createdAt))}</strong>
        <span>Ended ${displayTimestamp(lastFast.endedAt)}</span>
      </li>
    `
    : '<li class="empty-fast">No completed fasts yet.</li>';
}

function renderTracker() {
  const logs = weeklyTrackerEntries();
  renderTrackerChart(logs);
  renderCalendar(logs);
}

function renderTrackCard(entry) {
  return `
    <li class="tracker-entry">
      <strong>${escapeText(entry.foodName)}</strong>
      <span class="tracker-entry-meta">
        <time datetime="${entry.createdAt}">${displayTimestamp(entry.createdAt)}</time>
        <button class="delete-entry" data-entry-id="${entry.id}" type="button" aria-label="Delete ${escapeText(entry.foodName)} log">x</button>
      </span>
    </li>
  `;
}

function renderFastCard(entry) {
  return `
    <li class="tracker-entry fast-entry">
      <strong>Fasting</strong>
      <span class="tracker-entry-meta">
        <time datetime="${entry.chartDayAt}">${escapeText(entry.chartTime)}</time>
        <button class="delete-entry" data-entry-id="${entry.id}" type="button" aria-label="Delete fasting log">x</button>
      </span>
    </li>
  `;
}

function renderCannabisCard(entry) {
  return `
    <li class="tracker-entry weed-entry">
      <strong>Weed meter</strong>
      <span class="tracker-entry-meta">
        <time datetime="${entry.chartDayAt}">${escapeText(entry.chartTime)}</time>
        <button class="delete-entry" data-entry-id="${entry.id}" type="button" aria-label="Delete weed meter log">x</button>
      </span>
    </li>
  `;
}

function renderTrackerChart(logs) {
  elements.chartZoomValue.textContent = `${Math.round(state.chartZoom * 100)}%`;
  if (!logs.length) {
    elements.trackerChart.innerHTML = '<p class="chart-summary">Log foods or completed fasts to start the chart.</p>';
    return;
  }

  const days = currentWeekLabels();
  const rowsByLabel = [...new Set(logs.map((entry) => entry.chartLabel))].sort((left, right) => {
    if (left === "Fasting") return 1;
    if (right === "Fasting") return -1;
    if (left === "Weed meter") return 1;
    if (right === "Weed meter") return -1;
    return left.localeCompare(right);
  });
  const grouped = new Map();
  [...logs]
    .sort((left, right) => left.chartDayAt.localeCompare(right.chartDayAt))
    .forEach((entry) => {
      const key = `${entry.chartLabel}::${new Date(entry.chartDayAt).getDay()}`;
      const entries = grouped.get(key) || [];
      entries.push(entry);
      grouped.set(key, entries);
    });
  const rows = rowsByLabel
    .map((label) =>
      days
        .map(({ day }, dayIndex) => {
          const entries = grouped.get(`${label}::${dayIndex}`) || [];
          const cards = entries
            .map(
              (entry) => `
                <article class="weekday-food ${entry.chartType === "fast" ? "weekday-fast" : ""} ${entry.chartType === "cannabis" ? "weekday-weed" : ""}">
                  <strong>${escapeText(entry.chartLabel)}</strong>
                  <time datetime="${entry.chartDayAt}">${escapeText(entry.chartTime)}</time>
                </article>
              `,
            )
            .join("");
          return `
            <section class="weekday-cell ${entries.length ? "" : "is-empty"}" aria-label="${day} ${escapeText(label)} tracker entries">
              ${cards || '<span class="empty-column"> </span>'}
            </section>
          `;
        })
        .join(""),
    )
    .join("");
  const labels = days
    .map(
      ({ day, date }) => `
        <div class="weekday-label">
          <span>${day}</span>
          <small>${date}</small>
        </div>
      `,
    )
    .join("");

  elements.trackerChart.innerHTML = `
    <div class="weekly-columns" style="--chart-zoom: ${state.chartZoom}" role="img" aria-label="Weekly food log chart with matching foods aligned by weekday">
      <div class="weekly-matrix">
        ${rows}
        ${labels}
      </div>
    </div>
  `;
}

function changeChartZoom(direction) {
  const nextZoom = direction === "in" ? state.chartZoom + 0.18 : state.chartZoom - 0.18;
  state.chartZoom = Math.min(1.9, Math.max(0.32, Number(nextZoom.toFixed(2))));
  renderTrackerChart(weeklyTrackerEntries());
}

function renderCalendar(logs) {
  const month = state.calendarMonth;
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const gridStart = new Date(first);
  gridStart.setDate(first.getDate() - first.getDay());
  const trackCounts = new Map();
  logs.forEach((entry) => {
    const key = todayKey(new Date(entry.chartDayAt || entry.createdAt));
    trackCounts.set(key, (trackCounts.get(key) || 0) + 1);
  });

  elements.calendarMonthLabel.textContent = month.toLocaleDateString([], { month: "long", year: "numeric" });
  elements.calendarGrid.innerHTML = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    const key = todayKey(date);
    const count = trackCounts.get(key) || 0;
    return `
      <button
        class="calendar-date ${date.getMonth() !== month.getMonth() ? "is-outside" : ""} ${key === state.selectedCalendarDay ? "is-selected" : ""}"
        data-calendar-day="${key}"
        type="button"
        aria-label="${displayDay(key)}${count ? `, ${count} tracker entries` : ""}"
      >
        <span>${date.getDate()}</span>
        ${count ? `<span class="calendar-count">${count}</span>` : ""}
      </button>
    `;
  }).join("");
  renderSelectedCalendarDay(logs);
}

function renderSelectedCalendarDay(logs) {
  const selectedLogs = logs.filter((entry) => todayKey(new Date(entry.chartDayAt || entry.createdAt)) === state.selectedCalendarDay);
  elements.selectedDayLabel.textContent = displayDay(state.selectedCalendarDay);
  elements.selectedDayEntries.innerHTML = selectedLogs.length
    ? selectedLogs
        .map((entry) => {
          if (entry.chartType === "fast") return renderFastCard(entry);
          if (entry.chartType === "cannabis") return renderCannabisCard(entry);
          return renderTrackCard(entry);
        })
        .join("")
    : '<li class="empty-state">No tracker entries for this day.</li>';
}

function renderSymptoms() {
  elements.symptomChoices.innerHTML = symptomNames
    .map((symptom) => `
      <label class="chip">
        <input type="checkbox" name="symptoms" value="${symptom}" />
        <span>${symptom}</span>
      </label>
    `)
    .join("");
  elements.symptomTimeLabel.textContent = displayTime(new Date().toISOString());
}

async function addFoods(names) {
  await Promise.all(
    names.map((name) =>
      saveRecord("foods", {
        id: uid("food"),
        name,
        status: "active",
        createdAt: new Date().toISOString(),
      }),
    ),
  );
  await loadState();
  render();
}

async function handleSetup(event) {
  event.preventDefault();
  const names = normalizeFoodNames(elements.setupFoods.value);
  if (!names.length) {
    elements.setupFoods.focus();
    return;
  }
  await addFoods(names);
  elements.setupDialog.close();
}

async function handleAddFood(event) {
  event.preventDefault();
  const names = normalizeFoodNames(elements.addFoodName.value);
  if (!names.length) {
    elements.addFoodName.select();
    return;
  }
  await addFoods(names);
  elements.addFoodForm.reset();
  elements.addFoodDialog.close();
}

async function toggleFoodStatus(event) {
  const button = event.target.closest("[data-food-id]");
  if (!button) return;
  const food = state.foods.find((item) => item.id === button.dataset.foodId);
  food.status = food.status === "eliminated" ? "active" : "eliminated";
  food.updatedAt = new Date().toISOString();
  await saveRecord("foods", food);
  await loadState();
  render();
}

async function saveFoodTrack(foodId) {
  const food = state.foods.find((item) => item.id === foodId);
  if (!food) return;

  await saveRecord("entries", {
    id: uid("track"),
    type: "track",
    foodId: food.id,
    foodName: food.name,
    createdAt: new Date().toISOString(),
  });
  elements.mealForm.reset();
  elements.mealDialog.close();
  await loadState();
  render();
}

async function startFast() {
  if (activeFast()) return;
  const now = new Date().toISOString();
  await saveRecord("entries", {
    id: uid("fast"),
    type: "fast",
    status: "active",
    startedAt: now,
    createdAt: now,
  });
  await loadState();
  render();
}

async function stopFast() {
  const currentFast = activeFast();
  if (!currentFast) return;
  const endedAt = new Date().toISOString();
  currentFast.status = "completed";
  currentFast.endedAt = endedAt;
  currentFast.updatedAt = endedAt;
  currentFast.durationMinutes = Math.max(0, Math.round((new Date(endedAt) - new Date(currentFast.startedAt || currentFast.createdAt)) / 60000));
  await saveRecord("entries", currentFast);
  await loadState();
  render();
}

async function recordCannabisUse() {
  const now = new Date().toISOString();
  await saveRecord("entries", {
    id: uid("cannabis"),
    type: "cannabis",
    createdAt: now,
  });
  await loadState();
  render();
}

async function handlePickerAction(event) {
  const trackButton = event.target.closest("[data-track-food-id]");
  if (trackButton) {
    await saveFoodTrack(trackButton.dataset.trackFoodId);
    return;
  }

  const deleteButton = event.target.closest("[data-picker-food-id]");
  if (!deleteButton) return;
  await deleteRecord("foods", deleteButton.dataset.pickerFoodId);
  await loadState();
  render();
}

async function handleTrackerDelete(event) {
  const button = event.target.closest("[data-entry-id]");
  if (!button) return;
  await deleteRecord("entries", button.dataset.entryId);
  await loadState();
  render();
}

function selectCalendarDay(event) {
  const button = event.target.closest("[data-calendar-day]");
  if (!button) return;
  state.selectedCalendarDay = button.dataset.calendarDay;
  const selected = new Date(`${state.selectedCalendarDay}T12:00:00`);
  state.calendarMonth = new Date(selected.getFullYear(), selected.getMonth(), 1);
  renderCalendar(weeklyTrackerEntries());
}

function shiftCalendarMonth(delta) {
  state.calendarMonth = new Date(state.calendarMonth.getFullYear(), state.calendarMonth.getMonth() + delta, 1);
  state.selectedCalendarDay = todayKey(state.calendarMonth);
  renderCalendar(weeklyTrackerEntries());
}

async function handleSavedFoodDelete(event) {
  const button = event.target.closest("[data-saved-food-id]");
  if (!button) return;
  await deleteRecord("foods", button.dataset.savedFoodId);
  await loadState();
  render();
}

async function handleSymptom(event) {
  event.preventDefault();
  const formData = new FormData(elements.symptomForm);
  const symptoms = formData.getAll("symptoms");
  if (!symptoms.length) {
    elements.symptomChoices.querySelector("input").focus();
    return;
  }

  await saveRecord("entries", {
    id: uid("symptom"),
    type: "symptom",
    symptoms,
    severity: Number(formData.get("severity")),
    createdAt: new Date().toISOString(),
  });
  elements.symptomForm.reset();
  elements.symptomForm.querySelector('input[name="severity"][value="3"]').checked = true;
  await loadState();
  render();
}

async function handleDayNote(event) {
  event.preventDefault();
  await saveRecord("dayNotes", {
    date: todayKey(),
    text: "",
    tags: new FormData(elements.dayNoteForm).getAll("tags"),
    updatedAt: new Date().toISOString(),
  });
  await loadState();
  render();
}

function changeView(event) {
  const button = event.target.closest("[data-view]");
  if (!button) return;
  state.view = button.dataset.view;
  document.querySelectorAll(".tab").forEach((tab) => tab.classList.toggle("is-active", tab === button));
  document.querySelectorAll(".view").forEach((view) => {
    view.classList.toggle("is-active", view.id === `${state.view}View`);
  });
}

function exportData() {
  const blob = new Blob(
    [JSON.stringify({ exportedAt: new Date().toISOString(), foods: state.foods, entries: state.entries, dayNotes: state.dayNotes }, null, 2)],
    { type: "application/json" },
  );
  const link = document.createElement("a");
  link.download = `food-diet-fine-tuner-${todayKey()}.json`;
  link.href = URL.createObjectURL(blob);
  link.click();
  URL.revokeObjectURL(link.href);
  elements.backupStatus.textContent = "Backup exported.";
}

function validRecords(records, keys) {
  return Array.isArray(records) && records.every((record) => keys.every((key) => key in record));
}

async function importData(event) {
  const [file] = event.target.files;
  if (!file) return;

  try {
    const data = JSON.parse(await file.text());
    if (
      !validRecords(data.foods, ["id", "name", "status"]) ||
      !validRecords(data.entries, ["id", "type", "createdAt"]) ||
      !validRecords(data.dayNotes, ["date", "text", "updatedAt"])
    ) {
      throw new Error("Backup shape is not recognized.");
    }
    await Promise.all([
      replaceStore("foods", data.foods),
      replaceStore("entries", data.entries),
      replaceStore("dayNotes", data.dayNotes),
    ]);
    await loadState();
    render();
    elements.backupStatus.textContent = "Backup imported.";
  } catch (error) {
    elements.backupStatus.textContent = error.message;
  } finally {
    elements.importInput.value = "";
  }
}

function bindEvents() {
  elements.homeAddFoodButton.addEventListener("click", () => {
    elements.addFoodDialog.showModal();
    elements.addFoodName.focus();
  });
  elements.addFoodForm.addEventListener("submit", handleAddFood);
  elements.closeAddFoodButton.addEventListener("click", () => {
    elements.addFoodForm.reset();
    elements.addFoodDialog.close();
  });
  elements.setupForm.addEventListener("submit", handleSetup);
  elements.eatButton.addEventListener("click", () => {
    if (!state.foods.length) {
      elements.setupDialog.showModal();
      return;
    }
    elements.mealDialog.showModal();
  });
  elements.closeMealButton.addEventListener("click", () => {
    elements.mealForm.reset();
    elements.mealDialog.close();
  });
  elements.mealFoodChoices.addEventListener("click", handlePickerAction);
  elements.mealAddFoodButton.addEventListener("click", () => {
    elements.mealDialog.close();
    elements.addFoodDialog.showModal();
    elements.addFoodName.focus();
  });
  elements.foodListButton.addEventListener("click", () => elements.foodListDialog.showModal());
  elements.closeFoodListButton.addEventListener("click", () => elements.foodListDialog.close());
  elements.foodListAddButton.addEventListener("click", () => {
    elements.foodListDialog.close();
    elements.addFoodDialog.showModal();
    elements.addFoodName.focus();
  });
  elements.startFastButton.addEventListener("click", startFast);
  elements.stopFastButton.addEventListener("click", stopFast);
  elements.weedConsumeButton.addEventListener("click", recordCannabisUse);
  elements.weedStreakButton.addEventListener("click", () => {
    renderWeedStreakRecords();
    elements.weedStreakDialog.showModal();
  });
  elements.closeWeedStreakButton.addEventListener("click", () => elements.weedStreakDialog.close());
  elements.savedFoodList.addEventListener("click", handleSavedFoodDelete);
  elements.trackerButton.addEventListener("click", () => elements.trackerDialog.showModal());
  elements.closeTrackerButton.addEventListener("click", () => elements.trackerDialog.close());
  elements.trackerManageFoodsButton.addEventListener("click", () => {
    elements.trackerDialog.close();
    elements.foodListDialog.showModal();
  });
  elements.selectedDayEntries.addEventListener("click", handleTrackerDelete);
  elements.chartZoomOutButton.addEventListener("click", () => changeChartZoom("out"));
  elements.chartZoomInButton.addEventListener("click", () => changeChartZoom("in"));
  elements.chartToggleButton.addEventListener("click", () => {
    const willShow = elements.chartPanel.hidden;
    elements.chartPanel.hidden = !willShow;
    elements.chartToggleButton.textContent = willShow ? "Hide weekly chart" : "Show weekly chart";
    elements.chartToggleButton.setAttribute("aria-expanded", String(willShow));
  });
  elements.calendarToggleButton.addEventListener("click", () => {
    const willShow = elements.calendarPanel.hidden;
    elements.calendarPanel.hidden = !willShow;
    elements.calendarToggleButton.textContent = willShow ? "Hide calendar" : "Show calendar";
    elements.calendarToggleButton.setAttribute("aria-expanded", String(willShow));
  });
  elements.calendarGrid.addEventListener("click", selectCalendarDay);
  elements.previousMonthButton.addEventListener("click", () => shiftCalendarMonth(-1));
  elements.nextMonthButton.addEventListener("click", () => shiftCalendarMonth(1));
  fastTimer = setInterval(renderFastPanel, 60000);
  setInterval(renderWeedMeter, 60000);
}

async function init() {
  await openDatabase();
  bindEvents();
  await loadState();
  render();
  if (!state.foods.length) {
    elements.setupDialog.showModal();
  }
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("./sw.js");
  }
}

init().catch((error) => {
  elements.eatButton.title = `Storage could not start: ${error.message}`;
});
