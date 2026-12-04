import { label } from "./pixel-font.js";
import { box, line } from "./pixels.js";
import { drawAlly, drawBlastZones, drawBurningRobot, drawCurrencyDrop, drawEffects, drawFrozenRobot, drawHandshake, drawPlayer, drawRobot, drawRobotTags, drawSupply, drawVisitor, drawWeapon } from "./sprites.js";

export const width = 1220;
export const height = 966;
const centerX = width / 2;
const floor = { left: 15, right: width - 15, top: 49, bottom: height - 32 };
const entryRoom = { left: -208, right: -8, top: 412, bottom: 924 };
const passage = { left: entryRoom.right - 16, right: floor.left + 18, top: entryRoom.bottom - 46, bottom: entryRoom.bottom - 6 };
const entryDoor = { left: -6, right: 6, top: passage.top, bottom: passage.bottom };
const entryCenterX = (entryRoom.left + entryRoom.right) / 2;
const entryDoorY = (entryDoor.top + entryDoor.bottom) / 2;
const worldLeft = entryRoom.left - 8;
const entranceDelay = 7000;
const entryTextY = entryRoom.top + 58;
const entryTextWidth = 156;
const entryFont = "500 9px system-ui, sans-serif";
let entranceTime = 0;
export let entrancePhase = "waiting";
const floorGrid = { x: 10, y: 41, tileWidth: 20, tileHeight: 19 };
export const door = { x: centerX, y: floor.bottom - 9 };
const breakAreaTop = 702;

const deskColumns = [326, 506, 686, 866];
const deskRows = [126, 270, 414, 558, 642];
export const stations = deskRows.flatMap(y => deskColumns.map(x => ({ x, y }))).map((position, index) => {
  const number = index + 1;
  return { ...position, number, id: "PC-" + String(number).padStart(2, "0") };
});

export const player = { x: entryCenterX, y: entryRoom.top + 22, facing: "south", moving: false, stride: 0, hp: 100, maxHp: 100, armor: 0, maxArmor: 100, radius: 4 };
export const noteSpots = [
  [573, 5], [655, 23], [566, 69], [654, 91], [610, -50], [608, 149],
].map(([x, offset]) => ({ x, y: breakAreaTop + offset, kind: "note" }));

export const tokenSpots = [
  [600, 778], [898, 858], [203, 784], [255, 505], [421, 360],
  [191, 229], [590, 93], [932, 234], [1128, 521], [981, 688],
].map(([x, y]) => ({ x, y, value: 5 }));

export const supplySpots = [
  { x: 635, y: 695, weaponId: "rifle", rounds: 12, unlock: true },
  { x: 179, y: 254, weaponId: "launcher", rounds: 4, unlock: true },
  { x: 907, y: 644, weaponId: "grenade", rounds: 2, unlock: true },
  { x: 1021, y: 481, weaponId: "flame", rounds: 10, unlock: true },
  { x: 1114, y: 266, weaponId: "bfg", rounds: 1, unlock: true },
  { x: 575, y: 805, weaponId: "freezer", rounds: 16, unlock: true },
  { x: 408, y: 523, weaponId: "rifle", rounds: 16 },
  { x: 272, y: 305, weaponId: "rifle", rounds: 16 },
  { x: 768, y: 82, weaponId: "rifle", rounds: 16 },
  { x: 150, y: 474, weaponId: "launcher", rounds: 6 },
  { x: 762, y: 498, weaponId: "launcher", rounds: 6 },
  { x: 970, y: 103, weaponId: "launcher", rounds: 6 },
  { x: 1074, y: 601, weaponId: "grenade", rounds: 2 },
  { x: 450, y: 74, weaponId: "grenade", rounds: 2 },
  { x: 1002, y: 288, weaponId: "flame", rounds: 12 },
  { x: 766, y: 653, weaponId: "flame", rounds: 12 },
  { x: 246, y: 601, weaponId: "flame", rounds: 12 },
  { x: 458, y: 480, weaponId: "freezer", rounds: 10 },
  { x: 925, y: 337, weaponId: "freezer", rounds: 10 },
  { x: 795, y: 680, weaponId: "freezer", rounds: 10 },
  { x: 550, y: 696, kind: "armor", amount: 25 },
  { x: 197, y: 479, kind: "armor", amount: 25 },
  { x: 611, y: 107, kind: "armor", amount: 50 },
  { x: 1110, y: 330, kind: "armor", amount: 50 },
  { x: 958, y: 792, kind: "armor", amount: 25 },
  { x: 301, y: 824, kind: "armor", amount: 25 },
  { x: 652, y: 755, kind: "medkit", amount: 10 },
  { x: 339, y: 518, kind: "medkit", amount: 25 },
  { x: 951, y: 538, kind: "medkit", amount: 50 },
  { x: 179, y: 692, kind: "medkit", amount: 50 },
  { x: 1008, y: 825, kind: "medkit", amount: 25 },
  { x: 607, y: 306, kind: "medkit", amount: 10 },
  { x: 253, y: 165, kind: "medkit", amount: 25 },
];

function item(kind, x, y, box) {
  return { kind, x, y, box: box.map((side, index) => side + (index % 2 ? y : x)) };
}

function kiosk(column, row, catalog) {
  const x = floorGrid.x + Math.floor((column + 0.5) * floorGrid.tileWidth);
  const y = floorGrid.y + Math.floor((row + 0.5) * floorGrid.tileHeight);
  return { ...item("kiosk", x, y, [-23, -7, 23, 12]), catalog };
}

const kiosks = [kiosk(32, 24, "ammo"), kiosk(27, 24, "medkits")];
export const tokenComputer = { ...item("token-pc", 540, 850, [-38, -7, 38, 17]), cost: 100 };
export const networkRacks = [[1029, 148], [1061, 148], [1093, 148], [1125, 148], [1111, 201], [1143, 201]]
  .map(([x, y]) => item("server", x, y, [-13, -13, 13, 15]));

