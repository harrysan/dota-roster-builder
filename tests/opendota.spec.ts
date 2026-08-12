import { describe, it, expect } from "vitest";
import {
  mapHeroes,
  mapPlayers,
  buildComfort,
  buildMatchups,
} from "../app/utils/opendota";

describe("OpenDota mapping", () => {
  it("maps hero stats to the Hero model", () => {
    const heroes = mapHeroes([
      {
        id: 102,
        name: "npc_dota_hero_faceless_void",
        localized_name: "Faceless Void",
        img: "",
        icon: "",
        pro_win: 100,
        pro_pick: 200,
        pro_ban: 50,
        winrate: 52,
        pick: 20,
        ban: 10,
        primary_attr: "agi",
        roles: ["Carry", "Escape", "Initiator"],
      },
    ]);

    expect(heroes).toHaveLength(1);
    const hero = heroes[0]!;
    expect(hero.id).toBe("h-102");
    expect(hero.name).toBe("Faceless Void");
    expect(hero.positions).toContain(1);
    expect(hero.meta).toBeGreaterThanOrEqual(0);
    expect(hero.meta).toBeLessThanOrEqual(100);
    expect(hero.composition.teamfight).toBeGreaterThan(0);
  });

  it("filters out the base hero placeholder", () => {
    const heroes = mapHeroes([
      {
        id: 0,
        name: "npc_dota_hero_base",
        localized_name: "npc_dota_hero_base",
        img: "",
        icon: "",
        pro_win: 0,
        pro_pick: 0,
        pro_ban: 0,
        winrate: 0,
        pick: 0,
        ban: 0,
        primary_attr: "all",
        roles: [],
      },
    ]);
    expect(heroes).toHaveLength(0);
  });

  it("maps pro players to the ProPlayer model", () => {
    const players = mapPlayers([
      {
        account_id: 12345,
        name: "Yatoro",
        country_code: "UA",
        fantasy_role: 1,
        team_id: 1,
        team_name: "Team Spirit",
        is_pro: true,
        is_locked: false,
        last_match_time: 1700000000,
      },
    ]);

    expect(players).toHaveLength(1);
    const player = players[0]!;
    expect(player.id).toBe("p-12345");
    expect(player.nickname).toBe("Yatoro");
    expect(player.team).toBe("Team Spirit");
    expect(player.rating).toBeGreaterThanOrEqual(50);
    expect(player.rating).toBeLessThanOrEqual(97);
    expect(player.price).toBeGreaterThan(0);
  });

  it("distributes pro players across all five positions", () => {
    const players = mapPlayers(
      Array.from({ length: 50 }, (_, i) => ({
        account_id: 1000 + i,
        name: `Player ${i}`,
        country_code: "US",
        fantasy_role: 0,
        team_id: 1,
        team_name: "Team",
        is_pro: true,
        is_locked: false,
        last_match_time: 1700000000,
      }))
    );

    expect(players).toHaveLength(50);
    const positions = new Set(players.map((p) => p.primaryPosition));
    // Every position 1-5 must have at least one candidate.
    for (let pos = 1; pos <= 5; pos++) {
      expect(positions.has(pos as never)).toBe(true);
    }
  });

  it("filters out non-pro players", () => {
    const players = mapPlayers([
      {
        account_id: 1,
        name: null,
        country_code: null,
        fantasy_role: 0,
        team_id: null,
        team_name: null,
        is_pro: false,
        is_locked: false,
        last_match_time: 0,
      },
    ]);
    expect(players).toHaveLength(0);
  });

  it("builds comfort entries for every player-hero pair", () => {
    const heroes = mapHeroes([
      {
        id: 102,
        name: "npc_dota_hero_faceless_void",
        localized_name: "Faceless Void",
        img: "",
        icon: "",
        pro_win: 100,
        pro_pick: 200,
        pro_ban: 50,
        winrate: 52,
        pick: 20,
        ban: 10,
        primary_attr: "agi",
        roles: ["Carry"],
      },
    ]);
    const players = mapPlayers([
      {
        account_id: 12345,
        name: "Yatoro",
        country_code: "UA",
        fantasy_role: 1,
        team_id: 1,
        team_name: "Team Spirit",
        is_pro: true,
        is_locked: false,
        last_match_time: 1700000000,
      },
    ]);

    const comfort = buildComfort(players, heroes);
    expect(comfort).toHaveLength(1);
    expect(comfort[0]!.playerId).toBe("p-12345");
    expect(comfort[0]!.heroId).toBe("h-102");
    expect(comfort[0]!.comfort).toBeGreaterThanOrEqual(0);
    expect(comfort[0]!.comfort).toBeLessThanOrEqual(100);
  });

  it("builds matchup entries between distinct heroes", () => {
    const heroes = mapHeroes([
      {
        id: 102,
        name: "npc_dota_hero_faceless_void",
        localized_name: "Faceless Void",
        img: "",
        icon: "",
        pro_win: 100,
        pro_pick: 200,
        pro_ban: 50,
        winrate: 52,
        pick: 20,
        ban: 10,
        primary_attr: "agi",
        roles: ["Carry"],
      },
      {
        id: 103,
        name: "npc_dota_hero_storm_spirit",
        localized_name: "Storm Spirit",
        img: "",
        icon: "",
        pro_win: 100,
        pro_pick: 200,
        pro_ban: 50,
        winrate: 50,
        pick: 20,
        ban: 10,
        primary_attr: "int",
        roles: ["Mid", "Nuker"],
      },
    ]);

    const matchups = buildMatchups(heroes);
    expect(matchups).toHaveLength(2);
    for (const m of matchups) {
      expect(m.heroId).not.toBe(m.counters);
      expect(m.advantage).toBeGreaterThanOrEqual(0);
      expect(m.advantage).toBeLessThanOrEqual(100);
    }
  });
});
