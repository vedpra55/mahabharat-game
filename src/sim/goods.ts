/** Everything that can be owned, and how each shop prices it. */
export type ItemId = 'mango' | 'roti' | 'ghee' | 'herb' | 'balm' | 'grain' | 'cloth' | 'pot' | 'iron' | 'salt' | 'spice' | 'arrow' | 'ring';
export interface Item { name: string; one: string; base: number; heal?: number; food?: boolean; about: string; pack?: number }
export const ITEMS: Record<ItemId, Item> = {
  mango: { name: 'Aam', one: 'aam', base: 4, heal: 14, food: true, about: 'Meethe aur halke. Swasthya 14 badhta hai.' },
  roti: { name: 'Jau ki roti', one: 'jau ki roti', base: 6, heal: 24, food: true, about: 'Aaj praatah ki. Swasthya 24 badhta hai.' },
  ghee: { name: 'Ghrit', one: 'ghrit ka paatra', base: 12, heal: 40, food: true, about: 'Paatra bhar shakti. Swasthya 40 badhta hai.' },
  herb: { name: 'Jadi-booti', one: 'jadi-booti', base: 6, heal: 8, about: 'Kadvi hoti hai. Swasthya 8 badhta hai. Rohini isse lep banati hai.' },
  balm: { name: 'Aushadhi lep', one: 'aushadhi lep', base: 26, heal: 75, about: 'Gehra ghaav bhi bhar deta hai. Swasthya 75 badhta hai.' },
  grain: { name: 'Anna', one: 'anna ka maap', base: 5, food: true, about: 'Jau ka ek maap. Iske bina koi ghar nahin chalta.' },
  cloth: { name: 'Vastra', one: 'vastra', base: 16, about: 'Mathura ka ranga hua sooti vastra.' },
  pot: { name: 'Mitti ke ghade', one: 'mitti ka ghada', base: 9, about: 'Madhavi ke haathon ke bane. Haat mein adhik mulya milta hai.' },
  iron: { name: 'Loha', one: 'lohe ki chhad', base: 20, about: 'Shastra sudhaarne ke liye Lohita ko chahiye.' },
  salt: { name: 'Lavan', one: 'lavan ka maap', base: 7, about: 'Pashchim ke samudra se aaya hai.' },
  spice: { name: 'Pippali', one: 'pippali ki potli', base: 14, about: 'Dakshin ki teekhi pippali.' },
  arrow: { name: 'Baan', one: '5 baan ka guchchha', base: 7, pack: 5, about: 'Paanch baan. Chalaye hue baan bhoomi se phir utha sakte ho.' },
  ring: { name: 'Chaandi ki angoothi', one: 'chaandi ki angoothi', base: 18, about: 'Ek daaku ke haath se mili. Lohita athva Vasuman ise le lenge.' },
};
export const IDS = Object.keys(ITEMS) as ItemId[];
export type ShopId = 'trader' | 'mother' | 'healer' | 'potter' | 'smith' | 'cowherd';
export interface ShopDef { name: string; purse: number; stock: Partial<Record<ItemId, number>>; wants: Partial<Record<ItemId, number>>; cheap?: Partial<Record<ItemId, number>>; open: [number, number] }
export const SHOPS: Record<ShopId, ShopDef> = {
  trader: { name: 'Vasuman ki haat', purse: 170, open: [7, 18.5], stock: { arrow: 10, cloth: 7, salt: 10, spice: 5, iron: 4, grain: 10, ghee: 3 }, wants: { pot: 1.35, herb: 1.2, ring: 1, balm: 0.8, ghee: 1.25 } },
  mother: { name: 'Malini ke phal', purse: 60, open: [7, 13], stock: { mango: 14, roti: 9, grain: 8 }, wants: { salt: 1.35, spice: 1.35, pot: 1.1 }, cheap: { mango: 0.9 } },
  healer: { name: 'Rohini ki aushadhi', purse: 80, open: [8, 21], stock: { balm: 4, herb: 3 }, wants: { herb: 1.25, ghee: 1.35, cloth: 1.2 } },
  potter: { name: 'Madhavi ke ghade', purse: 45, open: [13, 17.5], stock: { pot: 10 }, wants: { grain: 1.35, cloth: 1.3 }, cheap: { pot: 0.62 } },
  smith: { name: 'Lohita ki bhatthi', purse: 130, open: [6.5, 18], stock: { arrow: 8, iron: 7 }, wants: { ring: 1.15 } },
  cowherd: { name: 'Nandaka ka ghrit', purse: 40, open: [16.5, 21], stock: { ghee: 6 }, wants: { grain: 1.3, salt: 1.3 }, cheap: { ghee: 0.66 } },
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
export const WEAPON_NAMES = [['Abhyas khadg', 'Lauh khadg', 'Raj khadg'], ['Abhyas gada', 'Lauh gada', 'Raj gada'], ['Abhyas shool', 'Lauh shool', 'Raj shool'], ['Abhyas dhanush', 'Shring dhanush', 'Raj dhanush']];
export const ARMOURS = [{ name: 'Sooti vastra', coins: 0, about: 'Koi raksha nahin.' }, { name: 'Charm kavach', coins: 80, about: 'Har prahaar ka 12% rokta hai.' }, { name: 'Kaansya kavach', coins: 190, about: 'Har prahaar ka 24% rokta hai.' }, { name: 'Lauh kavach', coins: 390, about: 'Har prahaar ka 36% rokta hai.' }] as const;