const furniture = [
  // Archives and supply storage.
  item("shelf", 91, 130, [-34, -7, 34, 18]),
  item("shelf", 181, 130, [-34, -7, 34, 18]),
  item("crate", 74, 174, [-10, -5, 12, 10]),
  item("crate", 98, 174, [-10, -5, 12, 10]),
  item("plant", 215, 177, [-7, -2, 7, 7]),
  item("partition", 137, 209, [-76, -4, 76, 8]),
  item("shelf", 112, 358, [-34, -7, 34, 18]),
  item("shelf", 172, 400, [-34, -7, 34, 18]),
  item("crate", 82, 401, [-10, -5, 12, 10]),
  item("crate", 106, 401, [-10, -5, 12, 10]),
  item("plant", 198, 352, [-7, -2, 7, 7]),

  // Server racks and maintenance benches.
  ...networkRacks,
  item("crate", 1012, 210, [-10, -5, 12, 10]),
  item("table", 1038, 383, [-27, -10, 27, 17]),
  item("table", 1126, 383, [-27, -10, 27, 17]),
  item("shelf", 1115, 434, [-34, -7, 34, 18]),
  item("plant", 1013, 439, [-7, -2, 7, 7]),

  // Break area and entryway.
  item("sofa", 362, breakAreaTop + 32, [-36, -10, 36, 15]),
  item("sofa", 478, breakAreaTop + 32, [-36, -10, 36, 15]),
  item("table", 421, breakAreaTop + 83, [-27, -10, 27, 17]),
  item("plant", 323, breakAreaTop + 109, [-7, -2, 7, 7]),
  item("plant", 518, breakAreaTop + 109, [-7, -2, 7, 7]),
  item("sofa", 738, breakAreaTop + 32, [-36, -10, 36, 15]),
  item("sofa", 853, breakAreaTop + 32, [-36, -10, 36, 15]),
  item("table", 794, breakAreaTop + 83, [-27, -10, 27, 17]),
  item("plant", 897, breakAreaTop + 109, [-7, -2, 7, 7]),
  item("sofa", 139, door.y - 60, [-36, -10, 36, 15]),
  item("plant", 88, door.y - 53, [-7, -2, 7, 7]),
  item("shelf", 1072, door.y - 50, [-34, -7, 34, 18]),
  item("crate", 1131, door.y - 49, [-10, -5, 12, 10]),
  item("crate", 1154, door.y - 49, [-10, -5, 12, 10]),
  item("plant", 553, door.y - 28, [-7, -2, 7, 7]),
  item("plant", 667, door.y - 28, [-7, -2, 7, 7]),
  ...kiosks,
];

const obstacles = [
  { station: tokenComputer, bounds: tokenComputer.box },
  ...furniture.map(({ box: bounds }) => ({ bounds })),
  ...stations.flatMap(station => {
    const { x, y } = station;
    return [
      { station, bounds: [x - 34, y - 4, x + 34, y + 20] },
      { station, bounds: [x - 8, y + 20, x + 8, y + 34] },
    ];
  }),
];
export let workstationRevision = 0;

export function removeWorkstation(station) {
  if (!station || station.offline) return;
  station.offline = true;
  station.busy = false;
  workstationRevision++;
}

const fixedLayers = [
  ...furniture.filter(prop => prop.kind !== "server")
    .map(prop => ({ depth: prop.box[3], draw: (ctx, time) => drawFurniture(ctx, prop, time) })),
];

function inside(x, y, radius, bounds) {
  return x - radius >= bounds.left && x + radius <= bounds.right
    && y - radius >= bounds.top && y + radius <= bounds.bottom;
}

export function updateEntrance(elapsedMs) {
  if (entrancePhase === "waiting") {
    entranceTime += elapsedMs;
    if (entranceTime >= entranceDelay) {
      entrancePhase = "open";
      return "open";
    }
  } else if (entrancePhase === "open" && player.x - player.radius >= floor.left) {
    entrancePhase = "locked";
    return "locked";
  }
}

export function isWalkable(x, y, radius = 4, ignoredObstacle) {
  if (entrancePhase === "locked" && x - radius < entryDoor.right) return false;
  if (!inside(x, y, radius, floor) && !inside(x, y, radius, entryRoom) && !inside(x, y, radius, passage)) return false;
  if (entrancePhase !== "open" && x + radius > entryDoor.left && x - radius < entryDoor.right
    && y + radius > entryDoor.top && y - radius < entryDoor.bottom) return false;
  return !obstacles.some(({ station, bounds }) => {
    if (station?.offline || bounds === ignoredObstacle) return false;
    const [left, top, right, bottom] = bounds;
    return x + radius > left && x - radius < right && y + radius > top && y - radius < bottom;
  });
}

export function nearFree(x, y, radius) {
  if (isWalkable(x, y, radius)) return { x, y };
  for (let distance = 8; distance <= 56; distance += 8) {
    for (let index = 0; index < 8; index++) {
      const angle = index * Math.PI / 4;
      const point = { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance };
      if (isWalkable(point.x, point.y, radius)) return point;
    }
  }
  return null;
}

export function moveBody(body, dx, dy) {
  const x = body.x;
  const y = body.y;
  if (isWalkable(x + dx, y, body.radius)) body.x += dx;
  if (isWalkable(body.x, y + dy, body.radius)) body.y += dy;
  return x !== body.x || y !== body.y;
}

