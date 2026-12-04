import { createAction } from "./action.js";
import { createAchievements, resetProgress } from "./achievements.js";
import { createJoystick } from "./joystick.js";
import { createRenderer, entrancePhase, movePlayer, nearestInteraction, noteSpots, player, stations, updateEntrance } from "./room.js";
import { createShop } from "./shop.js";
import { drawWeaponIcon } from "./sprites.js";
import { shuffleSystems } from "./systems.js";
import { finaleAchievement, tasks } from "./tasks.js";
import { createTerminal } from "./terminal.js";
import { weapons } from "./weapons.js";
import { createWindowsDesktop } from "./windows-desktop.js";

const byId = id => document.getElementById(id);
const canvas = byId("room");
const zoomInButton = byId("zoom-in");
const zoomOutButton = byId("zoom-out");
const zoomLevels = [0.8, 0.9, 1, 1.1, 1.2];
const zoomKeys = { Equal: 1, Minus: -1, NumpadAdd: 1, NumpadSubtract: -1 };
let zoomLevel = zoomLevels.indexOf(1);
const interactButton = byId("interact");
const interactText = interactButton.querySelector("span");
const enterFullscreenButton = byId("enter-fullscreen");
const exitFullscreenButton = byId("exit-fullscreen");
const noteDialog = byId("note");
const noteList = byId("tasks");
const hintPanel = byId("station-hint");
const hintCommands = byId("hint-command");
const hintCopyStatus = byId("hint-copy-status");
let copiedCommand;
let copiedHintButton;
const health = byId("health");
const armor = byId("armor");
const coins = byId("coins");
const tokens = byId("tokens");
const deathDialog = byId("death");
const restartCountdown = byId("restart-countdown");
const restartButton = byId("restart-run");
const weaponSlots = byId("weapon-slots");
const allyTimers = byId("ally-timers");
const eventNotices = byId("event-notices");
const pickupNotices = byId("pickup-notices");
const activeNotices = [];
const activePickups = [];
const note = noteSpots[Math.floor(Math.random() * noteSpots.length)];
const systems = shuffleSystems();

const rules = Array.from(byId("floor-rules").querySelectorAll("p"), paragraph => paragraph.textContent);
const renderer = createRenderer(canvas, byId("minimap"), rules, systems);
const moveStick = createJoystick(canvas, byId("move-joystick"), "left");
const aimStick = createJoystick(canvas, byId("aim-joystick"), "right");
const achievementTasks = tasks.filter(task => task.achievement);
const finaleTasks = achievementTasks.filter(task => task.finale !== false);
const achievements = createAchievements([...achievementTasks, finaleAchievement], () => canvas.focus({ preventScroll: true }));
const action = createAction(showNotice, () => achievements.unlock(finaleAchievement), showPickup);
const shop = createShop(action, player, () => canvas.focus({ preventScroll: true }));
action.state.medal = achievements.has(finaleAchievement.event);
function completeTask(task, station, event = task.event) {
  if (!action.trigger(event, station, renderer.camera)) return false;
  taskRows.get(task).classList.add("done");
  if (task.achievement) achievements.unlock(task);
  return true;
}
const terminal = createTerminal(stations, systems, {
  getCopiedCommand: () => copiedCommand,
  opsec: action.opsec,
  onMaintenance: completeTask,
});
const windowsTask = tasks.find(task => task.event === "windows-delete");
const desktop = createWindowsDesktop(station => completeTask(windowsTask, station), () => canvas.focus({ preventScroll: true }));

