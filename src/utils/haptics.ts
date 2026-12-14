let vibrationEnabled = true;

export function setVibrationEnabled(enabled: boolean) {
  vibrationEnabled = enabled;
}

export function isVibrationEnabled(): boolean {
  return vibrationEnabled;
}

function vibrate(pattern: number | number[]) {
  if (!vibrationEnabled) return;
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration errors on unsupported platforms
    }
  }
}

export function hapticTap() {
  vibrate(15);
}

export function hapticWireCut() {
  vibrate(35);
}

export function hapticDetonatorTick() {
  vibrate([25, 40, 25]);
}

export function hapticAlarm() {
  vibrate([50, 50, 50, 50, 100]);
}

export function hapticExplosion() {
  vibrate([100, 40, 150, 40, 300]);
}

export function hapticVictory() {
  vibrate([40, 60, 60, 60, 120]);
}

export function hapticWarning() {
  vibrate([30, 40, 30]);
}
