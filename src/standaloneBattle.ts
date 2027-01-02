// Standalone spaceship-battle version (battle.html).
//
// Storage isolation: every key of the standalone version carries this
// prefix, so it can never read or overwrite the main app's progress
// (coins, ownedShips, selectedShip, battleBestScore, ...). The main app
// keeps using its original unprefixed keys, unchanged.
export const STANDALONE_PREFIX = "battleOnly:";

// --- Coin economy of the standalone version ---
// In the main app coins mostly come from the daily mission, so ship prices
// there reach 12,000. Here coins come only from the battle itself, so
// prices and awards are recalibrated together: clearing a stage should
// roughly buy the next spaceship (the one recommended for the next stage),
// with at most one repeat run in between.
//
// Income estimate for a first clear of stage s (killing most enemies):
//   first-clear bonus (below)
//   + score coins: 1 coin per 100 points. A full stage scores roughly
//     (81 + 9s) enemies x ~110 points + boss 1500 + 500s, i.e. about
//     119 coins on stage 1 up to about 238 on stage 9.
//   + wave coins: 2s per completed wave, 9 waves = 18s (18..162).
//   + coin bonuses dropped by enemies: about 19..34 expected.
// Cumulative estimate vs cumulative ship prices:
//   after stage 1: ~236 earned, next ship 150
//   after stage 3: ~1053 earned, ships so far 950
//   after stage 5: ~2790 earned, ships so far 2750
//   after stage 7: ~5987 earned, ships so far 5950
//   after stage 9: ~11372 earned, all ships 10950
// Real runs earn a bit less (enemies that pass, missed bonuses), which the
// repeat rewards below cover: a repeat boss win pays 25 x stage on top of
// the score/wave/drop coins of that run.
export const STANDALONE_SHIP_PRICES = [
  0, 150, 300, 500, 750, 1050, 1400, 1800, 2250, 2750,
];
export const STANDALONE_FIRST_CLEAR_BONUS = [
  80, 140, 260, 460, 720, 1050, 1450, 1950, 2600, 3400,
];
export const STANDALONE_REPEAT_BOSS_COINS_PER_STAGE = 25;
export const STANDALONE_WAVE_COINS_PER_STAGE = 2;
export const STANDALONE_SCORE_POINTS_PER_COIN = 100;
export const STANDALONE_COIN_BONUS_VALUE = 10;