const slotButtons = weapons.map((weapon, index) => {
  const slot = document.createElement("button");
  const key = document.createElement("kbd");
  const icon = document.createElement("canvas");
  const name = document.createElement("span");
  const ammo = document.createElement("small");
  const number = String(index + 1);
  slot.className = "weapon-slot";
  slot.type = "button";
  slot.setAttribute("aria-pressed", "false");
  slot.setAttribute("aria-keyshortcuts", number);
  key.setAttribute("aria-hidden", "true");
  key.textContent = number;
  icon.className = "weapon-slot-icon";
  icon.width = 22;
  icon.height = 12;
  icon.setAttribute("aria-hidden", "true");
  drawWeaponIcon(icon.getContext("2d"), weapon);
  name.textContent = weapon.name;
  ammo.className = "weapon-ammo";
  ammo.setAttribute("aria-hidden", "true");
  slot.append(key, ammo, icon, name);
  slot.addEventListener("click", () => action.selectWeapon(index));
  weaponSlots.append(slot);
  return { slot, ammo };
});
let shownWeapon;

function updateWeaponSlots() {
  const { armed, dead, weapon, ammo, owned } = action.state;
  if (weaponSlots.hidden !== dead) weaponSlots.hidden = dead;
  if (dead) return;
  for (const [index, button] of slotButtons.entries()) {
    if (button.slot.hidden === owned[index]) button.slot.hidden = !owned[index];
    if (!owned[index]) continue;
    if (button.slot.disabled === armed) button.slot.disabled = !armed;
    if (weapon !== shownWeapon) button.slot.setAttribute("aria-pressed", String(weapons[index] === weapon));
    const remaining = ammo[index];
    const unlimited = remaining === Infinity;
    const count = unlimited ? "∞" : String(remaining);
    if (button.ammo.textContent === count) continue;
    button.ammo.textContent = count;
    button.slot.classList.toggle("empty", remaining === 0);
    const ammoLabel = unlimited ? "бесконечный боезапас" : "боезапас " + remaining;
    button.slot.setAttribute("aria-label", weapons[index].name + " · " + ammoLabel);
  }
  shownWeapon = weapon;
}

function showNotice(message, warning = false) {
  const element = document.createElement("p");
  element.textContent = message;
  element.classList.toggle("warning", warning);
  eventNotices.append(element);
  activeNotices.push({ element, expires: action.state.time + 4.5 });
}

function showPickup(message) {
  const element = document.createElement("p");
  element.textContent = message;
  pickupNotices.append(element);
  activePickups.push({ element, expires: action.state.time + 2.6 });
  if (activePickups.length > 3) activePickups.shift().element.remove();
}

function commandSequence(task) {
  if (task.instruction) return task.instruction;
  const instruction = document.createDocumentFragment();
  if (task.setup) {
    const setup = document.createElement("code");
    setup.textContent = task.setup;
    instruction.append(setup, " → ");
  }
  const command = document.createElement("code");
  command.textContent = task.command;
  instruction.append(command);
  if (task.repeats) instruction.append(" ×" + task.repeats);
  if (task.alternative) {
    const alternative = document.createElement("code");
    alternative.textContent = task.alternative.command;
    instruction.append(document.createElement("br"), "или ", alternative);
  }
  return instruction;
}

function hintCommand(text) {
  const row = document.createElement("div");
  const command = document.createElement("code");
  const copy = document.createElement("button");
  row.className = "hint-command";
  command.textContent = text;
  copy.type = "button";
  copy.className = "copy-command";
  copy.textContent = "Скопировать";
  copy.setAttribute("aria-label", "Скопировать команду " + text);
  copy.addEventListener("click", async () => {
    copiedCommand = text;
    if (copiedHintButton) copiedHintButton.textContent = "Скопировать";
    copiedHintButton = copy;
    copy.textContent = "Скопировано";
    hintCopyStatus.textContent = "Скопировано: " + text;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const selection = window.getSelection();
      if (selection && copy.isConnected) {
        const range = document.createRange();
        range.selectNodeContents(command);
        selection.removeAllRanges();
        selection.addRange(range);
        document.execCommand("copy");
        selection.removeAllRanges();
      }
    }
  });
  row.append(command, copy);
  return row;
}

