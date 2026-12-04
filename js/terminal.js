import { createFastfetch } from "./systems.js";
import { tasks } from "./tasks.js";

const byId = id => document.getElementById(id);
const fetchTask = tasks.find(task => task.command === "fastfetch" && task.repeats);

export function createTerminal(stations, systems, { getCopiedCommand, onMaintenance, opsec }) {
  const dialog = byId("computer");
  const terminal = byId("terminal-screen");
  const output = byId("terminal-output");
  const promptLabel = byId("prompt");
  const leaveButton = byId("leave");
  const clearButton = byId("clear-terminal");
  const fastfetchButton = byId("run-fastfetch");
  const pasteButton = byId("paste-command");
  const visited = new Set();
  let active;
  let selection;
  let pendingPaste;
  let fetchRuns = 0;

  const sessions = stations.map((station, index) => {
    const system = systems[index];
    const id = station.id;
    const intro = document.createElement("p");
    intro.className = "terminal-intro";
    intro.textContent = "Для задания скопируйте команду из записки у ПК и нажмите «Вставить».";
    return { id, system, station, lines: [intro], root: false };
  });

  function prompt() {
    const hostname = active.id.toLowerCase();
    return active.root ? "root@" + hostname + ":~#" : "operator@" + hostname + ":~$";
  }

  function scrollToBottom() {
    terminal.scrollTop = terminal.scrollHeight;
  }

  function setCommandsAvailable(available) {
    if (!available) pendingPaste = undefined;
    promptLabel.hidden = !available;
    fastfetchButton.disabled = !available;
    pasteButton.disabled = !available;
  }

  function open(station) {
    if (active || station.offline || station.busy) return;
    active = sessions[station.number - 1];
    setCommandsAvailable(true);
    clearButton.disabled = false;
    byId("computer-name").textContent = active.id;
    promptLabel.textContent = prompt();
    output.replaceChildren(...active.lines);
    dialog.showModal();
    scrollToBottom();
  }

  function close() {
    if (!active) return;
    pendingPaste = undefined;
    clearSelection();
    active = undefined;
    dialog.close();
    byId("room").focus({ preventScroll: true });
  }

  function addLine(node) {
    active.lines.push(node);
    output.append(node);
    if (active.lines.length > 120) active.lines.shift().remove();
  }

  function print(text, prefix) {
    const row = document.createElement("p");
    row.className = "terminal-line";
    if (prefix) {
      const tag = document.createElement("span");
      tag.className = "terminal-prompt";
      tag.textContent = prefix + " ";
      row.append(tag);
    }
    row.append(text);
    addLine(row);
  }

  function clear() {
    if (active.station.offline) return;
    pendingPaste = undefined;
    clearSelection();
    setCommandsAvailable(true);
    active.lines.length = 0;
    output.replaceChildren();
    scrollToBottom();
  }

  function complete(task, option, closeTerminal = true) {
    if (!onMaintenance(task, active.station, option.event)) return false;
    if (closeTerminal) {
      close();
    } else {
      setCommandsAvailable(false);
      clearButton.disabled = true;
      leaveButton.focus({ preventScroll: true });
      scrollToBottom();
    }
    return true;
  }

  function clearSelection() {
    if (!selection) return;
    selection.group.remove();
    selection = undefined;
  }

  function runOpsec(task) {
    const targets = opsec.targets;
    if (!targets.length) {
      opsec.destroyServers();
      print("взлом датацентров, успех");
      complete(task, task, false);
      return;
    }
    const group = document.createElement("div");
    const instructions = document.createElement("p");
    const list = document.createElement("div");
    instructions.className = "terminal-line";
    instructions.textContent = "Выберите робота стрелками ↑ и ↓ и нажмите Enter или коснитесь строки.";
    list.className = "terminal-targets";
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", "Враждебные роботы");
    const buttons = targets.map(robot => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = robot.name + " · " + (robot.reviveAt ? "перезапуск" : robot.hp + " HP");
      button.addEventListener("click", () => {
        if (!opsec.convert(robot)) return;
        clearSelection();
        print(robot.name + " теперь на вашей стороне.");
        if (!complete(task, task, false)) {
          setCommandsAvailable(true);
          pasteButton.focus({ preventScroll: true });
          scrollToBottom();
        }
      });
      return button;
    });
    list.append(...buttons);
    group.append(instructions, list);
    selection = { group, buttons };
    setCommandsAvailable(false);
    output.append(group);
    buttons[0].focus();
  }

  function maintenance(command) {
    const task = tasks.find(item => item.command === command || item.alternative?.command === command);
    if (!task) return false;
    const option = task.alternative?.command === command ? task.alternative : task;
    if (task.system !== active.system.name) {
      print("Эта операция предназначена для " + task.system + ".");
    } else if (task.setup && !active.root) {
      print("E: Недостаточно прав. Сначала выполните su -.");
    } else if (option.event === "opsec") {
      runOpsec(task);
    } else {
      complete(task, option);
    }
    return true;
  }

  function execute(command) {
    if (selection || active.station.offline) return;
    const text = command.trim();
    const normalized = text.replace(/\s+/g, " ");
    if (normalized === "clear") {
      clear();
      return;
    }

    print(text, prompt());
    switch (normalized) {
      case "exit":
        if (active.root) {
          active.root = false;
          promptLabel.textContent = prompt();
        } else {
          close();
          return;
        }
        break;
      case "fastfetch":
        addLine(createFastfetch(active.system, active.id.toLowerCase(), active.root ? "root" : "operator"));
        visited.add(active.station.number);
        if (active.system.name === fetchTask.system && fetchRuns < fetchTask.repeats) {
          fetchRuns++;
          print(fetchTask.title + " · " + fetchRuns + "/" + fetchTask.repeats);
          if (fetchRuns === fetchTask.repeats && complete(fetchTask, fetchTask, false)) fetchRuns = 0;
        }
        break;
      case "whoami":
        print(active.root ? "root" : "operator");
        break;
      case "pwd":
        print(active.root ? "/root" : "/home/operator");
        break;
      case "help":
        print("Команды: fastfetch, clear, exit, whoami, pwd, help. Задания с командами записаны на листке в офисе.");
        break;
      case "su -":
        if (active.system.name === "ALT Linux") {
          active.root = true;
          promptLabel.textContent = prompt();
        } else {
          print("su: доступ запрещён");
        }
        break;
      default:
        if (!maintenance(normalized)) print("bash: " + normalized.split(" ", 1)[0] + ": command not found");
    }
    if (active && !selection && !active.station.offline) scrollToBottom();
  }

  async function paste() {
    const copied = getCopiedCommand();
    if (copied) {
      execute(copied);
      return;
    }

    const request = {};
    pendingPaste = request;
    pasteButton.disabled = true;
    let text;
    try {
      text = (await navigator.clipboard?.readText())?.trim();
    } catch {
      text = "";
    }
    if (pendingPaste !== request) return;
    pendingPaste = undefined;
    pasteButton.disabled = false;
    if (text && text.length <= 160) {
      execute(text);
    } else {
      print(text ? "Команда слишком длинная." : "Скопируйте команду из записки у ПК и нажмите «Вставить».");
      scrollToBottom();
    }
  }

  function handleKey(event) {
    if (!selection || active.station.offline) return;
    if (["ArrowUp", "ArrowDown"].includes(event.code)) {
      event.preventDefault();
      const { buttons } = selection;
      const current = buttons.indexOf(document.activeElement);
      const direction = event.code === "ArrowUp" ? -1 : 1;
      const next = current < 0 ? 0 : (current + direction + buttons.length) % buttons.length;
      buttons[next].focus();
    } else if (event.code === "Enter" && selection.buttons.includes(event.target)) {
      event.preventDefault();
      if (!event.repeat) event.target.click();
    }
  }

  leaveButton.addEventListener("click", close);
  clearButton.addEventListener("click", clear);
  fastfetchButton.addEventListener("click", () => execute("fastfetch"));
  pasteButton.addEventListener("click", paste);
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    close();
  });

  return { open, handleKey, visited, get isOpen() { return Boolean(active); } };
}