export function movePlayer(dx, dy, elapsed) {
  player.moving = false;
  if (!dx && !dy) return;

  const facingSideways = player.facing === "west" || player.facing === "east";
  const turnThreshold = facingSideways ? 1.12 : 1 / 1.12;
  player.facing = Math.abs(dy) > Math.abs(dx) * turnThreshold
    ? (dy < 0 ? "north" : "south")
    : (dx < 0 ? "west" : "east");
  const step = elapsed * 107 / Math.max(1, Math.hypot(dx, dy));
  player.moving = moveBody(player, dx * step, dy * step);
  if (player.moving) player.stride += elapsed;
}

export function nearestInteraction(note) {
  if (Math.hypot(player.x - note.x, player.y - note.y) < 23) return note;
  return (!tokenComputer.offline && Math.abs(player.x - tokenComputer.x) <= 35
      && player.y >= tokenComputer.y + 20 && player.y <= tokenComputer.y + 47 ? tokenComputer : undefined)
    ?? kiosks.find(kiosk => Math.abs(player.x - kiosk.x) <= 27 && player.y >= kiosk.y + 13 && player.y <= kiosk.y + 36)
    ?? stations.find(station => !station.offline && !station.busy && Math.abs(player.x - station.x) <= 29
    && player.y >= station.y + 20 && player.y <= station.y + 53);
}

function followTarget(position, center, margin, minimum, maximum) {
  const target = Math.max(center - margin, Math.min(center + margin, position));
  return Math.max(minimum, Math.min(maximum, target));
}

export function createRenderer(canvas, minimap, rules, systems) {
  const context = canvas.getContext("2d");
  const minimapContext = minimap.getContext("2d");
  const backdrop = document.createElement("canvas");
  backdrop.width = width - worldLeft;
  backdrop.height = height;
  const backdropContext = backdrop.getContext("2d");
  backdropContext.translate(-worldLeft, 0);
  drawOffice(backdropContext, systems);
  drawEntryRoom(backdropContext);
  const entryLines = layoutEntryRules(backdropContext, rules);

  const camera = { x: 0, y: 0, w: 0, h: 0 };
  let cssWidth = 0;
  let cssHeight = 0;
  let previousZoom;
  let previousTargetX = 0;
  let previousTargetY = 0;
  function follow(elapsed, snap, zoom = 1) {
    if (canvas.clientWidth !== cssWidth || canvas.clientHeight !== cssHeight || zoom !== previousZoom) {
      cssWidth = canvas.clientWidth;
      cssHeight = canvas.clientHeight;
      previousZoom = zoom;
      const baseScale = Math.max(2, Math.ceil(Math.max(cssWidth / 490, cssHeight / 460)));
      const scale = baseScale * zoom;
      camera.w = Math.max(1, Math.round(cssWidth / scale));
      camera.h = Math.max(1, Math.round(cssHeight / scale));
      snap = true;
    }
    const deadZone = snap ? 0 : Math.max(0, 1 - zoom);
    const targetX = followTarget(camera.x, player.x - camera.w / 2, camera.w * deadZone, worldLeft, width - camera.w);
    const targetY = followTarget(camera.y, player.y - camera.h / 2 - 8, camera.h * deadZone, 0, height - camera.h);
    if (snap || zoom < 1) {
      camera.x = targetX;
      camera.y = targetY;
    } else if (elapsed > 0) {
      const decay = 12 * elapsed;
      const followRate = -Math.expm1(-decay);
      // Follow the target's motion across the frame so varying frame times don't change the lag.
      const movementRate = 1 - followRate / decay;
      camera.x += (previousTargetX - camera.x) * followRate + (targetX - previousTargetX) * movementRate;
      camera.y += (previousTargetY - camera.y) * followRate + (targetY - previousTargetY) * movementRate;
    }
    previousTargetX = targetX;
    previousTargetY = targetY;
  }

  function worldPoint(clientX, clientY) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: Math.round(camera.x) + (clientX - bounds.left) * camera.w / bounds.width,
      y: Math.round(camera.y) + (clientY - bounds.top) * camera.h / bounds.height,
    };
  }

  function screenPoint(x, y) {
    return {
      x: (x - Math.round(camera.x)) * cssWidth / camera.w,
      y: (y - Math.round(camera.y)) * cssHeight / camera.h,
    };
  }

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  function draw({ nearby, visited, note, action, time }) {
    const shake = reduceMotion.matches ? 0 : action.shake * 7;
    const offsetX = Math.round(Math.sin(time * 74) * shake);
    const offsetY = Math.round(Math.cos(time * 59) * shake);
    const left = Math.round(camera.x);
    const top = Math.round(camera.y);
    const entryVisible = left < passage.right && left + camera.w > worldLeft
      && top < entryRoom.bottom + 8 && top + camera.h > entryRoom.top - 8;
    // Keep floor lettering smooth at screen resolution while the room is visible.
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const bitmapWidth = entryVisible ? Math.max(camera.w, Math.round(cssWidth * density)) : camera.w;
    const bitmapHeight = entryVisible ? Math.max(camera.h, Math.round(cssHeight * density)) : camera.h;
    if (canvas.width !== bitmapWidth) canvas.width = bitmapWidth;
    if (canvas.height !== bitmapHeight) canvas.height = bitmapHeight;
    canvas.classList.toggle("entry-view", entryVisible);
    context.setTransform(bitmapWidth / camera.w, 0, 0, bitmapHeight / camera.h, 0, 0);
    context.imageSmoothingEnabled = false;
    const weapon = action.armed ? action.weapon : null;
    // Snap to the pixel grid after projecting the player into the camera view.
    const visiblePlayer = {
      ...player,
      x: left + Math.round(player.x - camera.x),
      y: top + Math.round(player.y - camera.y),
      outfit: action.outfitRemaining > 0,
    };
    const visibleAim = weapon && {
      ...action.aim,
      x: action.aim.x + visiblePlayer.x - player.x,
      y: action.aim.y + visiblePlayer.y - player.y,
    };
    box(context, "#101915", 0, 0, camera.w, camera.h);
    context.save();
    context.translate(-left + offsetX, -top + offsetY);
    context.drawImage(backdrop, worldLeft, 0);
    if (entryVisible) {
      drawEntryRules(context, entryLines);
      drawEntryDoor(context);
    }
    if (action.pending.some(event => event.blast)) {
      context.save();
      context.beginPath();
      context.rect(floor.left, floor.top, floor.right - floor.left, floor.bottom - floor.top);
      context.clip();
      drawBlastZones(context, action.pending);
      context.restore();
    }
    const layers = [...fixedLayers];
    for (const station of stations) {
      if (station.offline) continue;
      const hot = action.pending.some(event => event.station === station && event.phase);
      const { color } = systems[station.number - 1];
      layers.push({
        depth: station.y + 30,
        draw: () => drawDesk(context, station, color, station === nearby, visited.has(station.number), time * 1000, hot),
      });
    }
    layers.push({ depth: note.y, draw: () => drawNote(context, note, nearby === note) });
    for (const supply of action.supplies) layers.push({ depth: supply.y, draw: () => drawSupply(context, supply) });
    for (const drop of action.currencyDrops) layers.push({ depth: drop.y, draw: () => drawCurrencyDrop(context, drop, time) });
    if (!tokenComputer.offline) layers.push({
      depth: tokenComputer.box[3], draw: () => drawTokenComputer(context, action.tokens),
    });
    for (const server of action.servers) layers.push({ depth: server.box[3], draw: () => {
      drawFurniture(context, server, time * 1000);
      drawBurningRobot(context, server, time);
    } });
    for (const robot of action.robots) layers.push({ depth: robot.y, draw: () => {
      if (robot.reviveAt) context.globalAlpha = 0.58;
      drawRobot(context, robot, time);
      context.globalAlpha = 1;
      drawBurningRobot(context, robot, time);
      if (robot.frozenUntil > time) drawFrozenRobot(context, robot);
    } });
    for (const ally of action.allies) layers.push({ depth: ally.y, draw: () => drawAlly(context, ally, time) });
    for (const visitor of action.visitors) layers.push({
      depth: visitor.y, draw: () => drawVisitor(context, visitor, time, player, action.handshake),
    });
    layers.push({ depth: player.y, draw: () => {
      drawPlayer(context, visiblePlayer, action, time);
      if (weapon) drawWeapon(context, visiblePlayer, visibleAim, weapon, false);
    } });
    for (const layer of layers.sort((a, b) => a.depth - b.depth)) layer.draw(context, time * 1000);
    if (action.handshake?.started !== undefined) drawHandshake(context, action.handshake, time);
    if (weapon) drawWeapon(context, visiblePlayer, visibleAim, weapon, true);
    drawEffects(context, action, time);
    drawRobotTags(context, action.robots, action.dead ? null : visiblePlayer, camera, weapon, action.allies, action.hostileRockets);
    context.restore();
    drawMinimap(minimapContext, minimap.width, minimap.height, camera);
  }
  return { camera, follow, worldPoint, screenPoint, draw };
}

