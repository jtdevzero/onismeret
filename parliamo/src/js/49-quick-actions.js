/* ============ QUICK ACTIONS (home-screen shortcuts, notification link) ============ */
function quickAction(h) {
  if (!courseReady()) return false;
  const a = {
    kor: () => {
      render();
      startDailyJourney();
    },
    terv: () => {
      const k = wplan()[(today() + 4) % 7];
      if (k && k !== "free") {
        render();
        const b = $("#wGo");
        if (b) return b.click();
      }
      startRound("daily");
    },
    podcast: () => {
      route = "gyakorlas";
      render();
      renderPods();
    },
    auto: () => {
      route = "kartyak";
      render();
      startCar();
    },
    ellenorzes: () => {
      route = "ellenorzes";
      render();
    }
  }[h];
  if (!a) return false;
  /* A shortcut or a notification can arrive while something is running: end it first, as go() does. */
  dailyActive = false;
  P = null;
  CS = null;
  D = null;
  ST = null;
  PL = null;
  stopViews();
  try {
    history.replaceState(null, "", "#ma");
  } catch (e) {}
  route = "ma";
  a();
  return true;
}
