// Fix lépésközű szimuláció változó képkockaidő mellett: a képkocka hossza gyűlik, és annyi egész
// lépést futtatunk, amennyi belefér. A viselkedés így nem függ a képkockasebességtől.
export function createStepper(dt, maxFrame = 0.25, maxSteps = 30) {
  let acc = 0;
  return {
    // elapsed: az előző képkocka óta eltelt idő (mp). Visszaadja a futtatandó lépések számát.
    advance(elapsed) {
      acc += Math.min(Math.max(0, elapsed), maxFrame);
      let n = Math.floor(acc / dt + 1e-9);
      if (n > maxSteps) { n = maxSteps; acc = n * dt; }
      acc -= n * dt;
      return n;
    },
    get alpha() { return Math.min(1, Math.max(0, acc / dt)); }, // a két utolsó állapot közti interpolációhoz
    reset() { acc = 0; },
  };
}