function drawEntryRoom(ctx) {
  const { left, top, right, bottom } = entryRoom;
  box(ctx, "#53665a", worldLeft, top - 8, right - worldLeft + 8, bottom - top + 16);
  box(ctx, "#2a3d34", left, top, right - left, bottom - top);
  for (let y = top + 19; y < bottom; y += 20) box(ctx, "#34483e", left, y, right - left, 1);
  box(ctx, "#43594d", passage.left, passage.top, passage.right - passage.left, passage.bottom - passage.top);
  box(ctx, "#718779", passage.left, passage.top, passage.right - passage.left, 2);
  box(ctx, "#718779", passage.left, passage.bottom - 2, passage.right - passage.left, 2);

  box(ctx, "#d0b673", -61, entryDoorY, 31, 2);
  line(ctx, "#d0b673", -39, entryDoorY - 8, -31, entryDoorY, 2);
  line(ctx, "#d0b673", -31, entryDoorY, -39, entryDoorY + 8, 2);
}

function layoutEntryRules(ctx, rules) {
  ctx.font = entryFont;
  const lines = [];
  let y = 0;
  for (const rule of rules) {
    let line = "";
    for (const word of rule.split(/\s+/)) {
      const next = line ? line + " " + word : word;
      if (line && ctx.measureText(next).width > entryTextWidth) {
        lines.push({ text: line, y });
        line = word;
        y += 11;
      } else {
        line = next;
      }
    }
    lines.push({ text: line, y });
    y += 14;
  }
  const spacing = Math.min(1, (passage.top - entryTextY - 10) / y);
  return lines.map(({ text, y }) => ({ text, y: entryTextY + y * spacing }));
}

function drawEntryRules(ctx, lines) {
  ctx.textBaseline = "top";
  ctx.textAlign = "center";
  ctx.font = "700 14px system-ui, sans-serif";
  ctx.fillStyle = "#e8d5a5";
  ctx.fillText("Правила", entryCenterX, entryRoom.top + 36);
  ctx.textAlign = "left";
  ctx.font = entryFont;
  ctx.fillStyle = "#e0e9ce";
  for (const { text, y } of lines) ctx.fillText(text, entryCenterX - entryTextWidth / 2, y);
}

