import type { Life } from './life';
import type { Who } from './people';
/** Talk between villagers that you hear if you stand near. */
export interface Chat { a: Who; b: Who; when?: (l: Life) => unknown; lines: [Who, string][] }
export const CHATTER: Chat[] = [
  { a: 'mother', b: 'potter', lines: [['mother', 'Tumne suna? Rohini ka deep poori raat jala.'], ['potter', 'Vaidya hai. Deep to jalega.'], ['mother', 'Par vah gaa rahi thi. Rohini kabhi nahin gaati.']] },
  { a: 'mother', b: 'potter', lines: [['mother', 'Yeh ghada tedha hai.'], ['potter', 'Ghada seedha hai. Kuan tedha hai.']] },
  { a: 'mother', b: 'farmer', lines: [['farmer', 'Aaj roti kuch kathor thi.'], ['mother', 'Aaj tumhare daant kuch komal the.']] },
  { a: 'healer', b: 'potter', lines: [['healer', 'Haath dikhao. Phir jala liya?'], ['potter', 'Bhatthi ne aarambh kiya tha.']] },
  { a: 'farmer', b: 'potter', lines: [['farmer', 'Is varsh jau achchha hai. Bahut achchha.'], ['potter', 'To mukh aisa kyon hai?'], ['farmer', 'Jab jau achchha hota hai, tab lene wale aate hain.']] },
  { a: 'smith', b: 'boatman', lines: [['boatman', 'Loha doob jaata hai. Lakdi tairti hai. Bas itna jaan lo.'], ['smith', 'Teri naav mein keel kiski hai?'], ['boatman', '...Tumhari.']] },
  { a: 'smith', b: 'headman', lines: [['headman', 'Do bhaale aur banane honge, Lohita.'], ['smith', 'Do hal bhi banane the.'], ['headman', 'Jaanta hoon.']] },
  { a: 'cowherd', b: 'boatman', lines: [['cowherd', 'Machhli ko bansuri achchhi lagti hai kya?'], ['boatman', 'Teri bansuri ke pashchaat ek bhi nahin pakdi.'], ['cowherd', 'Dekha? Ve sun rahi hain.']] },
  { a: 'headman', b: 'boatman', lines: [['boatman', 'Us paar dhuaan tha, mukhiya ji.'], ['headman', 'Chulhe ka?'], ['boatman', 'Chulhe ka dhuaan itna kaala nahin hota.']] },
  { a: 'farmer', b: 'boatman', lines: [['farmer', 'Aaj kitni pakdi?'], ['boatman', 'Paanch.'], ['farmer', 'Tokri mein teen hain.'], ['boatman', 'Do lajjaalu hain.']] },
  { a: 'child', b: 'mother', lines: [['child', 'Ma, yoddha ko bhookh lagti hai?'], ['mother', 'Sabko lagti hai.'], ['child', 'To main use aadha aam doongi. Chhota wala aadha.']] },
  { a: 'child', b: 'cowherd', lines: [['child', 'Yeh wali gaay mujhe dekh rahi hai.'], ['cowherd', 'Tumhare haath mein ghaas hai.'], ['child', 'Nahin. Yeh prem hai.']] },
  { a: 'child', b: 'priest', lines: [['child', 'Pandit ji, dev kahan sote hain?'], ['priest', 'Ve nahin sote.'], ['child', 'Tabhi itne krodh mein rehte hain.']] },
  { a: 'trader', b: 'headman', when: (l) => !l.story.is('vasu'), lines: [['headman', 'Vasuman, putra ka koi samachar?'], ['trader', 'Achchha hai. Vyast hai. Bahut vyast.'], ['headman', 'Do varsh se vyast hai.']] },
  { a: 'trader', b: 'headman', when: (l) => l.story.is('vasu', 1), lines: [['trader', 'Log ab bhi mujhe dekhte hain, mukhiya ji.'], ['headman', 'Dekhne do. Tum bhi unhe dekho. Aise hi theek hota hai.']] },
  { a: 'yatri', b: 'healer', when: (l) => l.story.is('ketaki', 2), lines: [['yatri', 'Yeh tulsi hai?'], ['healer', 'Yeh vish hai.'], ['yatri', 'Dono hare hain.'], ['healer', 'Isiliye main vaidya hoon.']] },
  { a: 'guard', b: 'sainik', when: (l) => l.story.free, lines: [['guard', 'Kandha neeche. Trigart mein kya sikhate hain?'], ['sainik', 'Kandha upar rakhna.'], ['guard', 'Isiliye tum gire the.']] },
];
