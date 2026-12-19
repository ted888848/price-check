declare type ArrayValueType<T> = T extends (infer E)[] ? E : never;
interface HeistReward {
  name?: string;
  type: string;
  text: string;
  trans?: {
    text: string;
    disc: string;
  }[];
}
interface Item {
  id: string;
  label: string;
  entries: {
    type: string;
    text: string;
    unique?: ItemUniques[];
  }[];
}
interface ItemGem {
  id: "gems";
  label: string;
  entries: {
    type: string;
    text: string;
    trans?: {
      text: string;
      disc: string;
    }[];
  }[];
}

interface ParsedAPIitems {
  accessory: Item;
  armour: Item;
  card: Item;
  currency: Item;
  flask: Item;
  gem: ItemGem;
  jewel: Item;
  map: Item;
  weapon: Item;
  watchstones: Item;
  heistequipment: Item;
  heistmission: Item;
  logbook: Item;
  [key: string]: Item;
}
interface ParsedAPIMod {
  label: string;
  type: string;
  entries: {
    id: string;
    text: string;
    option?: {
      options: {
        id: number;
        text: string;
      }[];
    };
  }[];
  // mutiLines?: {
  //   id: string;
  //   text: string[];
  //   option?: {
  //     options: {
  //       id: number;
  //       text: string;
  //     }[];
  //   };
  // }[];
}
interface ParsedAPIMods {
  pseudo: ParsedAPIMod;
  explicit: ParsedAPIMod;
  implicit: ParsedAPIMod;
  fractured: ParsedAPIMod;
  enchant: ParsedAPIMod;
  crafted: ParsedAPIMod;
  temple: ParsedAPIMod;
  forbiddenJewel: ParsedAPIMod;
  sanctum: ParsedAPIMod;
  necropolis: ParsedAPIMod;
  imbued?: ParsedAPIMod; //3.28
  veiled?: ParsedAPIMod; //3.28
}
interface Static {
  id: string;
  text: string;
  image?: string;
}
interface ItemStat {
  id: string;
  text: string[] | string;
  type?: string;
  min?: number;
  max?: number;
  disabled?: boolean;
  value?: {
    min?: number;
    max?: number;
    option?: number;
  };
  lowerBound?: number;
  upperBound?: number;
  searchWithEmptyValue?: boolean;
}

type TRarityOptions = [
  {
    readonly value?: undefined;
    readonly label: "任何";
  },
  {
    readonly value: "normal";
    readonly label: "普通";
  },
  {
    readonly value: "magic";
    readonly label: "魔法";
  },
  {
    readonly value: "rare";
    readonly label: "稀有";
  },
  {
    readonly value: "unique";
    readonly label: "傳奇";
  },
  {
    readonly value: "nonunique";
    readonly label: "非傳奇";
  },
];
type ItemValue = {
  min?: number;
  max?: number;
  search: boolean;
};
type SecondaryCurrency = "chaos" | "exalted";
interface ParsedItem {
  baseType: string; //物品基底
  type: {
    //物品類型
    text: string;
    option?: string;
    searchByType: boolean;
  };
  name?: string; //物品名稱
  uniques: ItemUniques[];
  raritySearch: TRarityOptions[number];
  rarity: string;
  itemLevel?: ItemValue;
  mapTier?: ItemValue;
  gemLevel?: ItemValue;
  altQType?: number;
  vaalVer?: boolean;
  vaalBaseType?: string;
  requireLevel?: number;
  requireInt?: number;
  requireStr?: number;
  requireDex?: number;
  isWeaponOrArmor: boolean;
  isCorrupt?: boolean;
  isDoubleCorrupt?: boolean;
  isIdentify?: boolean;
  isFractured?: boolean;
  isSynthesized?: boolean;
  isMirrored?: boolean;
  blightedMap?: boolean;
  UberBlightedMap?: boolean;
  quality: ItemValue;
  phyDamage?: {
    min: number;
    max: number;
  };
  eleDamage?: {
    min: number;
    max: number;
  };
  pDPS?: number;
  eDPS?: number;
  evasion?: number;
  armour?: number;
  energyShield?: number;
  critChance?: number;
  attackSpeed?: number;
  weaponArea?: number;
  stats: ItemStat[];
  influences: (ItemStat & { label: string })[];
  elderMap?: ItemStat;
  conquerorMap?: ItemStat;
  memoryMap?: boolean;
  autoSearch: boolean;
  searchExchange: {
    option: boolean;
    have: string[];
    want?: string[];
  };
  search6L?: boolean;
  isRGB?: boolean;
  onlyChaosOrExalted?: SecondaryCurrency;
  transGem?: {
    discriminator: string;
    option: string;
  };
  searchOnlineType: Config["searchOnlineType"];
  fetchCount: number;
  map_completion_reward?: string;
  socketCount?: ItemValue;
  isExcellenceItem?: boolean; //POE2
  inscribed?: {
    requirementItem?: string;
    searchRequirementItem?: boolean;
    rewardItem?: string;
  };
  // [key: string]: any;