function drawEntryDoor(ctx) {
  const { left, right, top, bottom } = entryDoor;
  const opened = entrancePhase === "open";
  const color = opened ? "#9deab2" : entrancePhase === "locked" ? "#ff9f87" : "#f1d38f";
  box(ctx, "#25332d", left - 3, top - 4, right - left + 6, 8);
  box(ctx, "#25332d", left - 3, bottom - 4, right - left + 6, 8);
  if (!opened) {
    box(ctx, "#1a2822", left, top + 4, right - left, bottom - top - 8);
    box(ctx, "#738379", left + 2, top + 5, right - left - 4, bottom - top - 10);
    box(ctx, "#283a31", left + 1, entryDoorY - 1, right - left - 2, 2);
  }
  box(ctx, color, right - 4, top - 1, 4, 3);
  const message = opened ? "В основной зал" : entrancePhase === "locked" ? "Заперто"
    : "Выход через " + Math.ceil((entranceDelay - entranceTime) / 1000) + " с";
  ctx.textBaseline = "top";
  ctx.textAlign = "center";
  ctx.font = "700 10px system-ui, sans-serif";
  ctx.fillStyle = color;
  ctx.fillText(message, entryCenterX, entryDoorY + 7);
}

function drawMinimap(ctx, mapWidth, mapHeight, camera) {
  const scaleX = mapWidth / (width - worldLeft);
  const scaleY = mapHeight / height;
  const mapX = x => (x - worldLeft) * scaleX;
  const mapY = y => y * scaleY;
  box(ctx, "#101915", 0, 0, mapWidth, mapHeight);
  for (const { left, top, right, bottom } of [floor, entryRoom, passage]) {
    box(ctx, "#263e33", mapX(left), mapY(top), (right - left) * scaleX, (bottom - top) * scaleY);
  }
  if (entrancePhase !== "open") {
    box(ctx, "#be9771", mapX(entryDoor.left), mapY(entryDoor.top), 2, (entryDoor.bottom - entryDoor.top) * scaleY);
  }
  for (const { station, bounds: [left, top, right, bottom] } of obstacles) {
    if (station?.offline) continue;
    box(ctx, station ? "#749483" : "#4e685b", mapX(left), mapY(top),
      (right - left) * scaleX, (bottom - top) * scaleY);
  }

  const left = Math.round(mapX(Math.round(camera.x)));
  const top = Math.round(mapY(Math.round(camera.y)));
  ctx.strokeStyle = "#ecd7a2";
  ctx.strokeRect(left + 0.5, top + 0.5,
    Math.max(0, Math.round(camera.w * scaleX) - 1), Math.max(0, Math.round(camera.h * scaleY) - 1));
  const x = Math.round(mapX(player.x));
  const y = Math.round(mapY(player.y));
  box(ctx, "#101915", x - 3, y - 3, 7, 7);
  box(ctx, "#a9ffc0", x - 2, y - 2, 5, 5);
}

function drawOffice(ctx, systems) {
  const { x: tileLeft, y: floorTop, tileWidth, tileHeight } = floorGrid;
  const floorBottom = height - 26;
  box(ctx, "#101915", 0, 0, width, height);
  box(ctx, "#24372e", 10, 2, width - 20, 38);
  box(ctx, "#172820", 10, 4, width - 20, 2);
  for (let x = 16; x < width - 10; x += 19) {
    box(ctx, "#2c4337", x, 7, 2, 17);
    box(ctx, "#1c2d25", x + 2, 7, 1, 17);
  }
  box(ctx, "#446353", 10, 26, width - 20, 2);
  box(ctx, "#2b4034", 10, 28, width - 20, 10);
  box(ctx, "#15251d", 10, 38, width - 20, 3);

  for (const x of [107, 275, 443, centerX, 777, 945, 1113]) {
    box(ctx, "#15241c", x - 36, 12, 72, 11);
    box(ctx, "#315040", x - 34, 14, 68, 6);
    box(ctx, "#638c74", x - 31, 15, 62, 3);
    box(ctx, "#addbb5", x - 29, 15, 58, 1);
  }
  box(ctx, "#89ab90", centerX - 41, 25, 82, 16);
  box(ctx, "#354f40", centerX - 40, 26, 80, 14);
  label(ctx, "LINUX LAB", centerX, 29, "#c4e0bc");

  const tileColors = ["#23362e", "#253930", "#263a31", "#24372f", "#273b32"];
  box(ctx, "#1a2c25", 10, floorTop, width - 20, floorBottom - floorTop);
  ctx.save();
  ctx.beginPath();
  ctx.rect(10, floorTop, width - 20, floorBottom - floorTop);
  ctx.clip();
  for (let row = 0, y = floorTop; y < floorBottom; row++, y += tileHeight) {
    for (let col = 0, x = tileLeft; x < width - tileLeft; col++, x += tileWidth) {
      const index = (row * row + col * 3 + row * col) % tileColors.length;
      box(ctx, tileColors[index], x + 1, y + 1, 19, 18);
      box(ctx, "#31473c", x + 2, y + 1, 17, 1);
      box(ctx, "#2c4237", x + 3 + index * 2, y + 6 + (col + row) % 7, 3, 1);
      if ((col + row * 3) % 7 === 0) box(ctx, "#1e3229", x + 14, y + 13, 2, 1);
    }
  }
  ctx.restore();
  box(ctx, "#12271c70", 10, floorTop, width - 20, 9);
  box(ctx, "#12271c30", 10, floorTop + 9, width - 20, 7);

  const serviceZones = [
    [38, 80, 202, 153, "#5a6d4740", "#8394628c", "ARCHIVES"],
    [54, 308, 172, 130, "#7160473e", "#a18a6088", "SUPPLIES"],
    [989, 81, 187, 154, "#40657256", "#6c9ba78f", "NETWORK"],
    [983, 327, 190, 137, "#655c7042", "#95849c87", "OPERATIONS"],
  ];
  for (const [x, y, w, h, shade, trim, title] of serviceZones) {
    drawZone(ctx, x, y, w, h, shade, trim);
    label(ctx, title, x + Math.floor(w / 2), y + 12, "#bed1b0bc");
  }
  for (const x of [300, 674]) {
    drawZone(ctx, x, breakAreaTop, 246, 126, "#75744c33", "#92996a75");
  }
  for (const station of stations) drawStationZone(ctx, station, systems[station.number - 1].color);

  const aisleStart = 78;
  const aisleEnd = door.y - 42;
  box(ctx, "#8da98a12", centerX - 25, aisleStart, 50, aisleEnd - aisleStart);
  for (const x of [centerX - 27, centerX + 26]) {
    for (let y = aisleStart; y < aisleEnd; y += 15) box(ctx, "#78906d88", x, y, 2, 6);
  }
  for (const [index, y] of deskRows.slice(0, -1).entries()) {
    if (deskRows[index + 1] - y <= 100) continue;
    for (let x = 282; x < 939; x += 16) {
      if (Math.abs(x - centerX) > 36) box(ctx, "#6f866b75", x, y + 89, 6, 1);
    }
  }
  label(ctx, "BREAK AREA", centerX, breakAreaTop - 25, "#bed1b0bc");
  label(ctx, "EXIT", door.x, door.y - 21, "#bed1b0bc");

  for (const [x, y, shade] of [
    [136, 148, "#adbd8332"], [1080, 155, "#87bdcf35"],
    [421, breakAreaTop + 68, "#d7d5a732"], [794, breakAreaTop + 68, "#d7d5a732"], [door.x, door.y, "#bdcda22b"],
  ]) {
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 104);
    glow.addColorStop(0, shade);
    glow.addColorStop(1, "#0000");
    box(ctx, glow, x - 104, y - 104, 208, 208);
  }

  box(ctx, "#15271e", 2, 28, 8, height - 48);
  box(ctx, "#415b49", 7, 28, 3, floorBottom - 28);
  box(ctx, "#15271e", width - 10, 28, 8, height - 48);
  box(ctx, "#415b49", width - 10, 28, 3, floorBottom - 28);
  for (const x of [9, width - 12]) {
    for (let y = 78; y < floor.bottom; y += 72) {
      box(ctx, "#13231c", x - 1, y, 5, 13);
      box(ctx, "#547360", x, y + 3, 3, 6);
      box(ctx, "#91bd9d", x + 1, y + 4, 1, 3);
    }
  }
  box(ctx, "#13241c", 10, floorBottom + 5, width - 20, 21);
  box(ctx, "#3a5144", 10, floorBottom - 1, width - 20, 5);
  box(ctx, "#506a58", door.x - 33, floorBottom - 2, 66, 9);
  box(ctx, "#263c30", door.x - 30, floorBottom, 60, 26);
  box(ctx, "#17271f", door.x - 26, floorBottom + 3, 52, 23);
  box(ctx, "#759282", door.x - 30, floorBottom, 60, 1);
  for (let x = door.x - 23; x <= door.x + 23; x += 7) box(ctx, "#a69b68", x, floorBottom + 4, 3, 2);
  for (const x of [69, 287, 415, 774, 902, 1120]) {
    box(ctx, "#101e16", x, floorBottom + 9, 30, 10);
    box(ctx, "#2e4839", x + 2, floorBottom + 11, 26, 6);
    for (let slat = 0; slat < 8; slat++) box(ctx, "#121e17", x + 4 + slat * 3, floorBottom + 12, 1, 3);
  }
}

