import { CefrLevel, PrismaClient, Role } from "@prisma/client";

import type { VocabTuple } from "./vocab/types";
import { A1_WORDS } from "./vocab/a1";
import { A2_WORDS } from "./vocab/a2";
import { B1_WORDS } from "./vocab/b1";
import { B2_EXTRA_WORDS } from "./vocab/b2-extra";

const prisma = new PrismaClient();

interface SeedWord {
  word: string;
  transcription: string;
  partOfSpeech: string;
  definitionEn: string;
  translationUz: string;
  exampleSentence: string;
  exampleTranslationUz: string;
}

const B2_ACADEMIC_WORDS: SeedWord[] = [
  {
    word: "acknowledge",
    transcription: "/əkˈnɒl.ɪdʒ/",
    partOfSpeech: "verb",
    definitionEn: "to accept or admit that something exists or is true",
    translationUz: "tan olmoq, e'tirof etmoq",
    exampleSentence: "The committee acknowledged the need for urgent educational reform.",
    exampleTranslationUz: "Qo'mita shoshilinch ta'lim islohoti zarurligini tan oldi.",
  },
  {
    word: "adequate",
    transcription: "/ˈæd.ɪ.kwət/",
    partOfSpeech: "adjective",
    definitionEn: "enough or satisfactory for a particular purpose",
    translationUz: "yetarli, mos, munosib",
    exampleSentence: "Students need adequate time to prepare for the B2 examination.",
    exampleTranslationUz: "O'quvchilarga B2 imtihoniga tayyorlanish uchun yetarli vaqt kerak.",
  },
  {
    word: "advocate",
    transcription: "/ˈæd.və.keɪt/",
    partOfSpeech: "verb",
    definitionEn: "to publicly support or recommend a particular policy or idea",
    translationUz: "yoqlamoq, himoya qilmoq",
    exampleSentence: "Many educators advocate spaced repetition for long-term retention.",
    exampleTranslationUz:
      "Ko'plab o'qituvchilar uzoq muddatli eslab qolish uchun oraliq takrorlashni yoqlaydilar.",
  },
  {
    word: "ambiguous",
    transcription: "/æmˈbɪɡ.ju.əs/",
    partOfSpeech: "adjective",
    definitionEn: "having more than one possible meaning; unclear",
    translationUz: "noaniq, ikki ma'noli",
    exampleSentence: "The instructions in the essay prompt were slightly ambiguous.",
    exampleTranslationUz: "Insho topshirig'idagi ko'rsatmalar biroz noaniq edi.",
  },
  {
    word: "anticipate",
    transcription: "/ænˈtɪs.ɪ.peɪt/",
    partOfSpeech: "verb",
    definitionEn: "to expect or predict that something will happen",
    translationUz: "oldindan kutmoq, taxmin qilmoq",
    exampleSentence: "Organizers anticipate a sharp rise in exam candidates this year.",
    exampleTranslationUz:
      "Tashkilotchilar bu yil imtihon topshiruvchilar keskin ko'payishini kutmoqdalar.",
  },
  {
    word: "arbitrary",
    transcription: "/ˈɑː.bɪ.trər.i/",
    partOfSpeech: "adjective",
    definitionEn: "based on random choice rather than reason or system",
    translationUz: "tasodifiy, asossiz",
    exampleSentence: "Grading criteria should never feel arbitrary to learners.",
    exampleTranslationUz:
      "Baholash mezonlari o'quvchilar uchun hech qachon asossiz tuyulmasligi kerak.",
  },
  {
    word: "assess",
    transcription: "/əˈses/",
    partOfSpeech: "verb",
    definitionEn: "to evaluate or judge the quality, ability, or value of something",
    translationUz: "baholamoq, tahlil qilmoq",
    exampleSentence: "The placement test helps assess your current vocabulary level.",
    exampleTranslationUz: "Daraja testi hozirgi so'z boyligingizni baholashga yordam beradi.",
  },
  {
    word: "coherent",
    transcription: "/kəʊˈhɪə.rənt/",
    partOfSpeech: "adjective",
    definitionEn: "logical, clear, and well-organized so it is easy to understand",
    translationUz: "izchil, mantiqan bog'langan",
    exampleSentence: "A coherent argument makes your academic writing much stronger.",
    exampleTranslationUz: "Izchil dalil akademik yozma ishingizni ancha kuchaytiradi.",
  },
  {
    word: "collaborate",
    transcription: "/kəˈlæb.ə.reɪt/",
    partOfSpeech: "verb",
    definitionEn: "to work together with others to achieve a shared goal",
    translationUz: "hamkorlik qilmoq",
    exampleSentence: "Universities often collaborate on international research projects.",
    exampleTranslationUz:
      "Universitetlar ko'pincha xalqaro tadqiqot loyihalarida hamkorlik qiladilar.",
  },
  {
    word: "comprehensive",
    transcription: "/ˌkɒm.prɪˈhen.sɪv/",
    partOfSpeech: "adjective",
    definitionEn: "complete and including everything that is necessary",
    translationUz: "keng qamrovli, to'liq",
    exampleSentence: "She wrote a comprehensive review of modern teaching methods.",
    exampleTranslationUz: "U zamonaviy o'qitish usullari bo'yicha keng qamrovli sharh yozdi.",
  },
  {
    word: "consequently",
    transcription: "/ˈkɒn.sɪ.kwənt.li/",
    partOfSpeech: "adverb",
    definitionEn: "as a result; therefore",
    translationUz: "natijada, binobarin",
    exampleSentence: "He practiced daily; consequently, his speaking fluency improved rapidly.",
    exampleTranslationUz: "U har kuni mashq qildi; natijada nutq ravonligi tez yaxshilandi.",
  },
  {
    word: "contradict",
    transcription: "/ˌkɒn.trəˈdɪkt/",
    partOfSpeech: "verb",
    definitionEn: "to say the opposite of what someone else has said",
    translationUz: "zid kelmoq, inkor etmoq",
    exampleSentence: "The latest survey results contradict earlier assumptions.",
    exampleTranslationUz: "So'nggi so'rovnoma natijalari avvalgi taxminlarga zid keladi.",
  },
  {
    word: "crucial",
    transcription: "/ˈkruː.ʃəl/",
    partOfSpeech: "adjective",
    definitionEn: "extremely important because it affects the final result",
    translationUz: "hal qiluvchi, o'ta muhim",
    exampleSentence: "Consistent review is crucial for passing the CEFR B2 exam.",
    exampleTranslationUz:
      "Doimiy takrorlash CEFR B2 imtihonidan o'tish uchun hal qiluvchi ahamiyatga ega.",
  },
  {
    word: "deduce",
    transcription: "/dɪˈdʒuːs/",
    partOfSpeech: "verb",
    definitionEn: "to reach an answer or conclusion by thinking carefully about facts",
    translationUz: "xulosa chiqarmoq, anglamoq",
    exampleSentence: "You can often deduce the meaning of a word from its context.",
    exampleTranslationUz: "Ko'pincha so'zning ma'nosini kontekstdan anglab olish mumkin.",
  },
  {
    word: "demonstrate",
    transcription: "/ˈdem.ən.streɪt/",
    partOfSpeech: "verb",
    definitionEn: "to show or prove something clearly",
    translationUz: "namoyish etmoq, isbotlamoq",
    exampleSentence: "The experiment clearly demonstrates how visual cues aid memory.",
    exampleTranslationUz:
      "Tajriba vizual ishoralar xotiraga qanday yordam berishini aniq ko'rsatadi.",
  },
  {
    word: "diminish",
    transcription: "/dɪˈmɪn.ɪʃ/",
    partOfSpeech: "verb",
    definitionEn: "to become smaller, weaker, or less important",
    translationUz: "kamaymoq, pasaymoq",
    exampleSentence: "Without regular practice, vocabulary recall begins to diminish.",
    exampleTranslationUz: "Muntazam mashqsiz so'zlarni eslash qobiliyati pasaya boshlaydi.",
  },
  {
    word: "distinguish",
    transcription: "/dɪˈstɪŋ.ɡwɪʃ/",
    partOfSpeech: "verb",
    definitionEn: "to recognize the difference between two similar things",
    translationUz: "farqlamoq, ajratmoq",
    exampleSentence: "Learners must distinguish between formal and informal expressions.",
    exampleTranslationUz: "O'quvchilar rasmiy va norasmiy iboralarni farqlay olishlari kerak.",
  },
  {
    word: "elaborate",
    transcription: "/ɪˈlæb.ə.reɪt/",
    partOfSpeech: "verb",
    definitionEn: "to explain or describe something in more detail",
    translationUz: "batafsil tushuntirmoq",
    exampleSentence: "Could you elaborate on your main reason for choosing this career?",
    exampleTranslationUz:
      "Ushbu kasbni tanlashdagi asosiy sababingizni batafsil tushuntirib bera olasizmi?",
  },
  {
    word: "emphasize",
    transcription: "/ˈem.fə.saɪz/",
    partOfSpeech: "verb",
    definitionEn: "to give special importance or attention to something",
    translationUz: "ta'kidlamoq, urg'u bermoq",
    exampleSentence: "The examiner emphasized accuracy in grammatical structures.",
    exampleTranslationUz: "Imtihon oluvchi grammatik tuzilmalardagi aniqlikka urg'u berdi.",
  },
  {
    word: "enhance",
    transcription: "/ɪnˈhɑːns/",
    partOfSpeech: "verb",
    definitionEn: "to improve the quality, amount, or strength of something",
    translationUz: "yaxshilamoq, kuchaytirmoq",
    exampleSentence: "Listening to podcasts can significantly enhance your comprehension.",
    exampleTranslationUz:
      "Podkastlar tinglash tushunish qobiliyatingizni sezilarli darajada kuchaytirishi mumkin.",
  },
  {
    word: "equivalent",
    transcription: "/ɪˈkwɪv.əl.ənt/",
    partOfSpeech: "adjective",
    definitionEn: "equal in value, amount, meaning, or importance",
    translationUz: "teng, muqobil",
    exampleSentence: "Is there an Uzbek equivalent for this English idiom?",
    exampleTranslationUz: "Ushbu inglizcha iboraning o'zbekcha muqobili bormi?",
  },
  {
    word: "evaluate",
    transcription: "/ɪˈvæl.ju.eɪt/",
    partOfSpeech: "verb",
    definitionEn: "to carefully examine and judge the value or quality of something",
    translationUz: "baholamoq, qiymatini aniqlamoq",
    exampleSentence: "Students should evaluate credible sources before citing them.",
    exampleTranslationUz:
      "Talabalar manbalardan iqtibos keltirishdan oldin ularning ishonchliligini baholashlari kerak.",
  },
  {
    word: "feasible",
    transcription: "/ˈfiː.zə.bəl/",
    partOfSpeech: "adjective",
    definitionEn: "possible and practical to do easily or conveniently",
    translationUz: "amalga oshsa bo'ladigan, imkonli",
    exampleSentence: "Learning ten new words a day is a completely feasible goal.",
    exampleTranslationUz:
      "Kuniga o'nta yangi so'z o'rganish — mutlaqo amalga oshsa bo'ladigan maqsad.",
  },
  {
    word: "fluctuate",
    transcription: "/ˈflʌk.tʃu.eɪt/",
    partOfSpeech: "verb",
    definitionEn: "to change frequently from one level or amount to another",
    translationUz: "o'zgarib turmoq, tebranmoq",
    exampleSentence: "Energy prices tend to fluctuate during winter months.",
    exampleTranslationUz: "Qish oylarida energiya narxlari o'zgarib turishga moyil.",
  },
  {
    word: "inevitable",
    transcription: "/ɪˈnev.ɪ.tə.bəl/",
    partOfSpeech: "adjective",
    definitionEn: "certain to happen and impossible to avoid",
    translationUz: "muqarrar, qochib bo'lmaydigan",
    exampleSentence: "Making occasional mistakes is an inevitable part of language learning.",
    exampleTranslationUz: "Vaqti-vaqti bilan xato qilish til o'rganishning muqarrar qismidir.",
  },
];

