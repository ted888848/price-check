import { app } from "electron"; //, shell
import { match } from "ts-pattern";
import { config } from "./config";
import { GGCapi } from "./lib/api";
import { getStore, setStore } from "./store";

function setupItemEntries(itemArray: APIItem["entries"], heistReward: HeistReward[]) {
  const itemBaseType: Item["entries"] = [];
  try {
    itemArray.slice().forEach((item) => {
      let tempItem = itemBaseType.find((element) => element.type === item.type);
      if (!tempItem) {
        tempItem = {
          type: item.type,
          text: item.type,
          unique: [],
        };
      }
      if (item.flags?.unique === true) {
        tempItem.unique ||= [];
        tempItem.unique.push({
          name: item.name,
          text: item.text,
        });
        if (item.name?.startsWith("贗品")) {
          heistReward.push({
            name: item.name,
            type: item.type,
            text: item.text,
          });
        }
      }
      itemBaseType.push(tempItem);
    });
  } catch (e) {
    console.error(e);
  }
  return itemBaseType;
}
function parseGams(gemEntries: APIItem["entries"]) {
  const result: ItemGem["entries"] = [];
  gemEntries.forEach((gem) => {
    if (gem.disc && !gem.disc.startsWith("alt_")) return;
    if (gem.disc && gem.disc.startsWith("alt_")) {
      const sameTypeGem = result.find((resultGem) => resultGem.type === gem.type);
      if (sameTypeGem) {
        sameTypeGem.trans ||= [];
        sameTypeGem.trans.push({
          text: gem.text,
          disc: gem.disc,
        });
      } else {
        result.push({
          type: gem.type,
          text: gem.type,
          trans: [
            {
              text: gem.text,
              disc: gem.disc,
            },
          ],
        });
      }
    } else {
      result.push({
        type: gem.type,
        text: gem.type,
        trans: [],
      });
    }
  });
  return result;
}
function setupAPIItems(itemsJson: APIItems) {
  const APIitems: Partial<ParsedAPIitems> = {};
  const heistReward: HeistReward[] = [];
  itemsJson.result.forEach((itemGroup) => {
    const groupID = itemGroup.id as keyof ParsedAPIitems;
    match(groupID)
      .with("accessory", "armour", "flask", "jewel", "weapon", "watchstones", "heistequipment", "heistmission", "logbook", (id) => {
        APIitems[id] = {
          id: itemGroup.id,
          label: itemGroup.label,
          entries: setupItemEntries(itemGroup.entries, heistReward),
        };
      })
      .with("map", () => {
        APIitems[groupID] = {
          id: itemGroup.id,
          label: itemGroup.label,
          entries: setupItemEntries(
            itemGroup.entries.filter((ele) => ele.disc === "warfortheatlas"),
            heistReward,
          ),
        };
      })
      .with("card", "currency", () => {
        APIitems[groupID] = itemGroup;
      })
      .with("gem", () => {
        APIitems[groupID] = {
          ...itemGroup,
          entries: parseGams(itemGroup.entries),
          id: "gems",
        };
        heistReward.push(...parseGams(itemGroup.entries));
      })
      .otherwise(() => {
        APIitems[groupID] = {
          ...itemGroup,
          entries: setupItemEntries(itemGroup.entries, heistReward),
          id: groupID as string,
        };
      });
  });
  return {
    APIitems,
    heistReward,
  };
}
// function checkNewline(statsGroup: APIStatsItem) {
//   const mutiLines: ParsedAPIMod['mutiLines'] = []
//   statsGroup.entries.forEach((stat: any) => {
//     if (stat.text.includes('\n')) {
//       const lines = stat.text.split('\n')
//       mutiLines.push({
//         ...stat, id: stat.id, text: lines
//       })
//     }
//   })
//   if (mutiLines.length) return mutiLines.slice()
//   return undefined
// }
function setupAPIMods(statsJson: APIStats) {
  const APImods: Partial<ParsedAPIMods> = {};
  statsJson.result.forEach((statsGroup) => {
    match(statsGroup.id)
      .with("pseudo", () => {
        APImods.pseudo = {
          label: statsGroup.label,
          entries: statsGroup.entries
            .filter((stat) => stat.text.indexOf("有房間：") === -1)
            .map((stat) => ({
              id: stat.id,
              text: stat.text,
              option: stat.option,
            })),
          type: "偽屬性",
        };
        APImods.temple = {
          label: statsGroup.label,
          entries: statsGroup.entries
            .filter((stat) => stat.text.indexOf("有房間：") > -1)
            .map((stat) => ({
              id: stat.id,
              text: stat.text.substring(4).replace(/（階級 [123]）/, ""),
              value: {
                option: 1,
              },
            })),
          type: "神廟",
        };
      })
      .with("explicit", () => {
        APImods.forbiddenJewel = {
          label: statsGroup.label,
          entries: statsGroup.entries.filter((ele) => /^若你在禁忌(烈焰|血肉)上有符合的詞綴，配置 #$/.test(ele.text)),
          type: "隨機",
        };
        APImods.explicit = {
          label: statsGroup.label,
          entries: statsGroup.entries.map((ele) => ({
            ...ele,
          })),
          type: "隨機",
        };
      })
      .with("implicit", () => {
        APImods.implicit = {
          label: statsGroup.label,
          entries: statsGroup.entries.map((ele) => ({
            ...ele,
          })),
          type: "固定",
        };
      })
      .with("fractured", () => {
        APImods.fractured = {
          label: statsGroup.label,
          entries: statsGroup.entries.map((ele) => ({
            ...ele,
          })),
          type: "破裂",
        };
      })
      .with("enchant", () => {
        APImods.enchant = {
          label: statsGroup.label,
          entries: statsGroup.entries.map((ele) => ({
            ...ele,
          })),
          type: "附魔",
        };
      })
      .with("crafted", () => {
        APImods.crafted = {
          label: statsGroup.label,
          entries: statsGroup.entries.map((ele) => ({
            ...ele,
          })),
          type: "工藝",
        };
      })
      .with("sanctum", () => {
        APImods.sanctum = {
          label: statsGroup.label,
          entries: statsGroup.entries.map((ele) => ({
            ...ele,
          })),
          type: "聖域",
        };
      })
      .with("necropolis", () => {
        APImods.necropolis = {
          label: statsGroup.label,
          entries: statsGroup.entries.map((ele) => ({
            ...ele,
          })),
          type: "棺材",
        };
      })
      .otherwise(() => {
        APImods[statsGroup.id as keyof ParsedAPIMods] = {
          label: statsGroup.label,
          entries: statsGroup.entries.map((ele) => ({
            ...ele,
          })),
          type: statsGroup.id,
        };
      });
  });
  return APImods;
}
function setupAPIStatic(data: APIStaticItem[]) {
  let APIStatic: Static[] = [];
  data.forEach((group) => {
    if (group.label?.match(/^地圖(（|\s\()/)) return;
    if (group.label === "命運卡") {
      group.entries = group.entries.map((ele) => ({
        ...ele,
        image:
          "/gen/image/WzI1LDE0LHsiZiI6IjJESXRlbXMvRGl2aW5hdGlvbi9JbnZlbnRvcnlJY29uIiwidyI6MSwiaCI6MSwic2NhbGUiOjF9XQ/f34bf8cbb5/InventoryIcon.png",
      }));
    }
    APIStatic = APIStatic.concat(structuredClone(group.entries));
  });
  return APIStatic;
}
async function getLeagues(poeVersion: POEVersion = "1") {
  const response = await GGCapi.get(`trade${poeVersion === "2" ? "2" : ""}/data/leagues`);
  const data = response.data as APILeagues;
  const leagues = data.result.map((l) => l.text);
  setStore("Leagues", leagues, poeVersion);
}
async function getItems(poeVersion: POEVersion = "1") {
  const response = await GGCapi.get(`trade${poeVersion === "2" ? "2" : ""}/data/items`);
  const data = response.data as APIItems;
  const { APIitems, heistReward } = setupAPIItems(data);

  setStore("APIitems", APIitems, poeVersion);
  setStore("heistReward", heistReward, poeVersion);
}
async function getStats(poeVersion: POEVersion = "1") {
  const response = await GGCapi.get(`trade${poeVersion === "2" ? "2" : ""}/data/stats`);
  const data = response.data as APIStats;
  setStore("APImods", setupAPIMods(data), poeVersion);
}
async function getStatic(poeVersion: POEVersion = "1") {
  const response = await GGCapi.get(`trade${poeVersion === "2" ? "2" : ""}/data/static`);
  const data = response.data as APIStatic;
  const _currencyImageUrl = data.result[0].entries;
  setStore("currencyImageUrl", _currencyImageUrl, poeVersion);
  setStore("APIStatic", setupAPIStatic(data.result), poeVersion);
}

export async function get1APIdata() {
  const result = await Promise.allSettled([getLeagues(), getItems(), getStatic(), getStats() /*, getItemNameTranslation()*/]);
  const error = result.find((entry) => entry.status === "rejected");
  if (error?.status === "rejected") throw error.reason;
  setStore("APIVersion", app.getVersion(), "1");
}

export async function get2APIdata() {
  const result = await Promise.allSettled([getLeagues("2"), getItems("2"), getStatic("2"), getStats("2") /*, getItemNameTranslation('2')*/]);
  const error = result.find((entry) => entry.status === "rejected");
  if (error?.status === "rejected") throw error.reason;
  setStore("APIVersion", app.getVersion(), "2");
}

function wasUpdatedToday(poeVersion: POEVersion) {
  const lastUpdatedAt = getStore("APIDataLastUpdated", poeVersion);
  if (typeof lastUpdatedAt !== "string") return false;
  const lastUpdatedDate = new Date(lastUpdatedAt);
  return !Number.isNaN(lastUpdatedDate.getTime()) && lastUpdatedDate.toDateString() === new Date().toDateString();
}

export async function getPOEApiData(force = false) {
  if (!force && wasUpdatedToday(config.poeVersion)) return;

  try {
    if (config.poeVersion === "1") {
      await get1APIdata();
    } else if (config.poeVersion === "2") {
      await get2APIdata();
    }
    setStore("APIDataLastUpdated", new Date().toISOString(), config.poeVersion);
  } catch (err: any) {
    throw new Error(err);
  }
}