function drawZone(ctx, x, y, w, h, shade, trim) {
  box(ctx, shade, x, y, w, h);
  box(ctx, trim, x, y, w, 2);
  box(ctx, trim, x, y + h - 2, w, 2);
  box(ctx, trim, x, y + 2, 2, h - 4);
  box(ctx, trim, x + w - 2, y + 2, 2, h - 4);
}

function drawStationZone(ctx, { x, y }, color) {
  const width = 112;
  const height = 78;
  const centerY = y + 9;
  const left = x - width / 2;
  const top = centerY - height / 2;
  const right = left + width - 1;
  const bottom = top + height - 1;
  box(ctx, color + "66", left, top, width, height);
  const light = ctx.createRadialGradient(x, centerY, 2, x, centerY, 59);
  light.addColorStop(0, color + "30");
  light.addColorStop(1, color + "00");
  box(ctx, light, left, top, width, height);
  const edge = color + "a8";
  box(ctx, edge, left, top, width, 1);
  box(ctx, edge, left, bottom, width, 1);
  box(ctx, edge, left, top + 1, 1, height - 2);
  box(ctx, edge, right, top + 1, 1, height - 2);
  const corner = color + "d0";
  for (const edgeY of [top, bottom]) {
    box(ctx, corner, left, edgeY, 7, 1);
    box(ctx, corner, right - 6, edgeY, 7, 1);
  }
}
function drawDesk(ctx, { number, id, x, y }, color, near, discovered, time, hot) {
  box(ctx, "#13261db0", x - 33, y + 10, 70, 21);
  box(ctx, "#142820", x - 32, y + 14, 6, 12);
  box(ctx, "#405b4e", x - 31, y + 16, 3, 9);
  box(ctx, "#142820", x + 27, y + 14, 6, 12);
  box(ctx, "#405b4e", x + 29, y + 16, 3, 9);

  box(ctx, "#162920", x - 34, y - 3, 68, 21);
  box(ctx, "#587767", x - 33, y - 3, 66, 15);
  box(ctx, "#456253", x - 33, y, 66, 12);
  box(ctx, "#3a5145", x - 32, y + 10, 64, 3);
  box(ctx, near ? "#82d6a4" : "#668578", x - 33, y + 13, 66, 2);
  box(ctx, "#273c32", x - 33, y + 15, 66, 5);
  box(ctx, "#314c3e", x - 30, y + 16, 25, 2);

  // CRT case, screen and reflections.
  box(ctx, "#283e34", x - 14, y + 6, 30, 5);
  box(ctx, "#1b2b23", x - 16, y - 15, 32, 23);
  const casing = hot ? "#bc443e" : near ? "#9ebaaa" : "#6a8b7e";
  const phosphor = hot ? "#ffb3a0" : color;
  box(ctx, casing, x - 15, y - 16, 30, 20);
  box(ctx, hot ? "#793230" : "#3d5a4f", x - 15, y + 2, 30, 5);
  box(ctx, hot ? "#f98d77" : "#a0b4a8", x - 13, y - 15, 25, 1);
  box(ctx, hot ? "#4c211f" : "#172a23", x - 11, y - 13, 22, 14);
  box(ctx, hot ? "#8c302d" : "#254739", x - 9, y - 11, 18, 10);
  box(ctx, phosphor, x - 7, y - 9, 2, 1);
  box(ctx, phosphor, x - 5, y - 8, 1, 1);
  box(ctx, phosphor, x - 7, y - 7, 2, 1);
  if (time % 1100 < 700) box(ctx, phosphor, x - 3, y - 6, 3, 1);
  box(ctx, hot ? "#d45a4d" : "#426f57", x + 2, y - 3, 6, 1);
  box(ctx, discovered && !hot ? "#baffbe" : phosphor, x + 10, y + 4, 2, 1);

  // Tower case and status light.
  const tower = x + (number % 2 ? 20 : -29);
  box(ctx, "#202e29", tower - 1, y - 3, 11, 14);
  box(ctx, hot ? "#9c3f36" : "#53685d", tower, y - 5, 9, 13);
  box(ctx, hot ? "#793230" : "#3a5147", tower + 1, y, 7, 9);
  box(ctx, "#202f27", tower + 2, y + 1, 5, 2);
  box(ctx, hot ? phosphor : "#91dfa8", tower + 2, y + 5, 1, 1);
  box(ctx, "#23362d", x - 10, y + 9, 21, 5);
  box(ctx, "#a2b3a5", x - 9, y + 9, 19, 3);
  for (let key = x - 8; key < x + 9; key += 3) box(ctx, "#586e61", key, y + 10, 1, 1);
  box(ctx, "#a2b3a5", x + 14, y + 9, 3, 3);
  box(ctx, "#182d23", x - 31, y + 11, 9, 1);
  box(ctx, "#192d23", x - 18, y + 15, 36, 12);
  box(ctx, near ? "#355d45" : "#2a4638", x - 17, y + 16, 34, 10);
  label(ctx, id, x, y + 17, near ? "#c5f1d2" : "#afd0bc");

  box(ctx, "#162a21", x - 8, y + 26, 16, 8);
  box(ctx, "#395346", x - 6, y + 26, 12, 3);
  box(ctx, "#506b5b", x - 6, y + 29, 12, 2);
  box(ctx, "#293f34", x - 5, y + 31, 10, 3);
}