  //3.27
  foulborn?: boolean;
  itemID?: string;
}

interface ItemUniques {
  text: string;
  name?: string;
}
type hotkeyType = "type-in-chat";
type POEVersion = "1" | "2";
interface OcrRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}
interface OcrResult {
  name: string;
  x: number;
  y: number;
}
interface OcrResultWithPrice extends OcrResult {
  price: {
    divine?: number | null;
    exalted?: number | null;
    chaos?: number | null;
    divineEquivalentInChaos?: number | null;
    chaosEquivalentInDivine?: number | null;
  };
}
interface OcrRecognizedLine {
  text: string;
  centerY: number;
}

interface TWidgetBase {
  id: string;
  type: string;
  name?: string;
  x: number;
  y: number;
  show: boolean;
}
interface TWidgetRegex extends TWidgetBase {
  type: "regex";
  list: {
    regex: string;
    id: string;
  }[];
}
interface Config {
  characterName: string;
  searchExchangePrefer: "divine&(C or Ex)" | "chaos" | "divine" | "exalted";
  POESESSID: string;
  searchTwoWeekOffline?: boolean;
  priceCheckHotkey: string;
  ocrHotkey: string;
  ocrRegion?: OcrRegion | null;
  ocrDisplayDuration?: number;
  settingHotkey: string;
  shortcuts: {
    hotkey: string;
    type: hotkeyType;
    outputText: string;
  }[];
  league: string;
  poeVersion: POEVersion;
  searchOnlineType: "online" | "1week" | "securable" | "all";
  prevPriceCheckHotkey?: string;
  autoSearchStackableItems?: boolean;
  widgets?: TWidgetRegex[];
  enableAutoEnableUniqueMods?: boolean;
}

interface APIStaticItem {
  id: string;
  label: null | string;
  entries: {
    id: string;
    text: string;
    image?: string;
  }[];
}
interface APIStatic {
  result: APIStaticItem[];
}
interface APIItems {
  result: APIItem[];
}

interface APIItem {
  id: string;
  label: string;
  entries: {
    name?: string;
    type: string;
    text: string;
    flags?: {
      unique: boolean;
    };
    disc?: "alt_x" | "alt_y" | "atlasofworlds" | "blighted" | "original" | "theawakening" | "uberblighted" | "warfortheatlas";
  }[];
}
type StatsID =
  | "crafted"
  | "crucible"
  | "delve"
  | "enchant"
  | "explicit"
  | "fractured"
  | "implicit"
  | "pseudo"
  | "sanctum"
  | "scourge"
  | "ultimatum"
  | "veiled"
  | "necropolis";
interface APIStats {
  result: APIStatsItem[];
}

interface APIStatsItem {
  id: StatsID;
  label: string;
  entries: {
    id: string;
    text: string;
    type: StatsID;
    option?: {
      options: {
        id: number;
        text: string;
      }[];
    };
  }[];
}

interface APILeagues {
  result: {
    id: string;
    realm: string;
    text: string;
  }[];
}

interface ItemTranslation {
  type: "Unique" | "Monster" | "BaseType" | "Class" | string;
  us: string;
  lang: string; //TW
}

interface POEDBItemTranslationResponse {
  code: number;
  size: number;
  data: ItemTranslation[];
}
