/** All balance numbers live here. Times in seconds, distances in metres, arcs in degrees. */
export interface Attack { id: string; wind: number; active: number; rec: number; dmg: number; reach: number; arc: number; lunge: number; stam: number; poise: number; knock: number; breaks?: boolean; heavy?: boolean; /** cannot be blocked: move away */ red?: boolean }
export type WeaponId = 'sword' | 'mace' | 'spear' | 'bow' | 'lathi';
export interface Weapon { id: WeaponId; name: string; sanskrit: string; hint: string; speed: number; light: Attack[]; heavy: Attack }
const a = (id: string, wind: number, active: number, rec: number, dmg: number, reach: number, arc: number, lunge: number, stam: number, poise: number, knock: number, x: Partial<Attack> = {}): Attack => ({ id, wind, active, rec, dmg, reach, arc, lunge, stam, poise, knock, ...x });
export const WEAPONS: Weapon[] = [
  { id: 'sword', name: 'Sword', sanskrit: 'Khadg', hint: 'Sheeghra aur santulit', speed: 1,
    light: [a('sword1', 0.13, 0.1, 0.2, 18, 2.25, 120, 1.6, 9, 18, 2.2), a('sword2', 0.12, 0.1, 0.2, 18, 2.25, 120, 1.6, 9, 18, 2.2), a('sword3', 0.2, 0.12, 0.34, 30, 2.4, 160, 2.2, 13, 34, 4.5)],
    heavy: a('swordH', 0.42, 0.14, 0.4, 46, 2.7, 200, 3.2, 22, 50, 6, { heavy: true }) },
  { id: 'mace', name: 'Mace', sanskrit: 'Gada', hint: 'Dheemi, dhaal tod deti hai', speed: 0.9,
    light: [a('mace1', 0.27, 0.12, 0.32, 34, 2.3, 130, 1.4, 16, 55, 5.5, { breaks: true }), a('mace2', 0.3, 0.12, 0.4, 42, 2.3, 130, 1.6, 18, 65, 6.5, { breaks: true })],
    heavy: a('maceH', 0.62, 0.12, 0.52, 68, 3.3, 360, 1.6, 32, 100, 8.5, { breaks: true, heavy: true }) },
  { id: 'spear', name: 'Spear', sanskrit: 'Shool', hint: 'Lambi pahunch', speed: 0.97,
    light: [a('spear1', 0.17, 0.1, 0.21, 22, 3.7, 34, 1.2, 10, 20, 4.6), a('spear2', 0.16, 0.1, 0.21, 22, 3.7, 34, 1.2, 10, 20, 4.6), a('spear3', 0.24, 0.14, 0.36, 30, 3.4, 210, 0.9, 14, 34, 8)],
    heavy: a('spearH', 0.42, 0.22, 0.42, 48, 3.7, 46, 6.2, 24, 48, 6, { heavy: true }) },
  { id: 'bow', name: 'Bow', sanskrit: 'Dhanush', hint: 'Kheencho, phir chhodo', speed: 0.98, light: [], heavy: a('bow', 0, 0, 0.26, 0, 0, 0, 0, 0, 0, 0) },
  { id: 'lathi', name: 'Lathi', sanskrit: 'Lathi', hint: 'Baans ki laathi', speed: 1,
    light: [a('lathi1', 0.14, 0.1, 0.22, 15, 2.7, 140, 1.5, 8, 20, 3), a('lathi2', 0.13, 0.1, 0.22, 15, 2.7, 140, 1.5, 8, 20, 3), a('lathi3', 0.22, 0.12, 0.34, 26, 2.6, 90, 2, 12, 40, 5.5)],
    heavy: a('lathiH', 0.44, 0.16, 0.42, 38, 3, 300, 2, 22, 60, 7, { breaks: true, heavy: true }) },
];
export const BOW = { draw: 0.8, min: 0.18, dmg: [12, 48], speed: [22, 42], range: [14, 40], stam: 11 };
export const PLAYER = { hp: 100, stam: 100, speed: 5.4, regen: 34, regenDelay: 0.45, dodge: { t: 0.42, dist: 4.4, safe: 0.3, stam: 20 }, parry: 0.2, radius: 0.42 };
/** How much a foe can take before he loses his balance; then one finishing blow goes through. No number: nothing can shake him. */
export const BALANCE: Partial<Record<string, number>> = { bandit: 46, shield: 60, archer: 30, nayak: 125, sardar: 165, ugra: 150 }; /** a broken foe stands open for so long; what a clean block, a plain block and a finishing blow are worth */ export const BREAK = { open: 2.1, parry: 62, block: 9, finish: 2.5, back: 16, wait: 3 };
export type FoeKind = 'bandit' | 'shield' | 'archer' | 'student' | 'nayak' | 'sardar' | /** Chapter 4: the quick one, the shield, the long spear, and Ugrajit in his own armour */ 'chapal' | 'dhaal' | 'bhaal' | 'ugra'; export type AllyKind = 'guard' | 'cowherd' | 'smith' | 'farmer' | 'boatman' | 'sainik' | /** Chapter 5: friends in the war */ 'vanyaa' | 'ballava';
export type Kind = 'player' | FoeKind | AllyKind | 'dummy' | 'target';
export interface Foe { hp: number; speed: number; poise: number; turn: number; near: number; cool: [number, number]; attacks: Attack[]; guard?: number; name: string; radius: number; /** fights with a bow */ bow?: boolean }
export const FOES: Record<FoeKind, Foe> = {
  nayak: { name: 'Ugrajit', hp: 330, speed: 3.9, poise: 95, turn: 6, near: 3.6, cool: [0.8, 1.5], radius: 0.5, attacks: [a('slash', 0.5, 0.13, 0.46, 18, 2.6, 120, 2.6, 0, 16, 4), a('double', 0.66, 0.13, 0.6, 26, 2.7, 150, 4, 0, 26, 6), a('slam', 1.0, 0.12, 0.95, 34, 3.4, 360, 1.4, 0, 60, 9, { red: true })] },
  sardar: { name: 'Camp chief', hp: 400, speed: 3.3, poise: 130, turn: 4.5, near: 3.8, cool: [0.9, 1.7], radius: 0.6, attacks: [a('mace2', 0.95, 0.14, 0.85, 26, 2.9, 130, 2.6, 0, 60, 8, { breaks: true }), a('mace1', 0.8, 0.14, 0.75, 24, 2.8, 90, 3.6, 0, 50, 7, { breaks: true }), a('maceH', 1.25, 0.14, 1.35, 34, 4.1, 360, 1.2, 0, 90, 10, { breaks: true, red: true })] },
  chapal: { name: 'Chapal', hp: 9999, speed: 5, poise: 9, turn: 11, near: 3.4, cool: [0.5, 1.1], radius: 0.42, attacks: [a('slash', 0.4, 0.11, 0.62, 10, 2.2, 100, 2.6, 0, 10, 3), a('double', 0.52, 0.12, 0.8, 10, 2.3, 120, 4, 0, 12, 4)] },
  dhaal: { name: 'Dhruv', hp: 9999, speed: 3.4, poise: 30, turn: 3.4, near: 3.2, cool: [0.9, 1.7], radius: 0.5, guard: 38, attacks: [a('slash', 0.55, 0.13, 0.72, 10, 2.3, 100, 2, 0, 18, 4), a('bash', 0.62, 0.12, 0.7, 10, 1.8, 90, 2.4, 0, 45, 8, { red: true })] },
  bhaal: { name: 'Shool', hp: 9999, speed: 4.2, poise: 14, turn: 5, near: 4.8, cool: [0.6, 1.3], radius: 0.42, attacks: [a('thrust', 0.5, 0.13, 0.66, 10, 3.9, 30, 2, 0, 16, 5)] },
  ugra: { name: 'Ugrajit', hp: 820, speed: 4.4, poise: 90, turn: 7, near: 3.6, cool: [0.6, 1.3], radius: 0.5, attacks: [a('slash', 0.44, 0.13, 0.44, 16, 2.6, 120, 2.6, 0, 16, 4), a('double', 0.6, 0.13, 0.58, 22, 2.7, 150, 4.4, 0, 26, 6), a('slam', 0.95, 0.12, 1.05, 30, 3.5, 360, 1.4, 0, 60, 9, { red: true })] },
  bandit: { name: 'Raider', hp: 58, speed: 4.1, poise: 16, turn: 9, near: 4.6, cool: [0.9, 1.8], radius: 0.42, attacks: [a('slash', 0.5, 0.12, 0.5, 14, 2.1, 100, 2.2, 0, 10, 3), a('double', 0.62, 0.12, 0.62, 19, 2.3, 120, 3.4, 0, 16, 4.5)] },
  shield: { name: 'Shield-bearer', hp: 96, speed: 3.2, poise: 42, turn: 3, near: 3.8, cool: [1.3, 2.3], radius: 0.5, guard: 70, attacks: [a('thrust', 0.58, 0.14, 0.6, 19, 3.0, 36, 1.8, 0, 18, 4), a('bash', 0.64, 0.12, 0.66, 13, 1.8, 90, 2.4, 0, 45, 8, { red: true })] },
  archer: { name: 'Archer', hp: 40, speed: 3.9, poise: 9, turn: 8, near: 12, cool: [1.5, 2.8], radius: 0.42, attacks: [a('shot', 1.05, 0.05, 0.55, 14, 26, 0, 0, 0, 10, 2.5)] },
  student: { name: 'Student', hp: 9999, speed: 3.4, poise: 9999, turn: 9, near: 3.4, cool: [1.1, 1.6], radius: 0.42, attacks: [a('slash', 0.72, 0.12, 0.6, 3, 2.3, 110, 1.8, 0, 4, 1.5)] },
};
/** Villagers who take up arms beside the player. They are knocked down, never killed. */
export const ALLIES: Record<AllyKind, Foe> = {
  guard: { name: 'Durjaya', hp: 150, speed: 4.6, poise: 40, turn: 9, near: 3, cool: [0.7, 1.4], radius: 0.42, attacks: [a('thrust', 0.4, 0.14, 0.5, 17, 3.1, 40, 2, 0, 18, 3)] },
  vanyaa: { name: 'Vanya', hp: 110, speed: 4.6, poise: 16, turn: 10, near: 11, cool: [1.2, 2.2], radius: 0.4, bow: true, attacks: [a('shot', 0.8, 0.05, 0.5, 20, 24, 0, 0, 0, 12, 3)] },
  ballava: { name: 'Ballav', hp: 260, speed: 4.2, poise: 80, turn: 8, near: 2.8, cool: [1, 1.8], radius: 0.5, attacks: [a('slam', 0.7, 0.14, 0.7, 34, 3, 200, 2.4, 0, 60, 11)] },
  sainik: { name: 'Bhadra', hp: 95, speed: 4.4, poise: 22, turn: 9, near: 3, cool: [0.8, 1.6], radius: 0.42, attacks: [a('slash', 0.44, 0.12, 0.5, 13, 2.2, 100, 2.2, 0, 14, 3)] },
  cowherd: { name: 'Nandaka', hp: 80, speed: 4.5, poise: 16, turn: 9, near: 3, cool: [1, 2], radius: 0.42, attacks: [a('thrust', 0.5, 0.14, 0.6, 10, 2.9, 50, 1.6, 0, 16, 4)] },
  smith: { name: 'Lohita', hp: 140, speed: 3.6, poise: 50, turn: 6, near: 3, cool: [1.3, 2.4], radius: 0.46, attacks: [a('smash', 0.62, 0.13, 0.7, 22, 2.3, 110, 1.8, 0, 60, 6, { breaks: true })] },
  farmer: { name: 'Kedar', hp: 85, speed: 4.1, poise: 18, turn: 8, near: 3, cool: [1.1, 2.1], radius: 0.42, attacks: [a('smash', 0.6, 0.13, 0.62, 12, 2.4, 90, 1.8, 0, 22, 4)] },
  boatman: { name: 'Taranga', hp: 95, speed: 4.3, poise: 20, turn: 8, near: 3, cool: [1, 1.9], radius: 0.42, attacks: [a('thrust', 0.5, 0.14, 0.58, 12, 3.0, 50, 1.8, 0, 18, 5)] },
};
export const RAIDS: { name: string; foes: ('bandit' | 'shield' | 'archer')[]; from: number[]; tokens: number }[] = [
  { name: 'Maarg par agrachar', foes: ['bandit', 'bandit', 'bandit'], from: [1], tokens: 1 },
  { name: 'Vrikshon se baan', foes: ['bandit', 'archer', 'bandit', 'archer'], from: [0, 2], tokens: 1 },
  { name: 'Dhaalon ka vyuh', foes: ['shield', 'bandit', 'shield', 'bandit'], from: [1, 3], tokens: 2 },
  { name: 'Teen or se aakraman', foes: ['bandit', 'shield', 'archer', 'bandit', 'shield', 'archer', 'bandit'], from: [0, 3, 4], tokens: 2 },
  { name: 'Maha-aakraman', foes: ['shield', 'bandit', 'archer', 'bandit', 'shield', 'bandit', 'archer', 'bandit', 'shield', 'archer', 'bandit'], from: [1, 0, 3, 2], tokens: 3 },
];