const taskRows = new Map(tasks.map(task => {
  const row = document.createElement("li");
  const title = document.createElement("strong");
  title.textContent = task.noteTitle ?? task.title;
  const instruction = document.createElement("span");
  instruction.append(commandSequence(task));
  row.append(title, instruction);
  noteList.append(row);
  return [task, row];
}));

const keys = new Set();
const movement = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"]);
let nearby;
let previousTime;
let pointer;
let shootingPointer;
let shotRequest;
let interactionKeyHeld = false;
let restartAt;

function gamePaused() {
  return terminal.isOpen || desktop.isOpen || noteDialog.open || achievements.isOpen || shop.isOpen || deathDialog.open;
}

function showsDesktop(station) {
  return systems[station?.number - 1]?.ui === "desktop";
}

function interact() {
  if (action.state.dead || gamePaused()) return false;
  const target = nearestInteraction(note);
  if (!target) return false;

  resetInput();
  if (target === note) noteDialog.showModal();
  else if (target.kind === "kiosk") shop.open(target.catalog);
  else if (target.kind === "token-pc") action.activateTokenComputer();
  else openWorkstation(target);
  return true;
}

function openWorkstation(station) {
  const hint = tasks.find(task => task.system === systems[station.number - 1].name);
  const useDesktop = showsDesktop(station);
  const dialog = byId(useDesktop ? "windows-desktop" : "computer");
  dialog.append(hintPanel);
  hintPanel.hidden = !hint;
  if (hint) {
    byId("hint-title").textContent = "Подсказка для " + station.id;
    byId("hint-task").textContent = hint.title;
    hintCopyStatus.textContent = "";
    copiedHintButton = undefined;
    const commands = [hint.setup, hint.command, hint.alternative?.command].filter(Boolean);
    hintCommands.replaceChildren(...commands.map(hintCommand));
    if (hint.instruction || hint.repeats) {
      const instruction = document.createElement("p");
      instruction.textContent = hint.instruction ?? "Выполнить " + hint.repeats + " раз.";
      hintCommands.append(instruction);
    }
  }
  const workstation = useDesktop ? desktop : terminal;
  workstation.open(station);
}

function closeNote() {
  noteDialog.close();
  canvas.focus({ preventScroll: true });
}

function toggleAchievements(pause = false) {
  if (action.state.dead) return;
  if (!achievements.isOpen) resetInput();
  achievements.toggle(pause);
}

function resetInput() {
  keys.clear();
  moveStick.reset();
  aimStick.reset();
  stopShooting();
  shotRequest = undefined;
  interactionKeyHeld = false;
}

function updateDeathDialog(time) {
  if (!deathDialog.open) {
    restartAt = time + 5000;
    resetInput();
    deathDialog.showModal();
  }
  if (restartCountdown.hidden) return;

  const seconds = Math.ceil((restartAt - time) / 1000);
  if (seconds > 0) {
    const message = "Начать с начала можно через " + seconds + " с.";
    if (restartCountdown.textContent !== message) restartCountdown.textContent = message;
  } else {
    restartCountdown.hidden = true;
    restartButton.hidden = false;
    restartButton.disabled = false;
    restartButton.focus({ preventScroll: true });
  }
}

