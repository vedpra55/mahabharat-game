/** All balance numbers live here. Times in seconds, distances in metres, arcs in degrees. */
export interface Attack { id: string; wind: number; active: number; rec: number; dmg: number; reach: number; arc: number; lunge: number; stam: number; poise: number; knock: number; breaks?: boolean; heavy?: boolean }
export type WeaponId = 'sword' | 'mace' | 'spear' | 'bow';
export interface Weapon { id: WeaponId; name: string; sanskrit: string; hint: string; speed: number; light: Attack[]; heavy: Attack }
const a = (id: string, wind: number, active: number, rec: number, dmg: number, reach: number, arc: number, lunge: number, stam: number, poise: number, knock: number, x: Partial<Attack> = {}): Attack => ({ id, wind, active, rec, dmg, reach, arc, lunge, stam, poise, knock, ...x });
export const WEAPONS: Weapon[] = [
  { id: 'sword', name: 'Sword', sanskrit: 'Khadga', hint: 'Balanced and quick', speed: 1,
    light: [a('sword1', 0.13, 0.1, 0.2, 18, 2.25, 120, 1.6, 9, 18, 2.2), a('sword2', 0.12, 0.1, 0.2, 18, 2.25, 120, 1.6, 9, 18, 2.2), a('sword3', 0.2, 0.12, 0.34, 30, 2.4, 160, 2.2, 13, 34, 4.5)],
    heavy: a('swordH', 0.42, 0.14, 0.4, 46, 2.7, 200, 3.2, 22, 50, 6, { heavy: true }) },
  { id: 'mace', name: 'Mace', sanskrit: 'Gada', hint: 'Slow, breaks shields', speed: 0.9,
    light: [a('mace1', 0.27, 0.12, 0.32, 34, 2.3, 130, 1.4, 16, 55, 5.5, { breaks: true }), a('mace2', 0.3, 0.12, 0.4, 42, 2.3, 130, 1.6, 18, 65, 6.5, { breaks: true })],
    heavy: a('maceH', 0.62, 0.12, 0.52, 68, 3.3, 360, 1.6, 32, 100, 8.5, { breaks: true, heavy: true }) },
  { id: 'spear', name: 'Spear', sanskrit: 'Shula', hint: 'Long reach, strikes a line', speed: 0.97,
    light: [a('spear1', 0.17, 0.1, 0.21, 24, 3.5, 34, 1.4, 10, 18, 2.4), a('spear2', 0.16, 0.1, 0.21, 24, 3.5, 34, 1.4, 10, 18, 2.4), a('spear3', 0.24, 0.14, 0.36, 32, 3.3, 210, 0.9, 14, 32, 4.5)],
    heavy: a('spearH', 0.42, 0.22, 0.42, 48, 3.7, 46, 6.2, 24, 48, 6, { heavy: true }) },
  { id: 'bow', name: 'Bow', sanskrit: 'Dhanusha', hint: 'Hold to draw, release to loose', speed: 0.98, light: [], heavy: a('bow', 0, 0, 0.26, 0, 0, 0, 0, 0, 0, 0) },
];
export const BOW = { draw: 0.8, min: 0.18, dmg: [12, 48], speed: [22, 42], range: [14, 40], stam: 11 };
export const PLAYER = { hp: 100, stam: 100, speed: 5.4, regen: 34, regenDelay: 0.45, dodge: { t: 0.42, dist: 4.4, safe: 0.3, stam: 20 }, parry: 0.2, radius: 0.42 };
export type Kind = 'player' | 'bandit' | 'shield' | 'archer' | 'student' | 'dummy' | 'target';
export interface Foe { hp: number; speed: number; poise: number; turn: number; near: number; cool: [number, number]; attacks: Attack[]; guard?: number; name: string; radius: number }
export const FOES: Record<'bandit' | 'shield' | 'archer' | 'student', Foe> = {
  bandit: { name: 'Raider', hp: 58, speed: 4.1, poise: 16, turn: 9, near: 4.6, cool: [0.9, 1.8], radius: 0.42, attacks: [a('slash', 0.5, 0.12, 0.5, 14, 2.1, 100, 2.2, 0, 10, 3), a('double', 0.62, 0.12, 0.62, 19, 2.3, 120, 3.4, 0, 16, 4.5)] },
  shield: { name: 'Shield-bearer', hp: 96, speed: 3.2, poise: 42, turn: 3, near: 3.8, cool: [1.3, 2.3], radius: 0.5, guard: 70, attacks: [a('thrust', 0.58, 0.14, 0.6, 19, 3.0, 36, 1.8, 0, 18, 4), a('bash', 0.44, 0.12, 0.62, 11, 1.8, 90, 2.4, 0, 45, 8)] },
  archer: { name: 'Archer', hp: 40, speed: 3.9, poise: 9, turn: 8, near: 12, cool: [1.5, 2.8], radius: 0.42, attacks: [a('shot', 1.05, 0.05, 0.55, 14, 26, 0, 0, 0, 10, 2.5)] },
  student: { name: 'Student', hp: 9999, speed: 3.4, poise: 9999, turn: 9, near: 3.4, cool: [1.1, 1.6], radius: 0.42, attacks: [a('slash', 0.72, 0.12, 0.6, 3, 2.3, 110, 1.8, 0, 4, 1.5)] },
};
export const RAIDS: { name: string; foes: ('bandit' | 'shield' | 'archer')[]; from: number[]; tokens: number }[] = [
  { name: 'Scouts on the road', foes: ['bandit', 'bandit', 'bandit'], from: [1], tokens: 1 },
  { name: 'Arrows from the trees', foes: ['bandit', 'archer', 'bandit', 'archer'], from: [0, 2], tokens: 1 },
  { name: 'The shield wall', foes: ['shield', 'bandit', 'shield', 'bandit'], from: [1, 3], tokens: 2 },
  { name: 'Three sides', foes: ['bandit', 'shield', 'archer', 'bandit', 'shield', 'archer', 'bandit'], from: [0, 3, 4], tokens: 2 },
  { name: 'The last raid', foes: ['shield', 'bandit', 'archer', 'bandit', 'shield', 'bandit', 'archer', 'bandit', 'shield', 'archer', 'bandit'], from: [1, 0, 3, 2], tokens: 3 },
];