const B2_SOCIETY_WORDS: SeedWord[] = [
  {
    word: "alleviate",
    transcription: "/əˈliː.vi.eɪt/",
    partOfSpeech: "verb",
    definitionEn: "to make pain, a problem, or suffering less severe",
    translationUz: "yengillashtirmoq, yumshatmoq",
    exampleSentence: "Public parks help alleviate stress in crowded cities.",
    exampleTranslationUz:
      "Jamoat bog'lari gavjum shaharlardagi stressni kamaytirishga yordam beradi.",
  },
  {
    word: "biodiversity",
    transcription: "/ˌbaɪ.əʊ.daɪˈvɜː.sə.ti/",
    partOfSpeech: "noun",
    definitionEn: "the variety of plant and animal life in the world or a habitat",
    translationUz: "biologik xilma-xillik",
    exampleSentence: "Protecting wetlands is essential for preserving local biodiversity.",
    exampleTranslationUz:
      "Botqoqliklarni muhofaza qilish mahalliy biologik xilma-xillikni saqlash uchun zarur.",
  },
  {
    word: "catalyst",
    transcription: "/ˈkæt.əl.ɪst/",
    partOfSpeech: "noun",
    definitionEn: "an event or person that causes a big change quickly",
    translationUz: "turtki, tezlashtiruvchi omil",
    exampleSentence: "Remote work became a catalyst for digital transformation.",
    exampleTranslationUz: "Masofaviy ish raqamli transformatsiya uchun turtki bo'ldi.",
  },
  {
    word: "conserve",
    transcription: "/kənˈsɜːv/",
    partOfSpeech: "verb",
    definitionEn: "to protect and prevent something from being wasted or damaged",
    translationUz: "asramoq, tejamoq",
    exampleSentence: "Smart irrigation systems help farmers conserve freshwater.",
    exampleTranslationUz:
      "Aqlli sug'orish tizimlari fermerlarga chuchuk suvni tejashga yordam beradi.",
  },
  {
    word: "controversial",
    transcription: "/ˌkɒn.trəˈvɜː.ʃəl/",
    partOfSpeech: "adjective",
    definitionEn: "causing a lot of disagreement or public debate",
    translationUz: "bahsli, tortishuvli",
    exampleSentence: "Congestion charges remain a controversial topic among commuters.",
    exampleTranslationUz:
      "Tirbandlik uchun to'lovlar yo'lovchilar orasida bahsli mavzu bo'lib qolmoqda.",
  },
  {
    word: "deteriorate",
    transcription: "/dɪˈtɪə.ri.ə.reɪt/",
    partOfSpeech: "verb",
    definitionEn: "to become worse in quality or condition",
    translationUz: "yomonlashmoq, buzilmoq",
    exampleSentence: "Air quality can deteriorate rapidly without strict emission laws.",
    exampleTranslationUz: "Qat'iy chiqindi qonunlarisiz havo sifati tez yomonlashishi mumkin.",
  },
  {
    word: "disparity",
    transcription: "/dɪˈspær.ə.ti/",
    partOfSpeech: "noun",
    definitionEn: "an unfair difference between two groups or conditions",
    translationUz: "tafovut, tengsizlik",
    exampleSentence:
      "Governments aim to reduce the digital disparity between urban and rural schools.",
    exampleTranslationUz:
      "Hukumatlar shahar va qishloq maktablari o'rtasidagi raqamli tafovutni kamaytirishga intiladi.",
  },
  {
    word: "embrace",
    transcription: "/ɪmˈbreɪs/",
    partOfSpeech: "verb",
    definitionEn: "to enthusiastically accept a new idea, change, or opportunity",
    translationUz: "mamnuniyat bilan qabul qilmoq",
    exampleSentence: "Young entrepreneurs quickly embrace emerging technologies.",
    exampleTranslationUz: "Yosh tadbirkorlar yangi texnologiyalarni tezda qabul qiladilar.",
  },
  {
    word: "exploit",
    transcription: "/ɪkˈsplɔɪt/",
    partOfSpeech: "verb",
    definitionEn: "to use someone or something unfairly for one's own advantage",
    translationUz: "suiste'mol qilmoq, foydalanmoq",
    exampleSentence: "Labor regulations exist to ensure companies do not exploit workers.",
    exampleTranslationUz:
      "Mehnat qoidalari kompaniyalar ishchilardan nohaq foydalanmasligini ta'minlash uchun mavjud.",
  },
  {
    word: "foster",
    transcription: "/ˈfɒs.tər/",
    partOfSpeech: "verb",
    definitionEn: "to encourage the development or growth of ideas or feelings",
    translationUz: "rivojlantirmoq, qo'llab-quvvatlamoq",
    exampleSentence: "Open discussions foster critical thinking in the classroom.",
    exampleTranslationUz: "Ochiq muhokamalar sinfda tanqidiy fikrlashni rivojlantiradi.",
  },
  {
    word: "incentive",
    transcription: "/ɪnˈsen.tɪv/",
    partOfSpeech: "noun",
    definitionEn: "something that encourages a person to act or work harder",
    translationUz: "rag'bat, undovchi omil",
    exampleSentence: "Tax breaks offer a strong incentive for installing solar panels.",
    exampleTranslationUz:
      "Soliq imtiyozlari quyosh panellarini o'rnatish uchun kuchli rag'bat beradi.",
  },
  {
    word: "infrastructure",
    transcription: "/ˈɪn.frə.strʌk.tʃər/",
    partOfSpeech: "noun",
    definitionEn: "the basic physical systems a country needs, such as roads and power",
    translationUz: "infratuzilma",
    exampleSentence: "Modern rail infrastructure reduces dependence on short-haul flights.",
    exampleTranslationUz:
      "Zamonaviy temir yo'l infratuzilmasi qisqa reyslarga bog'liqlikni kamaytiradi.",
  },
  {
    word: "integrate",
    transcription: "/ˈɪn.tɪ.ɡreɪt/",
    partOfSpeech: "verb",
    definitionEn: "to combine two or more things so they work together effectively",
    translationUz: "birlashtirmoq, uyg'unlashtirmoq",
    exampleSentence: "Schools are trying to integrate interactive tools into daily lessons.",
    exampleTranslationUz:
      "Maktablar interaktiv vositalarni kundalik darslarga uyg'unlashtirishga harakat qilmoqda.",
  },
  {
    word: "mitigate",
    transcription: "/ˈmɪt.ɪ.ɡeɪt/",
    partOfSpeech: "verb",
    definitionEn: "to make something harmful, unpleasant, or bad less severe",
    translationUz: "yumshatmoq, zararini kamaytirmoq",
    exampleSentence: "Planting urban trees helps mitigate the heat island effect.",
    exampleTranslationUz:
      "Shaharlarda daraxt ekish issiqlik oroli ta'sirini kamaytirishga yordam beradi.",
  },
  {
    word: "obstacle",
    transcription: "/ˈɒb.stə.kəl/",
    partOfSpeech: "noun",
    definitionEn: "something that blocks your way or makes progress difficult",
    translationUz: "to'siq, g'ov",
    exampleSentence: "Lack of affordable housing remains a major obstacle for young families.",
    exampleTranslationUz:
      "Arzon uy-joy yetishmasligi yosh oilalar uchun asosiy to'siq bo'lib qolmoqda.",
  },
  {
    word: "persistent",
    transcription: "/pəˈsɪs.tənt/",
    partOfSpeech: "adjective",
    definitionEn: "continuing firmly despite difficulty or lasting a long time",
    translationUz: "qat'iyatli, davomiy",
    exampleSentence: "Persistent effort matters more than natural talent alone.",
    exampleTranslationUz: "Qat'iyatli harakat yolg'iz tug'ma iste'doddan ko'ra muhimroqdir.",
  },
  {
    word: "plausible",
    transcription: "/ˈplɔː.zə.bəl/",
    partOfSpeech: "adjective",
    definitionEn: "seeming reasonable, likely, or believable",
    translationUz: "ishonarli, haqiqatga yaqin",
    exampleSentence: "She offered a plausible explanation for the drop in attendance.",
    exampleTranslationUz: "U davomat pasayishiga ishonarli izoh berdi.",
  },
  {
    word: "predominant",
    transcription: "/prɪˈdɒm.ɪ.nənt/",
    partOfSpeech: "adjective",
    definitionEn: "the most common, powerful, or noticeable",
    translationUz: "ustun, asosiy",
    exampleSentence: "English is the predominant language in international scientific journals.",
    exampleTranslationUz: "Ingliz tili xalqaro ilmiy jurnallarda ustun til hisoblanadi.",
  },
  {
    word: "resilient",
    transcription: "/rɪˈzɪl.jənt/",
    partOfSpeech: "adjective",
    definitionEn: "able to recover quickly from difficult conditions or setbacks",
    translationUz: "chidamli, tez tiklanuvchi",
    exampleSentence: "Resilient communities adapt quickly after economic shocks.",
    exampleTranslationUz: "Chidamli jamoalar iqtisodiy zarbalardan keyin tez moslashadi.",
  },
  {
    word: "scarce",
    transcription: "/skeəs/",
    partOfSpeech: "adjective",
    definitionEn: "not easy to find or get; available only in small amounts",
    translationUz: "tanqis, kamyob",
    exampleSentence: "Clean drinking water is becoming scarce in several arid regions.",
    exampleTranslationUz:
      "Bir qator qurg'oqchil hududlarda toza ichimlik suvi tanqis bo'lib bormoqda.",
  },
  {
    word: "substantial",
    transcription: "/səbˈstæn.ʃəl/",
    partOfSpeech: "adjective",
    definitionEn: "large in amount, value, or importance",
    translationUz: "salmoqli, katta, jiddiy",
    exampleSentence:
      "Solar power requires substantial upfront investment but lowers bills long term.",
    exampleTranslationUz:
      "Quyosh energiyasi dastlab salmoqli sarmoya talab qiladi, ammo uzoq muddatda xarajatlarni kamaytiradi.",
  },
  {
    word: "sustainable",
    transcription: "/səˈsteɪ.nə.bəl/",
    partOfSpeech: "adjective",
    definitionEn:
      "able to continue over time without harming the environment or exhausting resources",
    translationUz: "barqaror, ekologik jihatdan davomiy",
    exampleSentence: "Cycling networks support sustainable urban mobility.",
    exampleTranslationUz:
      "Velosiped yo'laklari tarmog'i barqaror shahar harakatlanishini qo'llab-quvvatlaydi.",
  },
  {
    word: "ubiquitous",
    transcription: "/juːˈbɪk.wɪ.təs/",
    partOfSpeech: "adjective",
    definitionEn: "seeming to be everywhere at the same time",
    translationUz: "hamma joyda mavjud, keng tarqalgan",
    exampleSentence: "Smartphones have become ubiquitous in modern daily life.",
    exampleTranslationUz:
      "Smartfonlar zamonaviy kundalik hayotda hamma joyda uchraydigan bo'lib qoldi.",
  },
  {
    word: "urbanization",
    transcription: "/ˌɜː.bən.aɪˈzeɪ.ʃən/",
    partOfSpeech: "noun",
    definitionEn: "the process by which more people move to live in cities",
    translationUz: "urbanizatsiya, shaharlarning kengayishi",
    exampleSentence: "Rapid urbanization creates new demands for public transport.",
    exampleTranslationUz:
      "Tez urbanizatsiya jamoat transportiga yangi talablarni keltirib chiqaradi.",
  },
  {
    word: "vulnerable",
    transcription: "/ˈvʌl.nər.ə.bəl/",
    partOfSpeech: "adjective",
    definitionEn: "weak and easily hurt physically, emotionally, or economically",
    translationUz: "zaif, himoyasiz, ta'sirchan",
    exampleSentence: "Coastal towns are especially vulnerable to rising sea levels.",
    exampleTranslationUz:
      "Sohilbo'yi shaharlari dengiz sathining ko'tarilishiga ayniqsa ta'sirchan.",
  },
];

