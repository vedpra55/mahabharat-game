import { Rng, clamp } from './rng';
export type Weather = 'clear' | 'cloudy' | 'rain' | 'storm' | 'mist' | 'dust';
export interface Sky { cloud: number; rain: number; fog: number; wind: number; dust: number }
export const WEATHERS: Record<Weather, Sky & { name: string }> = {
  clear: { name: 'Swachchh aakash', cloud: 0.1, rain: 0, fog: 0, wind: 0.25, dust: 0 },
  cloudy: { name: 'Megh', cloud: 0.7, rain: 0, fog: 0.05, wind: 0.45, dust: 0 },
  rain: { name: 'Varsha', cloud: 0.85, rain: 0.55, fog: 0.15, wind: 0.5, dust: 0 },
  storm: { name: 'Ghor varsha', cloud: 1, rain: 1, fog: 0.22, wind: 1, dust: 0 },
  mist: { name: 'Kohra', cloud: 0.3, rain: 0, fog: 0.85, wind: 0.1, dust: 0 },
  dust: { name: 'Dhool bhari vaayu', cloud: 0.4, rain: 0, fog: 0.3, wind: 0.95, dust: 1 },
};
const NEXT: Record<Weather, Weather[]> = {
  clear: ['cloudy', 'cloudy', 'dust', 'clear'], cloudy: ['rain', 'rain', 'clear', 'storm'], rain: ['storm', 'cloudy', 'clear'],
  storm: ['rain', 'cloudy'], mist: ['clear'], dust: ['clear', 'cloudy'],
};
const KEYS = ['cloud', 'rain', 'fog', 'wind', 'dust'] as const;
export function phaseOf(h: number) {
  if (h < 4.5 || h >= 20) return 'Night'; if (h < 6.5) return 'Dawn'; if (h < 11) return 'Morning'; if (h < 15.5) return 'Day';
  if (h < 17.75) return 'Evening'; return 'Dusk';
}
/** What the villagers call it. */
export const PRAHAR: Record<string, string> = { Night: 'Raat', Dawn: 'Bhor', Morning: 'Praatah', Day: 'Dopahar', Evening: 'Saanjh', Dusk: 'Godhuli' };
/** World clock and weather. Pure numbers; the renderer and the enemies both read from here. */
export class Env {
  hour = 6.4; day = 1; weather: Weather = 'clear'; sky: Sky = { cloud: 0.1, rain: 0, fog: 0, wind: 0.25, dust: 0 }; wet = 0;
  auto = true; dayLength = 600; left = 75; bolt = 9; flash = 0; /** the clock waits while people talk */ still = false;
  constructor(private rng: Rng) {}
  /** Returns true on the tick a lightning bolt strikes. */
  step(dt: number) {
    if (this.dayLength > 0 && !this.still) {
      const night = this.hour > 20 || this.hour < 4.5;
      this.hour += (24 / this.dayLength) * dt * (night ? 1.5 : 1);
      if (this.hour >= 24) { this.hour -= 24; this.day++; }
    }
    if (this.auto && (this.left -= dt) <= 0) {
      const dawn = this.hour > 3.5 && this.hour < 6.5;
      this.set(dawn && this.weather !== 'mist' && this.rng.next() < 0.6 ? 'mist' : this.rng.pick(NEXT[this.weather]));
    }
    const t = WEATHERS[this.weather], k = 1 - Math.exp(-dt / 4);
    for (const q of KEYS) this.sky[q] += (t[q] - this.sky[q]) * k;
    this.wet = clamp(this.wet + (this.sky.rain > 0.1 ? this.sky.rain * dt * 0.09 : -dt * 0.018), 0, 1);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    if (this.weather === 'storm' && this.sky.rain > 0.7 && (this.bolt -= dt) <= 0) { this.bolt = this.rng.range(6, 14); this.flash = 1; return true; }
    return false;
  }
  set(w: Weather, instant = false) { this.weather = w; this.left = this.rng.range(60, 110); if (instant) { const { name, ...s } = WEATHERS[w]; this.sky = s; this.wet = s.rain > 0 ? 1 : 0; } }
  get dark() { const h = this.hour; return h < 5 || h > 19.5 ? 1 : h < 6.5 ? (6.5 - h) / 1.5 : h > 18 ? (h - 18) / 1.5 : 0; }
  /** How far a raider can notice you, metres. */
  get sight() { return 24 * (1 - 0.45 * this.dark) * (1 - 0.4 * this.sky.fog) * (1 - 0.25 * this.sky.rain); }
}
