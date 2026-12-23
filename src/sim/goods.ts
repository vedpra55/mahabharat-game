/** Everything that can be owned, and how each shop prices it. */
export type ItemId = 'mango' | 'roti' | 'ghee' | 'herb' | 'balm' | 'grain' | 'cloth' | 'pot' | 'iron' | 'salt' | 'spice' | 'arrow' | 'ring';
export interface Item { name: string; one: string; base: number; heal?: number; food?: boolean; about: string; pack?: number }
export const ITEMS: Record<ItemId, Item> = {
  mango: { name: 'Mangoes', one: 'mango', base: 4, heal: 14, food: true, about: 'Sweet and quick to eat. Restores 14 health.' },
  roti: { name: 'Barley bread', one: 'barley bread', base: 6, heal: 24, food: true, about: 'Baked this morning. Restores 24 health.' },
  ghee: { name: 'Ghee', one: 'pot of ghee', base: 12, heal: 40, food: true, about: 'Strength in a pot. Restores 40 health.' },
  herb: { name: 'Healing herbs', one: 'healing herb', base: 6, heal: 8, about: 'Bitter when raw. Restores 8 health. Rohini turns them into balm.' },
  balm: { name: 'Healing balm', one: 'healing balm', base: 26, heal: 75, about: 'Closes a bad wound. Restores 75 health.' },
  grain: { name: 'Grain', one: 'measure of grain', base: 5, food: true, about: 'A measure of barley. Everyone needs it.' },
  cloth: { name: 'Cloth', one: 'bolt of cloth', base: 16, about: 'Dyed cotton from Mathura.' },
  pot: { name: 'Clay pots', one: 'clay pot', base: 9, about: "Madhavi's work. Sells for more in the bazaar." },
  iron: { name: 'Iron', one: 'bar of iron', base: 20, about: 'Lohita needs it to better a weapon.' },
  salt: { name: 'Salt', one: 'measure of salt', base: 7, about: 'Carried from the western sea.' },
  spice: { name: 'Pepper', one: 'pouch of pepper', base: 14, about: 'Long pepper from the south.' },
  arrow: { name: 'Arrows', one: 'bundle of 5 arrows', base: 7, pack: 5, about: 'A bundle of five. Walk over spent arrows to take them back.' },
  ring: { name: "Raiders' silver", one: "raider's silver ring", base: 18, about: 'Taken from a raider. Lohita or Vasuman will buy it.' },
};
export const IDS = Object.keys(ITEMS) as ItemId[];
export type ShopId = 'trader' | 'mother' | 'healer' | 'potter' | 'smith' | 'cowherd';
export interface ShopDef { name: string; purse: number; stock: Partial<Record<ItemId, number>>; wants: Partial<Record<ItemId, number>>; cheap?: Partial<Record<ItemId, number>>; open: [number, number] }
export const SHOPS: Record<ShopId, ShopDef> = {
  trader: { name: "Vasuman's stall", purse: 170, open: [7, 18.5], stock: { arrow: 10, cloth: 7, salt: 10, spice: 5, iron: 4, grain: 10, ghee: 3 }, wants: { pot: 1.35, herb: 1.2, ring: 1, balm: 0.8, ghee: 1.25 } },
  mother: { name: "Malini's fruit stall", purse: 60, open: [7, 13], stock: { mango: 14, roti: 9, grain: 8 }, wants: { salt: 1.35, spice: 1.35, pot: 1.1 }, cheap: { mango: 0.9 } },
  healer: { name: "Rohini's remedies", purse: 80, open: [8, 21], stock: { balm: 4, herb: 3 }, wants: { herb: 1.25, ghee: 1.35, cloth: 1.2 } },
  potter: { name: "Madhavi's pots", purse: 45, open: [13, 17.5], stock: { pot: 10 }, wants: { grain: 1.35, cloth: 1.3 }, cheap: { pot: 0.62 } },
  smith: { name: "Lohita's forge", purse: 130, open: [6.5, 18], stock: { arrow: 8, iron: 7 }, wants: { ring: 1.15 } },
  cowherd: { name: "Nandaka's dairy", purse: 40, open: [16.5, 21], stock: { ghee: 6 }, wants: { grain: 1.3, salt: 1.3 }, cheap: { ghee: 0.66 } },
};
export interface Shop { stock: Partial<Record<ItemId, number>>; purse: number }
/** What one of something is worth in this shop when it holds `s` of them. Falls as the shelf fills. */
function worth(id: ShopId, item: ItemId, s: number, food: number) {
  const d = SHOPS[id], norm = d.stock[item] ?? 4, k = Math.max(0.45, Math.min(1.35, 1.35 - (0.35 * s) / norm));
  return ITEMS[item].base * k * (d.wants[item] ?? 1) * (d.cheap?.[item] ?? 1) * (ITEMS[item].food ? food : 1);
}
/** What the player pays for the next one, or 0 when there are none. */
export const buyPrice = (id: ShopId, s: Shop, item: ItemId, food: number) => ((s.stock[item] ?? 0) > 0 ? Math.max(1, Math.ceil(worth(id, item, s.stock[item]!, food) * 1.2)) : 0);
/** What the player is paid for one more, or 0 when the shop has no use for it. */
export const sellPrice = (id: ShopId, s: Shop, item: ItemId, food: number) => { const d = SHOPS[id]; if (!(item in d.stock) && !(item in d.wants)) return 0; return Math.floor(worth(id, item, (s.stock[item] ?? 0) + 1, food) * 0.72); };
export const restock = (id: ShopId, s: Shop, share: number) => { const d = SHOPS[id]; for (const i of IDS) { const n = d.stock[i] ?? 0, h = s.stock[i] ?? 0; if (n || h) s.stock[i] = n > h ? Math.min(n, h + Math.ceil((n - h) * share)) : Math.max(n, h - Math.ceil((h - n) * share)); } s.purse = Math.round(s.purse + (d.purse - s.purse) * Math.min(1, share * 1.6)); };
export const newShop = (id: ShopId): Shop => ({ stock: { ...SHOPS[id].stock }, purse: SHOPS[id].purse });
/** The smith's work. Index is the grade you go to. */
export const GRADES = [null, null, { name: 'fine', coins: 85, iron: 2 }, { name: 'master', coins: 210, iron: 5 }] as const;
export const WEAPON_NAMES = [['Training khadga', 'Steel khadga', 'Royal khadga'], ['Training gada', 'Iron gada', 'Royal gada'], ['Training shula', 'Steel shula', 'Royal shula'], ['Training bow', 'Horn bow', 'Royal bow']];
export const ARMOURS = [{ name: 'Cotton and gold', coins: 0, about: 'No protection.' }, { name: 'Leather armour', coins: 80, about: 'Turns away 12% of every blow.' }, { name: 'Bronze armour', coins: 190, about: 'Turns away 24% of every blow.' }, { name: 'Steel kavacha', coins: 390, about: 'Turns away 36% of every blow.' }] as const;