async function upsertDeckWithWords(params: {
  slug: string;
  title: string;
  description: string;
  level: CefrLevel;
  topic: string;
  sortOrder: number;
  words: SeedWord[];
}) {
  const deck = await prisma.deck.upsert({
    where: { slug: params.slug },
    create: {
      slug: params.slug,
      title: params.title,
      description: params.description,
      level: params.level,
      topic: params.topic,
      isPublished: true,
      sortOrder: params.sortOrder,
      wordCount: params.words.length,
    },
    update: {
      title: params.title,
      description: params.description,
      level: params.level,
      topic: params.topic,
      isPublished: true,
      sortOrder: params.sortOrder,
      wordCount: params.words.length,
    },
  });

  for (const item of params.words) {
    const normalizedWord = item.word.trim().toLowerCase();
    await prisma.word.upsert({
      where: {
        deckId_normalizedWord: {
          deckId: deck.id,
          normalizedWord,
        },
      },
      create: {
        deckId: deck.id,
        word: item.word,
        normalizedWord,
        transcription: item.transcription,
        partOfSpeech: item.partOfSpeech,
        definitionEn: item.definitionEn,
        translationUz: item.translationUz,
        exampleSentence: item.exampleSentence,
        exampleTranslationUz: item.exampleTranslationUz,
      },
      update: {
        word: item.word,
        transcription: item.transcription,
        partOfSpeech: item.partOfSpeech,
        definitionEn: item.definitionEn,
        translationUz: item.translationUz,
        exampleSentence: item.exampleSentence,
        exampleTranslationUz: item.exampleTranslationUz,
      },
    });
  }
}

