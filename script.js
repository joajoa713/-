const TEST_CURRENT_TIME = null;
// null이면 실제 시각을 사용합니다. 테스트 예: "2026-12-12T10:15:00+09:00" (지정 시각에 고정).

const themeToggle = document.querySelector(".theme-toggle");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
let themePreference = readThemePreference();

function readThemePreference() {
  try {
    const saved = localStorage.getItem("festival-theme");
    if (saved === null || saved === "light" || saved === "dark") return saved;
    console.warn("저장된 화면 모드가 올바르지 않아 기기의 화면 설정을 사용합니다.");
  } catch (error) {
    console.warn("화면 모드를 읽지 못해 기기의 화면 설정을 사용합니다.", error);
  }
  return null;
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const nextMode = theme === "dark" ? "라이트 모드" : "다크 모드";
  themeToggle.textContent = nextMode;
  themeToggle.setAttribute("aria-label", `${nextMode}로 전환`);
  document.querySelector('meta[name="theme-color"]').content =
    getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
}

applyTheme(themePreference ?? (systemTheme.matches ? "dark" : "light"));

themeToggle.addEventListener("click", () => {
  themePreference = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(themePreference);
  try {
    localStorage.setItem("festival-theme", themePreference);
  } catch (error) {
    console.warn("화면 모드를 저장하지 못했습니다. 선택한 모드는 현재 페이지에만 적용됩니다.", error);
  }
});

systemTheme.addEventListener("change", (event) => {
  if (themePreference === null) applyTheme(event.matches ? "dark" : "light");
});

const FESTIVAL_START = new Date("2026-12-12T10:00:00+09:00");
const FESTIVAL_END = new Date("2026-12-12T15:00:00+09:00");
const schedule = [
  { start: "10:00", end: "10:20", title: "개회(학생자치회 진행)", place: "체육관 2층 대강당(마소홀)" },
  { start: "10:20", end: "12:20", title: "1차 부스 운영", place: "4개 부스" },
  { start: "12:20", end: "13:10", title: "점심(급식)", place: "급식실" },
  { start: "13:10", end: "14:40", title: "2차 부스 운영", place: "4개 부스" },
  { start: "14:40", end: "15:00", title: "폐회·정리, 만족도 설문", place: "각 부스·교실" },
].map((event) => ({
  ...event,
  start: new Date(`2026-12-12T${event.start}:00+09:00`),
  end: new Date(`2026-12-12T${event.end}:00+09:00`),
}));

const statusText = document.querySelector("#festival-status");
const countdown = document.querySelector("#countdown");
const liveBanner = document.querySelector("#live-banner");
const liveEvent = document.querySelector("#live-event");
const timeFields = ["days", "hours", "minutes", "seconds"].map((id) => document.getElementById(id));

function updateFestival(now = new Date(TEST_CURRENT_TIME ?? Date.now())) {
  if (Number.isNaN(now.getTime())) {
    throw new Error("TEST_CURRENT_TIME에 시간대가 포함된 올바른 날짜를 입력해 주세요.");
  }

  const isBefore = now < FESTIVAL_START;
  const isDuring = now >= FESTIVAL_START && now < FESTIVAL_END;
  const message = isBefore ? "축제 시작까지" : isDuring ? "축제 진행 중" : "축제가 종료되었습니다";
  if (statusText.textContent !== message) statusText.textContent = message;
  countdown.hidden = !isBefore;
  liveBanner.hidden = !isDuring;

  if (isBefore) {
    const totalSeconds = Math.ceil((FESTIVAL_START - now) / 1000);
    const values = [
      Math.floor(totalSeconds / 86400),
      Math.floor((totalSeconds % 86400) / 3600),
      Math.floor((totalSeconds % 3600) / 60),
      totalSeconds % 60,
    ];
    timeFields.forEach((field, index) => {
      field.textContent = String(values[index]).padStart(2, "0");
    });
  }

  if (isDuring) {
    const currentEvent = schedule.find((event) => now >= event.start && now < event.end);
    if (!currentEvent) throw new Error("현재 시각에 해당하는 축제 일정이 없습니다.");
    const text = `지금 진행 중: ${currentEvent.title} (${currentEvent.place})`;
    if (liveEvent.textContent !== text) liveEvent.textContent = text;
  }
}

const menuToggle = document.querySelector(".menu-toggle");
const navMenu = document.querySelector("#nav-menu");
const desktopLayout = window.matchMedia("(min-width: 1040px)");

function closeMenu() {
  navMenu.classList.remove("is-open");
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.innerHTML = '<span aria-hidden="true">☰</span> 메뉴 열기';
}

menuToggle.addEventListener("click", () => {
  const isOpen = navMenu.classList.toggle("is-open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.innerHTML = `<span aria-hidden="true">${isOpen ? "×" : "☰"}</span> 메뉴 ${isOpen ? "닫기" : "열기"}`;
});

navMenu.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", () => {
    closeMenu();
    const heading = document.querySelector("h1");
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && navMenu.classList.contains("is-open")) {
    closeMenu();
    menuToggle.focus();
  }
});

desktopLayout.addEventListener("change", () => {
  const focusWillBeHidden = !desktopLayout.matches && navMenu.contains(document.activeElement);
  const toggleWillBeHidden = desktopLayout.matches && document.activeElement === menuToggle;
  closeMenu();
  if (focusWillBeHidden) menuToggle.focus();
  if (toggleWillBeHidden) navMenu.querySelector("a").focus();
});

const comingSoon = document.querySelector("#coming-soon");
document.querySelectorAll("[data-coming-soon]").forEach((button) => {
  button.addEventListener("click", () => comingSoon.showModal());
});

if (statusText) {
  updateFestival();
  window.setInterval(updateFestival, 1000);
}
