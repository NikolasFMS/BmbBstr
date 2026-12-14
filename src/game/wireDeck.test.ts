import test from 'node:test';
import assert from 'node:assert/strict';
import { generateGameSetup, drawRandomEquipmentCards } from './wireDeck';

test('Mission 1 generates 24 blue wires (1..6) and distributes to 4 players', () => {
  const setup = generateGameSetup({
    missionId: 1,
    blueMax: 6,
    yellowCount: 0,
    yellowPool: 0,
    redCount: 0,
    redPool: 0,
    playerCount: 4,
  });

  assert.equal(setup.totalBlueWires, 24);
  assert.equal(setup.totalYellowWires, 0);
  assert.equal(setup.totalRedWires, 0);
  assert.equal(setup.players.length, 4);

  // 4 players have 1 stand each (4 stands total), 24 / 4 = 6 wires each
  let totalWiresDealt = 0;
  for (const player of setup.players) {
    assert.equal(player.stands.length, 1);
    const stand = player.stands[0];
    assert.equal(stand.wires.length, 6);
    totalWiresDealt += stand.wires.length;

    // Check ascending order
    for (let i = 0; i < stand.wires.length - 1; i++) {
      assert.ok(
        stand.wires[i].value <= stand.wires[i + 1].value,
        `Stand wires must be in ascending order: ${stand.wires[i].value} <= ${stand.wires[i + 1].value}`
      );
    }
  }
  assert.equal(totalWiresDealt, 24);
});

test('Mission 2 includes 2 yellow wires and sorts decimal values correctly', () => {
  const setup = generateGameSetup({
    missionId: 2,
    blueMax: 8,
    yellowCount: 2,
    yellowPool: 2,
    redCount: 0,
    redPool: 0,
    playerCount: 3,
  });

  assert.equal(setup.totalBlueWires, 32);
  assert.equal(setup.totalYellowWires, 2);
  assert.equal(setup.totalRedWires, 0);
  // 3 players: Captain has 2 stands, others have 1 -> 4 stands total
  assert.equal(setup.players.length, 3);
  assert.equal(setup.players[0].stands.length, 2);
  assert.equal(setup.players[1].stands.length, 1);
  assert.equal(setup.players[2].stands.length, 1);

  const totalWires = 32 + 2;
  const allStands = setup.players.flatMap((p) => p.stands);
  const dealtSum = allStands.reduce((sum, s) => sum + s.wires.length, 0);
  assert.equal(dealtSum, totalWires);

  // Every stand must be strictly ascending
  for (const stand of allStands) {
    for (let i = 0; i < stand.wires.length - 1; i++) {
      assert.ok(stand.wires[i].value <= stand.wires[i + 1].value);
    }
  }
});

test('2 players duel setup gives 2 stands each (4 stands total) with duel overrides', () => {
  const setup = generateGameSetup({
    missionId: 4,
    blueMax: 12,
    yellowCount: 2,
    yellowPool: 2,
    redCount: 1,
    redPool: 1,
    playerCount: 2,
    duelYellow: 4,
    duelRed: 1,
  });

  assert.equal(setup.players.length, 2);
  assert.equal(setup.players[0].stands.length, 2);
  assert.equal(setup.players[1].stands.length, 2);

  // Yellow count is overridden to 4 in duel
  assert.equal(setup.totalYellowWires, 4);
  assert.equal(setup.totalRedWires, 1);
  assert.equal(setup.totalBlueWires, 48);

  const allStands = setup.players.flatMap((p) => p.stands);
  assert.equal(allStands.length, 4);

  // Total 48 + 4 + 1 = 53 wires
  const total = allStands.reduce((acc, s) => acc + s.wires.length, 0);
  assert.equal(total, 53);

  // Stand wire distribution is even (13, 13, 13, 14 or similar, diff <= 1)
  const lens = allStands.map((s) => s.wires.length);
  const minL = Math.min(...lens);
  const maxL = Math.max(...lens);
  assert.ok(maxL - minL <= 1);
});

test('Peg markers are properly tagged as unknown when pool > count', () => {
  const setup = generateGameSetup({
    missionId: 8,
    blueMax: 12,
    yellowCount: 2,
    yellowPool: 3, // "2 out of 3"
    redCount: 1,
    redPool: 2, // "1 out of 2"
    playerCount: 4,
  });

  const yellowPegs = setup.pegs.filter((p) => p.type === 'yellow');
  const redPegs = setup.pegs.filter((p) => p.type === 'red');

  assert.equal(yellowPegs.length, 3);
  assert.ok(yellowPegs.every((p) => p.isUnknownPool === true));

  assert.equal(redPegs.length, 2);
  assert.ok(redPegs.every((p) => p.isUnknownPool === true));

  // Between check: e.g. 2.1 -> betweenLeft 2, betweenRight 3
  for (const peg of setup.pegs) {
    assert.equal(peg.betweenLeft, Math.floor(peg.value));
    assert.equal(peg.betweenRight, Math.floor(peg.value) + 1);
  }

  // Real dealt count matches redCount (1) and yellowCount (2)
  const realRedPegs = redPegs.filter((p) => p.isRealDealt);
  assert.equal(realRedPegs.length, 1);
  const realYellowPegs = yellowPegs.filter((p) => p.isRealDealt);
  assert.equal(realYellowPegs.length, 2);
});

test('drawRandomEquipmentCards picks random cards equal to playerCount from mission pool', () => {
  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  
  // 2 players -> 2 cards
  const cards2 = drawRandomEquipmentCards(pool, 2);
  assert.equal(cards2.length, 2);
  assert.ok(cards2.every((c) => pool.includes(c)));
  assert.equal(new Set(cards2).size, 2);

  // 4 players -> 4 cards
  const cards4 = drawRandomEquipmentCards(pool, 4);
  assert.equal(cards4.length, 4);
  assert.ok(cards4.every((c) => pool.includes(c)));
  assert.equal(new Set(cards4).size, 4);

  // Empty pool -> 0 cards
  const empty = drawRandomEquipmentCards([], 4);
  assert.equal(empty.length, 0);
});