function updateInteraction(paused) {
  const target = paused || action.state.dead ? undefined : nearestInteraction(note);
  const below = target?.kind === "note" || target?.kind === "kiosk" || target?.kind === "token-pc";
  if (target !== nearby) {
    nearby = target;
    interactButton.hidden = !target;
    if (target?.kind === "kiosk") {
      interactText.textContent = target.catalog === "medkits" ? "Купить аптечку" : "Купить боеприпасы";
    } else if (target?.kind !== "token-pc") {
      interactText.textContent = target === note ? "Читать записку"
        : showsDesktop(target) ? "Открыть Windows 11" : "Сесть за ПК";
    }
    interactButton.classList.toggle("below", below);
  }
  if (!target) return;

  if (target.kind === "token-pc") {
    const text = action.state.tokens < target.cost ? "Нужно " + target.cost + " токенов" : "Собрать союзника";
    if (interactText.textContent !== text) interactText.textContent = text;
  }
  const offset = target.kind === "token-pc" ? 21 : target.kind === "kiosk" ? 15 : below ? 8 : -32;
  const point = renderer.screenPoint(target.x, target.y + offset);
  const half = interactButton.offsetWidth / 2 + 5;
  const buttonHeight = interactButton.offsetHeight;
  const minY = below ? 5 : buttonHeight + 5;
  const maxY = canvas.clientHeight - (below ? buttonHeight : 0) - 5;
  interactButton.style.left = Math.max(half, Math.min(canvas.clientWidth - half, point.x)) + "px";
  interactButton.style.top = Math.max(minY, Math.min(maxY, point.y)) + "px";
}

function changeZoom(step) {
  const nextLevel = zoomLevel + step;
  if (nextLevel < 0 || nextLevel >= zoomLevels.length) return;
  zoomLevel = nextLevel;
  zoomOutButton.disabled = zoomLevel === 0;
  zoomInButton.disabled = zoomLevel === zoomLevels.length - 1;
}

zoomInButton.addEventListener("click", () => changeZoom(1));
zoomOutButton.addEventListener("click", () => changeZoom(-1));
interactButton.addEventListener("click", interact);
enterFullscreenButton.addEventListener("click", async () => {
  enterFullscreenButton.disabled = true;
  try {
    await document.documentElement.requestFullscreen();
    showNotice("Выход из полноэкранного режима — Esc или через меню паузы.");
  } catch {
    showNotice("Не удалось открыть игру на весь экран.", true);
  } finally {
    enterFullscreenButton.disabled = false;
    if (!gamePaused()) canvas.focus({ preventScroll: true });
  }
});
exitFullscreenButton.addEventListener("click", async () => {
  try {
    await document.exitFullscreen();
  } catch {
    // The browser may have already exited fullscreen.
  }
});
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && document.activeElement === exitFullscreenButton) {
    byId("close-achievements").focus();
  }
  exitFullscreenButton.hidden = !document.fullscreenElement;
  enterFullscreenButton.hidden = Boolean(document.fullscreenElement) || !document.fullscreenEnabled;
  resetInput();
});
byId("open-pause").addEventListener("click", () => toggleAchievements(true));
byId("close-note").addEventListener("click", closeNote);
deathDialog.addEventListener("cancel", event => event.preventDefault());
restartButton.addEventListener("click", () => {
  if (restartButton.disabled) return;
  restartButton.disabled = true;
  resetProgress();
});
noteDialog.addEventListener("cancel", event => {
  event.preventDefault();
  closeNote();
});

