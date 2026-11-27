import IPC, { type IpcReturn } from "@/ipc";
import { leagueSelectRef } from ".";
import { leagues } from "./APIdata";

export function setLeagueSelect(league: string) {
  const config = window.ipc.sendSync(IPC.GET_CONFIG);
  persistLeagueSelect(league, config);
}

function persistLeagueSelect(league: string, config: IpcReturn<typeof IPC.GET_CONFIG>) {
  leagueSelectRef.value = league;
  window.ipc.send(
    IPC.SET_CONFIG,
    JSON.stringify({
      ...config,
      league,
    }),
  );
}

export function loadLeagues() {
  const config = window.ipc.sendSync(IPC.GET_CONFIG);
  const configuredLeague = config.league;
  const league = leagues.includes(configuredLeague)
    ? configuredLeague
    : (leagues.find((value) => !value.match("^(標準|殘暴|專家)")) ?? leagues[0] ?? "");

  persistLeagueSelect(league, config);
}