const DECK_CHUNK_SIZE = 60;

function toSeedWords(rows: VocabTuple[]): SeedWord[] {
  return rows.map(
    ([
      word,
      transcription,
      partOfSpeech,
      definitionEn,
      translationUz,
      exampleSentence,
      exampleTranslationUz,
    ]) => ({
      word,
      transcription,
      partOfSpeech,
      definitionEn,
      translationUz,
      exampleSentence,
      exampleTranslationUz,
    }),
  );
}

/** Splits a level's word list into evenly sized decks of at most DECK_CHUNK_SIZE words. */
async function upsertLevelDecks(params: {
  slugPrefix: string;
  titlePrefix: string;
  description: string;
  level: CefrLevel;
  topic: string;
  sortOrderStart: number;
  rows: VocabTuple[];
}) {
  const words = toSeedWords(params.rows);
  const parts = Math.max(1, Math.ceil(words.length / DECK_CHUNK_SIZE));
  const size = Math.ceil(words.length / parts);
  for (let i = 0; i < parts; i += 1) {
    await upsertDeckWithWords({
      slug: `${params.slugPrefix}-${i + 1}`,
      title: `${params.titlePrefix} (${i + 1}/${parts})`,
      description: params.description,
      level: params.level,
      topic: params.topic,
      sortOrder: params.sortOrderStart + i,
      words: words.slice(i * size, (i + 1) * size),
    });
  }
}

