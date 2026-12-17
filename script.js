const STORAGE_KEY = "foods";
const DAILY_GOAL = 2000;

const foodList = document.getElementById("food-list");
const form = document.getElementById("food-form");
const foodNameInput = document.getElementById("food-name");
const caloriesInput = document.getElementById("food-calories");
const emptyState = document.getElementById("empty-state");
const note = document.getElementById("form-note");

document.getElementById("today").textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "short", month: "short", day: "numeric",
}).format(new Date());
document.getElementById("goal-value").textContent = DAILY_GOAL.toLocaleString();

// Get locally saved foods
function loadFoods() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(saved) ? saved.filter((item) => item && typeof item.id === "string" && typeof item.name === "string" && Number.isFinite(item.calories)) : [];
    } catch {
        return [];
    }
}

let foods = loadFoods();

// Locally saved foods
function saveFoods() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(foods));
    } catch {
        note.textContent = "Couldn't save your food log in this browser.";
    }
}

// Lookup foods
async function lookupFood(name) {
    const sampleCatalog = [
        { keyword: "salad", emoji: "🥗" }, { keyword: "apple", emoji: "🍎" },
        { keyword: "banana", emoji: "🍌" }, { keyword: "coffee", emoji: "☕" },
        { keyword: "rice", emoji: "🍚" }, { keyword: "chicken", emoji: "🍗" },
        { keyword: "toast", emoji: "🍞" }, { keyword: "egg", emoji: "🍳" },
        { keyword: "soup", emoji: "🍲" }, { keyword: "pasta", emoji: "🍝" },
    ];
    try {
        const response = await fetch(`data:application/json,${encodeURIComponent(JSON.stringify(sampleCatalog))}`);
        if (!response.ok) throw new Error("Food lookup unavailable");
        const catalog = await response.json();
        return catalog.find((entry) => name.toLowerCase().includes(entry.keyword))?.emoji || "🍽️";
    } catch {
        return "🍽️";
    }
}

// Display foods
function renderFoods() {
    foodList.replaceChildren();
    emptyState.hidden = foods.length > 0;
    document.getElementById("item-count").textContent = foods.length;
    const total = foods.reduce((sum, food) => sum + food.calories, 0);
    document.getElementById("total-calories").textContent = total.toLocaleString();
    const percent = Math.min(100, Math.round((total / DAILY_GOAL) * 100));
    const progress = document.querySelector(".progress-track");
    progress.setAttribute("aria-valuenow", String(Math.min(total, DAILY_GOAL)));
    document.getElementById("progress-fill").style.width = `${percent}%`;
    document.getElementById("progress-percent").textContent = `${percent}%`;
    document.getElementById("progress-message").textContent = total === 0 ? "You're off to a fresh start" : total >= DAILY_GOAL ? "Daily goal reached" : `${(DAILY_GOAL - total).toLocaleString()} kcal to your goal`;

    foods.forEach((food) => {
        const item = document.createElement("li");
        item.className = "food-item";
        const icon = document.createElement("span");
        icon.className = "food-emoji";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = food.emoji || "🍽️";
        const info = document.createElement("div");
        info.className = "food-info";
        const name = document.createElement("p");
        name.className = "food-name";
        name.textContent = food.name;
        const time = document.createElement("p");
        time.className = "food-time";
        time.textContent = food.time || "Added today";
        info.append(name, time);
        const kcal = document.createElement("span");
        kcal.className = "food-kcal";
        kcal.append(document.createTextNode(food.calories.toLocaleString()));
        const unit = document.createElement("small");
        unit.textContent = " kcal";
        kcal.append(unit);
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "remove-button";
        remove.textContent = "x";
        remove.setAttribute("aria-label", `Remove ${food.name}`);
        remove.addEventListener("click", () => {
            foods = foods.filter((entry) => entry.id !== food.id);
            saveFoods();
            renderFoods();
        });
        item.append(icon, info, kcal, remove);
        foodList.append(item);
    });
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = foodNameInput.value.trim();
    const calories = Number(caloriesInput.value);
    if (!name || !Number.isInteger(calories) || calories < 1 || calories > 10000) {
        note.textContent = "Enter a food name and calories from 1 to 10,000.";
        return;
    }
    const submitButton = form.querySelector("button[type='submit']");
    submitButton.disabled = true;
    note.textContent = "Adding to your food log…";
    const emoji = await lookupFood(name);
    foods.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`, name, calories, emoji, time: new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date()) });
    saveFoods();
    renderFoods();
    form.reset();
    foodNameInput.focus();
    submitButton.disabled = false;
    note.textContent = "A good day starts with one small step.";
});

document.getElementById("reset-button").addEventListener("click", () => {
    if (!foods.length) return;
    foods = [];
    saveFoods();
    renderFoods();
    note.textContent = "Your food log is fresh for a new day.";
});

renderFoods();
