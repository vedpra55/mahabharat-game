/** Every word the player reads in Chapter 1, in two languages. Short sentences, everyday words. [English, Hindi] */
export type Lang = 'en' | 'hi';
const T = {
  // ---- names
  me: ['You', 'तुम'], aruna: ['Aruna', 'अरुण'], maa: ['Maa', 'माँ'], durjaya: ['Durjaya', 'दुर्जय'], ugrajit: ['Ugrajit', 'उग्रजीत'], guru: ['Guru', 'गुरुजी'], smith: ['Blacksmith', 'लोहार'], healer: ['Healer', 'वैद्य'], cowherd: ['Cowherd', 'ग्वाला'], child: ['Child', 'बच्चा'], old: ['Old man', 'बूढ़े बाबा'],
  // ---- spoken lines
  race1: ['Brother! Race me to the big banyan tree?', 'भैया! बड़े बरगद तक दौड़ लगाओगे?'],
  race2: ['The loser picks up the cow dung!', 'जो हारा, वो गोबर उठाएगा!'],
  won1: ['Hey! You started early. I want another race!', 'अरे! तुम पहले भागे थे। एक बार और!'],
  lost1: ['I won! I won! Go and pick up the cow dung!', 'मैं जीत गया! अब जाओ, गोबर उठाओ!'],
  smoke1: ['Brother, look! Our village is burning!', 'भैया, देखो! हमारा गाँव जल रहा है!'],
  smoke2: ['Maa is there! Run!', 'माँ वहीं है! भागो!'],
  fight1: ['Stay behind me, Aruna!', 'अरुण, मेरे पीछे रहो!'],
  save1: ['Son! People are trapped in the burning houses!', 'बेटा! जलते घरों में लोग फँसे हैं!'],
  save2: ['Take care of Aruna. I will bring them out.', 'आप अरुण को सँभालो। मैं उन्हें निकालता हूँ।'],
  square1: ['More of them are in the square! Come with me!', 'चौक में और लुटेरे हैं! मेरे साथ आओ!'],
  taken1: ['Brother! You beat them all!', 'भैया! तुमने सबको हरा दिया!'],
  taken2: ['This is the boy. Take him! Ride!', 'यही है वो लड़का। उठा लो! चलो!'],
  taken3: ['Brotherrr! Help me!', 'भैयाऽऽऽ! बचाओ!'],
  bridge1: ['Go home, boy. You don’t even have a sword.', 'घर जा, लड़के। तेरे पास तो तलवार भी नहीं है।'],
  bridge2: ['I will find you, Aruna! I promise!', 'मैं तुझे ढूँढ लूँगा, अरुण! वादा है!'],
  cart1: ['These people are badly hurt. Only the Guru can save them.', 'ये लोग बहुत घायल हैं। इन्हें गुरुजी ही बचा सकते हैं।'],
  cart2: ['You drive the cart. I will stay and guard the village.', 'गाड़ी तुम चलाओ। मैं यहीं गाँव की रखवाली करूँगा।'],
  end1: ['This was your father’s cloth. Wear it today.', 'ये तुम्हारे पिता के कपड़े हैं। आज इन्हें पहन लो।'],
  end2: ['Bring Aruna home, son.', 'अरुण को घर ले आना, बेटा।'],
  end3: ['I will, Maa. I promise.', 'लाऊँगा, माँ। वादा है।'],
  go1: ['Their tracks go into the forest. Go now, before the rain.', 'उनके निशान जंगल की ओर जाते हैं। बारिश से पहले निकल जाओ।'],
  // ---- goals: what to do, and the one rule
  g_race: ['Reach the banyan tree before Aruna', 'अरुण से पहले बरगद तक पहुँचो'], r_race: ['Run with {W A S D}. Jump over logs with {Space}.', '{W A S D} से दौड़ो। {Space} से लकड़ी के ऊपर कूदो।'],
  g_stick: ['Pick up the stick', 'लाठी उठाओ'], r_stick: ['Walk to the light.', 'चमकती रोशनी तक जाओ।'],
  g_fight: ['Beat the two raiders', 'दोनों लुटेरों को हराओ'], r_fight: ['{Left click} hit. {Right click} block. {Space} dodge.', '{Left click} मारो। {Right click} रोको। {Space} बचो।'],
  g_save: ['Save 5 people before time runs out', 'समय ख़त्म होने से पहले 5 लोगों को बचाओ'], r_all: ['Follow the marks. Bring everyone to the well.', 'निशान की ओर जाओ। सबको कुएँ तक लाओ।'],
  r_save: ['Someone is inside. Break the door with {Left click}.', 'अंदर कोई है। {Left click} से दरवाज़ा तोड़ो।'], r_in: ['Go in. Press {E} to lift them.', 'अंदर जाओ। {E} दबाकर उठाओ।'],
  r_child: ['A child is under the cart! Press {E} again and again.', 'गाड़ी के नीचे बच्चा है! बार-बार {E} दबाओ।'], r_child2: ['Press {E} to lift the child.', '{E} दबाकर बच्चे को उठाओ।'], r_old: ['Baba cannot walk. Press {E} to lift him.', 'बाबा चल नहीं सकते। {E} दबाकर उठाओ।'],
  r_carry: ['Carry them to the well.', 'इन्हें कुएँ तक ले जाओ।'], r_water: ['Fire blocks the door. Bring a water pot from the well.', 'दरवाज़े पर आग है। कुएँ से पानी का घड़ा लाओ।'], r_pour: ['Take the water to the fire.', 'पानी आग तक ले जाओ।'],
  g_go: ['Go to the village square', 'गाँव के चौक पर जाओ'], r_go: ['Durjaya is waiting there.', 'दुर्जय वहाँ इंतज़ार कर रहा है।'],
  g_square: ['Clear the raiders from the square', 'चौक से सभी लुटेरों को भगाओ'], r_square: ['Shield in front? Hit from the side, or hold {Left click}.', 'सामने ढाल है? बगल से मारो, या {Left click} दबाकर रखो।'],
  g_chase: ['Catch the black horse', 'काले घोड़े को पकड़ो'], r_chase: ['Run! Jump with {Space}. Watch for falling beams.', 'भागो! {Space} से कूदो। गिरती लकड़ियों से बचो।'],
  g_cart: ['Bring the wounded to the Guru', 'घायलों को गुरुजी तक पहुँचाओ'], r_cart: ['{W} go, {S} slow down, {A} {D} turn. Go slow in the turns.', '{W} चलो, {S} धीरे, {A} {D} मोड़ो। मोड़ पर धीरे चलो।'],
  r_stones: ['Go around the stones. Go slow downhill.', 'पत्थरों से बचो। ढलान पर धीरे चलो।'], r_stream: ['The water pushes the cart. Steer against it.', 'पानी गाड़ी को धकेलता है। उलटी ओर मोड़ो।'], r_riders: ['Turn INTO the rider before he pushes you.', 'घुड़सवार धक्का दे, उससे पहले गाड़ी उसी की ओर मोड़ो।'],
  // ---- small words in play
  go: ['Go!', 'भागो!'], jump: ['Jump!', 'कूदो!'], pick: ['Pick up', 'उठाओ'], lift: ['Lift', 'उठाओ'], pot: ['Take water', 'पानी लो'], locked: ['Hit the door!', 'दरवाज़ा तोड़ो!'], pour: ['Fire is out', 'आग बुझ गई'], roof: ['The roof is falling!', 'छत गिर रही है!'], heave: ['Push the cart up', 'गाड़ी उठाओ'], stopped: ['You saved your home!', 'तुमने अपना घर बचा लिया!'],
  b_save: ['Save 5 people!', '5 लोगों को बचाओ!'], b_time: ['Hurry, before the time runs out', 'जल्दी, समय कम है'], b_late: ['Time is up!', 'समय ख़त्म!'], b_again: ['Try again', 'फिर से कोशिश करो'], time: ['Time', 'समय'],
  saved: ['Saved!', 'बचा लिया!'], steps: ['Hit|Block|Dodge', 'मारो|रोको|बचो'], tilt: ['Balance', 'संतुलन'], leftT: ['Turn left!', 'बाएँ मोड़ो!'], rightT: ['Turn right!', 'दाएँ मोड़ो!'], bend: ['Slow down!', 'धीरे!'],
  fell: ['You fell', 'तुम गिर गए'], tipped: ['The cart fell over', 'गाड़ी पलट गई'], again: ['Try again', 'फिर से कोशिश करो'], open: ['Open', 'मौका'], parry: ['Perfect block', 'बढ़िया रोका'], broken: ['Shield broken', 'ढाल टूटी'], evaded: ['Dodged', 'बच गए'], tired: ['Out of breath', 'साँस फूल गई'], back: ['From behind', 'पीछे से'],
  found: ['You found new clothes', 'नए कपड़े मिले'], wear: ['Press {C} to change clothes', 'कपड़े बदलने के लिए {C} दबाओ'], steps_m: ['{n} m', '{n} मी.'],
  win: ['You won the race!', 'तुम दौड़ जीत गए!'], lose: ['Aruna won the race', 'अरुण दौड़ जीत गया'],
  gift_smith: ['Blacksmith gives: iron stick, hits harder', 'लोहार ने दी: लोहे की लाठी, ज़्यादा चोट'], gift_healer: ['Healer gives: 2 medicines', 'वैद्य ने दीं: 2 दवाइयाँ'], gift_cowherd: ['Cowherd gives: 20 coins', 'ग्वाले ने दिए: 20 सिक्के'],
  // ---- titles
  game: ['Kurukshetra', 'कुरुक्षेत्र'], sub: ['Raiders burn your village and take your little brother. Go and bring him home.', 'लुटेरे तुम्हारा गाँव जला देते हैं और छोटे भाई को उठा ले जाते हैं। जाओ, उसे घर लाओ।'],
  c1a: ['Chapter 1', 'अध्याय 1'], c1b: ['Fire', 'अग्नि'], c2a: ['Chapter 2', 'अध्याय 2'], c2b: ['The Search', 'खोज'], soon: ['This chapter is not built yet. Thank you for playing Chapter 1.', 'यह अध्याय अभी बना नहीं है। अध्याय 1 खेलने के लिए धन्यवाद।'],
  dawn: ['Next morning', 'अगली सुबह'],
  // ---- menus
  new: ['New game', 'नया खेल'], cont: ['Continue', 'आगे खेलो'], replay: ['Play a part again', 'कोई भाग फिर खेलो'], settings: ['Settings', 'सेटिंग'], paused: ['Paused', 'खेल रुका है'], resume: ['Resume', 'खेल जारी रखो'], quit: ['Main menu', 'मुख्य मेनू'], restart: ['Restart this part', 'यह भाग फिर से'], close: ['Close', 'बंद करो'], ok: ['Done', 'हो गया'], back2: ['Back', 'वापस'],
  sure: ['Start a new game? Your saved game will be replaced.', 'नया खेल शुरू करें? पुराना खेल मिट जाएगा।'], yes: ['Yes, start new', 'हाँ, नया शुरू करो'], no: ['No, go back', 'नहीं, वापस'],
  lang: ['Language', 'भाषा'], quality: ['Picture', 'चित्र'], sfx: ['Sounds', 'आवाज़ें'], music: ['Music', 'संगीत'], shake: ['Screen shake', 'स्क्रीन हिलना'], hard: ['Difficulty', 'कठिनाई'], easy: ['Easy', 'आसान'], normal: ['Normal', 'सामान्य'], on: ['On', 'चालू'], off: ['Off', 'बंद'], auto: ['Auto', 'अपने-आप'], low: ['Low', 'कम'], medium: ['Medium', 'मध्यम'], high: ['High', 'अच्छा'],
  keys: ['Keys', 'बटन'], k_move: ['Walk and run', 'चलना और दौड़ना'], k_hit: ['Hit. Hold for a strong hit', 'मारना। दबाकर रखो तो ज़ोर से'], k_block: ['Block', 'रोकना'], k_space: ['Dodge in a fight, jump on a run', 'लड़ाई में बचना, दौड़ में कूदना'], k_use: ['Lift, pick up', 'उठाना'], k_med: ['Take medicine', 'दवा लेना'], k_wear: ['Clothes', 'कपड़े'], k_esc: ['Pause', 'रोकना'],
  next: ['{Space} Next', '{Space} दबाओ, आगे बढ़ो'], loading: ['Loading the village', 'गाँव तैयार हो रहा है'], touch: ['This game needs a keyboard and mouse.', 'इस खेल के लिए कीबोर्ड और माउस चाहिए।'], failgl: ['Your browser could not start 3D graphics. Turn on hardware acceleration, or try Chrome, Edge or Firefox.', '3D चित्र शुरू नहीं हो सके। Chrome, Edge या Firefox में खोलकर देखो।'], failload: ['The game could not load. Check your connection and reload the page.', 'खेल लोड नहीं हुआ। इंटरनेट देखो और पेज फिर खोलो।'], lostgl: ['The picture stopped. Reload the page. Your game is saved.', 'चित्र रुक गया। पेज फिर खोलो। तुम्हारा खेल सुरक्षित है।'],
  // ---- making the hero, clothes
  make: ['Who are you?', 'तुम कौन हो?'], ready: ['Ready-made hero', 'बना-बनाया नायक'], begin: ['Start', 'शुरू करो'], face: ['Face', 'चेहरा'], skin: ['Skin', 'रंग'], hair: ['Hair', 'बाल'], hairc: ['Hair colour', 'बालों का रंग'], beard: ['Beard', 'दाढ़ी'], tilak: ['Tilak', 'तिलक'], none: ['None', 'नहीं'], turnm: ['Drag to turn', 'घुमाने के लिए खींचो'],
  clothes: ['Clothes', 'कपड़े'], dye: ['Colour', 'रंग'], s_head: ['Head', 'सिर'], s_upper: ['Shoulder cloth', 'ऊपर का कपड़ा'], s_armour: ['Armour', 'कवच'], s_dhoti: ['Dhoti', 'धोती'], s_arms: ['Arms', 'हाथ'], s_feet: ['Feet', 'पैर'], empty: ['Nothing yet', 'अभी कुछ नहीं'], newc: ['New', 'नया'],
  w_torn: ['Torn dhoti', 'फटी धोती'], w_dhoti: ['Father’s dhoti', 'पिता की धोती'], w_upper: ['Father’s shoulder cloth', 'पिता का अंगवस्त्र'], w_leather: ['Leather armour', 'चमड़े का कवच'], w_band: ['Head band', 'सिर की पट्टी'], w_turban: ['Turban', 'पगड़ी'], w_wraps: ['Arm wraps', 'हाथ की पट्टियाँ'], w_bracers: ['Leather arm guards', 'चमड़े के बाजूबंद'], w_sandals: ['Sandals', 'चप्पल'],
  // ---- parts of the chapter
  p_race: ['The race', 'दौड़'], p_fight: ['First fight', 'पहली लड़ाई'], p_rescue: ['Burning houses', 'जलते घर'], p_square: ['The square', 'चौक'], p_chase: ['The chase', 'पीछा'], p_cart: ['The cart', 'गाड़ी'], p_end: ['The Guru’s home', 'गुरुजी का आश्रम'],
} satisfies Record<string, [string, string]>;
export type Key = keyof typeof T;
export const TEXT: Record<Key, [string, string]> = T as any;
let cur: Lang = 'en'; export const setLang = (l: Lang) => { cur = l; }; export const lang = () => cur;
export const t = (k: Key, v: Record<string, string | number> = {}) => TEXT[k][cur === 'hi' ? 1 : 0].replace(/\{(n|who)\}/g, (_, q) => String(v[q] ?? ''));
/** Same text with {keys} drawn as key caps. */
const HK: Record<string, string> = { 'Left click': 'बायाँ क्लिक', 'Right click': 'दायाँ क्लिक' };
export const th = (k: Key, v = {}) => t(k, v).replace(/\{([^}]+)\}/g, (_, q: string) => (/^W A/.test(q) ? q.split(' ').map((c) => `<kbd>${c}</kbd>`).join('') : `<kbd>${cur === 'hi' ? HK[q] ?? q : q}</kbd>`));
/** Seconds a spoken line stays on screen if the player does not press Space. */
export const HOLD = 60;