async function main() {
  console.log("Seeding B2 Words database...");

  // 1. Demo users matching DEV_PERSONA_TELEGRAM_IDS (never in production)
  if (process.env.VERCEL_ENV !== "production") {
    await prisma.user.upsert({
      where: { telegramId: BigInt(100000001) },
      create: {
        telegramId: BigInt(100000001),
        username: "superadmin_dev",
        firstName: "Asadbek",
        lastName: "SuperAdmin",
        role: Role.SUPER_ADMIN,
        placementLevel: CefrLevel.C1,
        placementScore: 19,
        streakCurrent: 12,
        streakLongest: 15,
        streakFreezes: 2,
      },
      update: {
        role: Role.SUPER_ADMIN,
      },
    });

    await prisma.user.upsert({
      where: { telegramId: BigInt(100000002) },
      create: {
        telegramId: BigInt(100000002),
        username: "admin_dev",
        firstName: "Dilnoza",
        lastName: "Admin",
        role: Role.ADMIN,
        placementLevel: CefrLevel.B2,
        placementScore: 15,
        streakCurrent: 5,
        streakLongest: 9,
      },
      update: {
        role: Role.ADMIN,
      },
    });

    await prisma.user.upsert({
      where: { telegramId: BigInt(100000003) },
      create: {
        telegramId: BigInt(100000003),
        username: "student_dev",
        firstName: "Sardor",
        lastName: "Talaba",
        role: Role.STUDENT,
        dailyGoalNew: 10,
        streakCurrent: 3,
        streakLongest: 3,
      },
      update: {},
    });
  }

  // 2. 50 CEFR B2 words across 2 core decks
  await upsertDeckWithWords({
    slug: "b2-academic-essentials",
    title: "B2 Akademik Asoslar",
    description: "CEFR B2 insho, maqola va akademik nutq uchun eng muhim 25 ta so'z.",
    level: CefrLevel.B2,
    topic: "Academic",
    sortOrder: 41,
    words: B2_ACADEMIC_WORDS,
  });

  await upsertDeckWithWords({
    slug: "b2-society-environment",
    title: "Jamiyat va Ekologiya (B2)",
    description: "Atrof-muhit, urbanizatsiya va ijtimoiy mavzulardagi 25 ta B2 so'z.",
    level: CefrLevel.B2,
    topic: "Society & Environment",
    sortOrder: 42,
    words: B2_SOCIETY_WORDS,
  });

  // 3. A1 - B2 level decks
  await upsertLevelDecks({
    slugPrefix: "a1-basics",
    titlePrefix: "A1 Asosiy so'zlar",
    description: "CEFR A1: kundalik hayotdagi eng zarur so'zlar.",
    level: CefrLevel.A1,
    topic: "Basics",
    sortOrderStart: 10,
    rows: A1_WORDS,
  });
  await upsertLevelDecks({
    slugPrefix: "a2-everyday",
    titlePrefix: "A2 Kundalik hayot",
    description: "CEFR A2: sayohat, xarid, salomatlik va ish bo'yicha so'zlar.",
    level: CefrLevel.A2,
    topic: "Everyday",
    sortOrderStart: 20,
    rows: A2_WORDS,
  });
  await upsertLevelDecks({
    slugPrefix: "b1-intermediate",
    titlePrefix: "B1 O'rta daraja",
    description: "CEFR B1: fikr bildirish, ta'lim, ish va texnologiya mavzulari.",
    level: CefrLevel.B1,
    topic: "Intermediate",
    sortOrderStart: 30,
    rows: B1_WORDS,
  });
  await upsertLevelDecks({
    slugPrefix: "b2-extended",
    titlePrefix: "B2 Kengaytirilgan",
    description: "CEFR B2: iqtisod, huquq, fan va mavhum tushunchalar.",
    level: CefrLevel.B2,
    topic: "Extended",
    sortOrderStart: 43,
    rows: B2_EXTRA_WORDS,
  });

  // 4. Gamification badges
  const badges = [
    {
      code: "FIRST_SESSION",
      titleUz: "Ilk qadam",
      descriptionUz: "Birinchi mashq sessiyasini yakunladingiz",
      iconName: "Sparkles",
      category: "milestone",
      threshold: 1,
    },
    {
      code: "STREAK_3",
      titleUz: "3 kunlik izchillik",
      descriptionUz: "Ketma-ket 3 kun davomida so'z takrorladingiz",
      iconName: "Flame",
      category: "streak",
      threshold: 3,
    },
    {
      code: "STREAK_7",
      titleUz: "Haftalik chempion",
      descriptionUz: "7 kunlik uzluksiz streak to'pladingiz",
      iconName: "Trophy",
      category: "streak",
      threshold: 7,
    },
    {
      code: "STREAK_30",
      titleUz: "Temir intizom",
      descriptionUz: "30 kun uzluksiz mashq qildingiz",
      iconName: "Crown",
      category: "streak",
      threshold: 30,
    },
    {
      code: "WORDS_50",
      titleUz: "50 so'z ustasi",
      descriptionUz: "50 ta so'zni muvaffaqiyatli o'zlashtirdingiz",
      iconName: "BookOpen",
      category: "mastery",
      threshold: 50,
    },
    {
      code: "LEECH_SLAYER",
      titleUz: "Qiyinchilik yenguvchisi",
      descriptionUz: "Qiyin so'zni (leech) muvaffaqiyatli yod oldingiz",
      iconName: "ShieldCheck",
      category: "mastery",
      threshold: 1,
    },
  ];

  for (const badge of badges) {
    await prisma.badge.upsert({
      where: { code: badge.code },
      create: badge,
      update: {
        titleUz: badge.titleUz,
        descriptionUz: badge.descriptionUz,
        iconName: badge.iconName,
        category: badge.category,
        threshold: badge.threshold,
      },
    });
  }

  console.log("Seed completed: 3 demo users, 2 decks (50 B2 words), 6 badges.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