window.addEventListener("keydown", event => {
  if (deathDialog.open) return;
  if (event.key === "Escape" && document.fullscreenElement) return;
  if (event.key === "Escape" && event.repeat) {
    event.preventDefault();
    return;
  }
  if (event.code === "KeyE" && event.repeat && interactionKeyHeld) {
    event.preventDefault();
    return;
  }
  const workstation = terminal.isOpen ? terminal : desktop.isOpen ? desktop : undefined;
  if (workstation) {
    if (event.code === "KeyE" && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      if (!event.repeat) workstation.close();
    } else if (workstation === terminal) {
      terminal.handleKey(event);
    }
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (shop.isOpen) return;
  if (noteDialog.open) {
    if (event.code === "KeyE") {
      event.preventDefault();
      if (!event.repeat) closeNote();
    }
    return;
  }
  if (event.key === "Escape" && !achievements.isOpen) {
    event.preventDefault();
    toggleAchievements(true);
    return;
  }
  if (event.code === "KeyO") {
    event.preventDefault();
    if (!event.repeat) toggleAchievements();
    return;
  }
  if (achievements.isOpen) return;
  const zoomStep = zoomKeys[event.code];
  if (zoomStep) {
    event.preventDefault();
    if (!event.repeat) changeZoom(zoomStep);
    return;
  }
  if (action.state.dead) return;
  const weaponKey = /^(?:Digit|Numpad)([1-9])$/.exec(event.code);
  if (weaponKey && Number(weaponKey[1]) <= weapons.length && action.state.armed) {
    event.preventDefault();
    action.selectWeapon(Number(weaponKey[1]) - 1);
    return;
  }
  if (movement.has(event.code)) {
    event.preventDefault();
    keys.add(event.code);
  } else if (event.code === "KeyE" && !event.repeat) {
    event.preventDefault();
    interactionKeyHeld = interact();
  }
});

window.addEventListener("keyup", event => {
  keys.delete(event.code);
  if (event.code === "KeyE") interactionKeyHeld = false;
});
window.addEventListener("blur", resetInput);
document.addEventListener("visibilitychange", () => {
  resetInput();
  previousTime = undefined;
});

byId("game").addEventListener("wheel", event => {
  if (!action.state.armed || gamePaused() || event.ctrlKey || !event.deltaY) return;
  event.preventDefault();
  action.cycleWeapon(event.deltaY);
}, { passive: false });

function stopShooting() {
  if (shootingPointer === undefined) return;
  if (canvas.hasPointerCapture(shootingPointer)) canvas.releasePointerCapture(shootingPointer);
  shootingPointer = undefined;
}

canvas.addEventListener("pointermove", event => {
  if (event.pointerType === "touch") {
    if (!moveStick.move(event)) aimStick.move(event);
    return;
  }
  pointer = { x: event.clientX, y: event.clientY };
});
canvas.addEventListener("pointerdown", event => {
  if (action.state.dead || gamePaused()) return;
  if (event.pointerType === "touch") {
    pointer = undefined;
    if (!moveStick.start(event) && action.state.armed) aimStick.start(event);
    return;
  }
  if (event.button !== 0 || !action.state.armed || shootingPointer !== undefined) return;
  shootingPointer = event.pointerId;
  canvas.setPointerCapture(event.pointerId);
  pointer = { x: event.clientX, y: event.clientY };
  shotRequest = pointer;
  event.preventDefault();
});
function releaseAim(event) {
  if (moveStick.release(event) || aimStick.release(event) || event.pointerType === "touch") return;
  if (event.pointerId !== shootingPointer && event.type !== "pointerleave") return;
  if (event.type !== "pointerleave") shootingPointer = undefined;
  if (event.type === "pointerleave") pointer = undefined;
}
for (const type of ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"]) {
  canvas.addEventListener(type, releaseAim);
}
canvas.addEventListener("click", event => {
  if (action.state.armed || !nearby || moveStick.blocksClick(event) || aimStick.blocksClick(event)) return;
  const point = renderer.worldPoint(event.clientX, event.clientY);
  if (Math.abs(point.x - nearby.x) < 34 && Math.abs(point.y - nearby.y) < 33) interact();
});

function updateAim() {
  const { aim, weapon } = action.state;
  const deflection = Math.hypot(aimStick.x, aimStick.y);
  if (deflection > 0) {
    const { w, h } = renderer.camera;
    const grenade = weapon.kind === "grenade";
    const distance = grenade ? 24 + (weapon.range - 24) * deflection : Math.min(weapon.range, Math.max(26, Math.min(w, h) * 0.46));
    aim.x = player.x + aimStick.x * distance / deflection;
    aim.y = player.y - (grenade ? 0 : 9) + aimStick.y * distance / deflection;
    aim.visible = true;
    return true;
  }
  const target = pointer ?? shotRequest;
  if (target) {
    Object.assign(aim, renderer.worldPoint(target.x, target.y), {
      visible: Boolean(pointer) && target.x >= 0 && target.x <= canvas.clientWidth
        && target.y >= 0 && target.y <= canvas.clientHeight,
    });
  } else {
    aim.visible = false;
  }
  return false;
}

let shownAllies = [];
function updateAllyTimers() {
  const active = action.state.allies.filter(ally => ally.phase === "guard" && ally.remaining > 0);
  if (active.length !== shownAllies.length || active.some((ally, index) => ally !== shownAllies[index])) {
    shownAllies = active;
    allyTimers.hidden = !active.length;
    byId("game").style.setProperty("--ally-timer-height", active.length * 40 + "px");
    allyTimers.replaceChildren(...active.map(ally => {
      const timer = document.createElement("div");
      const name = document.createElement("span");
      timer.className = "ally-timer";
      timer.setAttribute("role", "timer");
      name.textContent = ally.name;
      timer.append(name, document.createElement("span"));
      return timer;
    }));
  }
  for (const [index, ally] of active.entries()) {
    const remaining = Math.ceil(ally.remaining);
    const label = Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0");
    const time = allyTimers.children[index].lastElementChild;
    if (time.textContent !== label) time.textContent = label;
  }
}

function frame(time) {
  const frameDuration = previousTime === undefined ? 0 : time - previousTime;
  const frameElapsed = frameDuration / 1000;
  const elapsed = Math.min(frameElapsed, 0.033);
  previousTime = time;
  const paused = gamePaused();
  const zoom = zoomLevels[zoomLevel];
  const canMove = !paused && !action.state.dead;
  const dx = moveStick.x + Number(keys.has("KeyD") || keys.has("ArrowRight")) - Number(keys.has("KeyA") || keys.has("ArrowLeft"));
  const dy = moveStick.y + Number(keys.has("KeyS") || keys.has("ArrowDown")) - Number(keys.has("KeyW") || keys.has("ArrowUp"));
  movePlayer(canMove ? dx : 0, canMove ? dy : 0, elapsed);
  if (!paused) {
    const entranceEvent = updateEntrance(frameDuration);
    if (entranceEvent === "open") showNotice("Дверь внизу справа открылась. Пройдите в основной зал.");
    else if (entranceEvent === "locked") {
      showNotice("Дверь за вами заперлась.");
      action.greetAtEntrance();
    }
  }
  renderer.follow(elapsed, false, zoom);
  const touchFiring = updateAim();
  if (!paused) action.update(elapsed, shootingPointer !== undefined, Boolean(shotRequest) || touchFiring, frameElapsed);
  shotRequest = undefined;
  if (!action.state.armed) {
    stopShooting();
    aimStick.reset();
  }
  if (action.state.dead) updateDeathDialog(time);
  moveStick.draw();
  aimStick.draw();
  updateInteraction(paused);
  if (health.value !== String(player.hp)) health.value = String(player.hp);
  if (armor.value !== String(player.armor)) armor.value = String(player.armor);
  if (coins.value !== String(action.state.coins)) coins.value = String(action.state.coins);
  if (tokens.value !== String(action.state.tokens)) tokens.value = String(action.state.tokens);
  while (activeNotices[0]?.expires <= action.state.time) activeNotices.shift().element.remove();
  while (activePickups[0]?.expires <= action.state.time) activePickups.shift().element.remove();
  if (!action.state.medal && !action.state.celebration) {
    if (achievements.has(finaleAchievement.event)) action.state.medal = true;
    else if (!paused && !action.state.dead && entrancePhase === "locked" && finaleTasks.every(task => achievements.has(task.event))) action.startCelebration();
  }
  updateWeaponSlots();
  updateAllyTimers();
  renderer.draw({ nearby, visited: terminal.visited, note, action: action.state, time: action.state.time });
  requestAnimationFrame(frame);
}

enterFullscreenButton.hidden = !document.fullscreenEnabled || !document.documentElement.requestFullscreen;
canvas.focus({ preventScroll: true });
requestAnimationFrame(frame);