function drawTokenComputer(ctx, tokens) {
  const { x, y, cost } = tokenComputer;
  box(ctx, "#18271eae", x - 41, y + 11, 85, 10);
  box(ctx, "#1d2824", x - 38, y - 7, 76, 24);
  box(ctx, "#536863", x - 34, y - 7, 68, 10);
  box(ctx, "#314641", x - 34, y + 3, 68, 9);
  box(ctx, "#435751", x - 5, y + 5, 10, 3);

  box(ctx, "#2d2940", x - 26, y - 29, 52, 29);
  box(ctx, "#9184a6", x - 25, y - 28, 50, 3);
  box(ctx, "#564b68", x - 25, y - 25, 50, 22);
  box(ctx, "#211f34", x - 20, y - 23, 40, 17);
  box(ctx, "#342e4c", x - 18, y - 21, 36, 13);
  label(ctx, "TKN", x, y - 19, "#d9c4ff");
  box(ctx, "#2a2639", x + 28, y - 16, 9, 17);
  box(ctx, "#7e7091", x + 29, y - 15, 7, 3);
  box(ctx, "#c1a5f8", x + 31, y - 7, 3, 2);
  box(ctx, "#97a8a1", x - 12, y + 1, 24, 4);
  box(ctx, "#62776f", x - 9, y + 2, 18, 1);

  const filled = Math.min(tokens, cost);
  box(ctx, "#2a2337", x - 48, y - 49, 96, 17);
  label(ctx, filled + "/" + cost + " ТОКЕНОВ", x, y - 47, "#e6d5ff");
  box(ctx, "#4b3e5e", x - 34, y - 38, 68, 4);
  if (filled > 0) box(ctx, filled === cost ? "#a5e7bc" : "#ba94ed", x - 34, y - 38, Math.ceil(68 * filled / cost), 4);
}

function drawFurniture(ctx, { x, y, kind, box: bounds, hp, maxHp, flash, catalog }, time) {
  if (kind === "server") {
    box(ctx, "#14281fb5", x - 11, y + 5, 25, 13);
    if (hp === 0) {
      box(ctx, "#242f2c", x - 12, y - 6, 24, 20);
      box(ctx, "#56675d", x - 11, y - 5, 5, 17);
      box(ctx, "#151d19", x - 6, y + 4, 13, 9);
      box(ctx, "#73544b", x + 3, y + 1, 8, 3);
      box(ctx, "#926450", x + 7, y - 2, 3, 4);
      return;
    }
    box(ctx, "#3a5548", x - 11, y - 20, 22, 35);
    box(ctx, time < flash * 1000 ? "#f6d6a9" : "#688173", x - 11, y - 20, 22, 4);
    box(ctx, "#162923", x - 9, y - 14, 18, 26);
    for (let slot = 0; slot < 6; slot++) {
      const row = y - 13 + slot * 4;
      box(ctx, "#425e51", x - 7, row, 14, 3);
      box(ctx, "#21372c", x - 6, row + 1, 7, 1);
      box(ctx, (time + slot * 351) % 1700 < 1000 ? "#a6deac" : "#526d5a", x + 5, row + 1, 1, 1);
    }
    if (hp < maxHp) {
      box(ctx, "#2c2521", x - 11, y - 29, 22, 4);
      box(ctx, "#e99a7e", x - 10, y - 28, Math.ceil(20 * hp / maxHp), 2);
    }
    return;
  }
  if (kind === "kiosk") {
    const medkits = catalog === "medkits";
    box(ctx, "#152820b0", x - 25, y + 7, 52, 8);
    box(ctx, medkits ? "#2b2022" : "#281f1b", x - 23, y - 23, 46, 35);
    box(ctx, medkits ? "#794e4c" : "#7f6844", x - 21, y - 20, 42, 29);
    box(ctx, medkits ? "#af7671" : "#b8965e", x - 21, y - 21, 42, 4);
    box(ctx, "#253930", x - 17, y - 13, 23, 15);
    if (medkits) {
      box(ctx, "#d5d9c9", x - 13, y - 11, 15, 11);
      box(ctx, "#c16b66", x - 7, y - 10, 3, 9);
      box(ctx, "#c16b66", x - 10, y - 7, 9, 3);
    } else {
      for (const offset of [-13, -7, -1]) {
        box(ctx, "#d0ae70", x + offset, y - 9, 3, 7);
        box(ctx, "#f6d083", x + offset + 1, y - 10, 1, 2);
      }
    }
    box(ctx, "#352d21", x + 10, y - 12, 7, 13);
    box(ctx, "#eabd65", x + 12, y - 10, 3, 2);
    box(ctx, "#151e18", x - 15, y + 4, 28, 3);
    box(ctx, medkits ? "#442b2a" : "#3a3223", x - 24, y - 30, 48, 11);
    label(ctx, medkits ? "АПТЕЧКИ" : "ПАТРОНЫ", x, y - 28, medkits ? "#f5c8be" : "#f2d893");
    return;
  }
  if (kind === "partition") {
    const [left, , right] = bounds;
    box(ctx, "#13271eae", left + 3, y, right - left, 13);
    box(ctx, "#415c50", left, y - 15, right - left, 20);
    box(ctx, "#789183", left, y - 15, right - left, 2);
    for (let rail = left + 4; rail < right - 2; rail += 12) box(ctx, "#355145", rail, y - 12, 2, 13);
    box(ctx, "#152b21", left, y + 4, right - left, 4);
    return;
  }
  if (kind === "shelf") {
    box(ctx, "#16291fd0", x - 33, y + 6, 70, 13);
    box(ctx, "#354f42", x - 34, y - 9, 68, 26);
    box(ctx, "#6e8271", x - 34, y - 10, 68, 3);
    box(ctx, "#1a2d23", x - 29, y - 4, 58, 16);
    box(ctx, "#607968", x - 33, y + 4, 66, 2);
    for (const [offset, shade] of [[-27, "#a1875e"], [-16, "#788e83"], [-7, "#8a776f"], [8, "#797a9a"], [17, "#65908c"]]) {
      box(ctx, shade, x + offset, y - 3, 7, 7);
      box(ctx, shade, x + offset + 1, y + 8, 5, 4);
    }
    return;
  }
  if (kind === "sofa") {
    box(ctx, "#17271ecd", x - 34, y + 5, 73, 13);
    box(ctx, "#535b4a", x - 36, y - 16, 72, 29);
    box(ctx, "#87916e", x - 34, y - 16, 68, 4);
    box(ctx, "#6b775b", x - 30, y - 12, 60, 18);
    box(ctx, "#919774", x - 28, y - 2, 56, 10);
    box(ctx, "#637052", x - 1, y - 12, 2, 20);
    box(ctx, "#333f32", x - 33, y + 10, 66, 4);
    return;
  }
  if (kind === "table") {
    box(ctx, "#16271ec0", x - 27, y + 7, 58, 12);
    box(ctx, "#536351", x - 26, y - 12, 52, 22);
    box(ctx, "#838d70", x - 26, y - 12, 52, 2);
    box(ctx, "#3c4c3e", x - 26, y + 10, 52, 4);
    box(ctx, "#a8a184", x + 8, y - 7, 9, 7);
    box(ctx, "#4d5d50", x + 10, y - 5, 5, 1);
    box(ctx, "#a48764", x - 10, y + 1, 7, 5);
    return;
  }
  if (kind === "crate") {
    box(ctx, "#14281fa3", x - 9, y + 5, 21, 7);
    box(ctx, "#324b3e", x - 9, y - 2, 19, 10);
    box(ctx, "#597060", x - 9, y - 4, 19, 4);
    box(ctx, "#223c2f", x - 1, y, 3, 7);
    box(ctx, "#ad956f", x, y + 2, 1, 2);
    return;
  }
  box(ctx, "#14281fa3", x - 6, y + 3, 15, 5);
  box(ctx, "#604d3d", x - 4, y + 1, 8, 4);
  box(ctx, "#957255", x - 5, y - 1, 10, 3);
  box(ctx, "#263f2e", x - 5, y - 7, 10, 7);
  box(ctx, "#45684b", x - 7, y - 7, 4, 3);
  box(ctx, "#688d5e", x - 5, y - 10, 4, 4);
  box(ctx, "#597b56", x + 1, y - 12, 4, 5);
  box(ctx, "#729768", x + 4, y - 8, 3, 4);
  box(ctx, "#88a97a", x - 1, y - 8, 3, 5);
}

function drawNote(ctx, note, nearby) {
  const x = note.x;
  const y = note.y;
  box(ctx, "#151f18", x - 6, y - 4, 13, 9);
  box(ctx, nearby ? "#fff0bb" : "#e7ce91", x - 6, y - 6, 12, 9);
  box(ctx, "#f3e1ab", x - 6, y - 6, 10, 1);
  for (let row = -4; row <= 0; row += 2) box(ctx, "#8b7144", x - 4, y + row, 6, 1);
}
