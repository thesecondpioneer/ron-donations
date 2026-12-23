"use strict";
const $ = (selector) => document.querySelector(selector);
const names = {
  random: "Случайный",
  zombie: "Зомби",
  skeleton: "Скелет",
  creeper: "Крипер",
  spider: "Паук",
  slime: "Слизень",
  enderman: "Эндермен",
  warden: "Хранитель",
  husk: "Кадавр",
  stray: "Зимогор",
  drowned: "Утопленник",
  poison_spider: "Ядовитый паук",
  zombie_piglin: "Зомби-пиглин",
  militia: "Ополченец",
  vindicator: "Поборник",
  pillager: "Разбойник",
  iron_golem: "Железный голем",
  evoker: "Вызыватель",
  ravager: "Разоритель",
  brute: "Брут",
  headhunter: "Охотник за головами",
  hoglin: "Хоглин",
  magma_cube: "Магмовый куб",
  blaze: "Ифрит",
  wither_skeleton: "Скелет-иссушитель",
  ghast: "Гаст",
};
const effects = {
  speed: ["Ускорение", "Скорость движения +5%", "speed"],
  invincible: ["Неуязвимость", "Защита от урона", "shield"],
  slow: ["Замедление", "Скорость движения и атаки −10%", "slowness"],
  stun: ["Оглушение", "Юниты не могут двигаться и атаковать", "mace"],
  inefficiency: [
    "Снижение эффективности",
    "Эффективность рабочих −20%",
    "mining_fatigue",
  ],
  sabotage: ["Саботаж", "−10% здоровья построек без разрушения", "tnt_side"],
};
const costs = Object.values(balance.costs);
const prices = {
  ...balance.costs,
  random: Math.ceil(costs.length / costs.reduce((a, b) => a + 1 / b, 0)),
};
const limit = balance.maximumSpawnedEnemiesPerEvent;
const factor = $("#factor");
factor.value = balance.priceMultiplier;
const minimumDonation = 35;
const payable = amount => Math.max(minimumDonation, amount);
const money = (n) => n.toLocaleString("ru-RU") + " ₽";
const art = (id) =>
  id === "random"
    ? '<span class="dice">?</span>'
    : '<img alt="" src="art/' + id + '.png">';
const button = (key, id, label, active) =>
  `<button data-${key}="${id}" aria-pressed="${active === id}">${label}</button>`;
let side = "help",
  mode = "army",
  choice = "",
  cart = new Map(),
  copied;
const count = () => [...cart.values()].reduce((a, b) => a + b, 0);

function render() {
  document.body.dataset.side = side;
  for (const tab of document.querySelectorAll("nav button"))
    tab.setAttribute("aria-pressed", tab.dataset.side === side);
  const modes =
    side === "join"
      ? { join: "Вступить", powerup: "Усилить юнита", skin: "Сменить скин" }
      : {
          army: "Армия",
          effects: "Эффекты",
          ...(side === "hurt" ? { wave: "Усилить волну" } : {}),
        };
  $("#options").innerHTML = Object.entries(modes)
    .map(([id, label]) => button("mode", id, label, mode))
    .join("");
  let html = "";
  if (mode === "army") {
    html = `<div class="line heading"><h2>Собери ${side === "help" ? "союзный" : "вражеский"} отряд</h2><b id="count"></b></div>
      <div class="grid">${Object.entries(names)
        .filter(([id]) => prices[id])
        .map(
          ([id, name]) =>
            `<button data-unit="${id}" data-add="${id}" aria-label="Добавить: ${name}">${art(id)}<output></output></button>`,
        )
        .join("")}<i></i></div>
      <div id="inspect">Нажми на юнита, чтобы добавить его</div>
      <h2>Отряд <small>Нажми, чтобы убрать</small></h2>
      <div class="grid" id="squad"></div>
      <p>До первой волны случайно выпадают только наземные юниты. ${side === "help" ? "Для подкрепления нужна готовая ратуша." : "Для атаки нужны свободные точки появления врагов."}</p>`;
  } else if (mode === "effects") {
    const list =
      side === "help"
        ? ["speed", "invincible"]
        : ["slow", "stun", "inefficiency", "sabotage"];
    html =
      "<h2>Выбери эффект</h2>" +
      list
        .map((id) => {
          const [name, desc, icon] = effects[id];
          const time = balance.seconds[id];
          return button(
            "effect",
            id,
            `${art(icon)}<span>${name}<small>${desc}${time ? " · " + time + " сек." : ""}</small></span><b data-price="${balance.effectCost}"></b>`,
            choice,
          );
        })
        .join("");
  } else if (mode === "wave") {
    html = `<h2>Усиль следующую волну</h2><p>Максимум с учётом других донатов: +${balance.maximumNextWavePopulationBonus}. Усиления от других донатов не отображаются в конструкторе.</p>
      <label>Добавить населения <output id="bonus"></output><input type="range" id="wave" min="1" max="${balance.maximumNextWavePopulationBonus}" value="${balance.populationBonusPerContributionCost}"></label>
      <p>Оплата за каждые ${balance.populationBonusPerContributionCost} ед. с округлением вверх.</p>`;
  } else {
    html = mode === "join" ? "<h2>Стань юнитом на стриме</h2>"
      : mode === "skin" ? "<h2>Смени скин юнита</h2><p>Донать под тем же ником, что и при вступлении. Сумма пойдёт на усиление.</p>"
      : "<h2>Усиль своего юнита</h2><p>Донать под тем же ником, что и при вступлении.</p>";
    if (mode !== "powerup") html += `
      <div class="skin"><div><label>Ник для скина<input id="skin" placeholder="Например, Steve" maxlength="16" autocomplete="off"></label>
      <button id="preview">Показать скин</button><small id="hint"></small></div><img id="avatar" alt="" src="art/villager.png"></div>`;
    if (mode !== "join") html += `<p>Для расчёта характеристик укажи сумму за вход, усиления и смены скина.</p>
       <label>Уже внесено, ₽<input type="number" min="0" required id="previous" value="${balance.baseMinimumContributionToSpawn * factor.value}"></label>`;
    html += `<label>Сумма нового доната, ₽ (от ${minimumDonation} ₽)<input id="amount" type="number" min="${minimumDonation}" required value="${payable(factor.value * (mode === "join" ? balance.baseMinimumContributionToSpawn : 1))}"></label><input type="range" id="upgrade" aria-label="Сумма нового доната"><div id="stats"></div>`;
  }
  $("#picker").innerHTML = html;
  update();
}

function stats(total, entry, extra) {
  const progress = Math.min(1, Math.max(0, (total - entry) / extra));
  const scale = (base, max) =>
    Math.min(base, max) + (max - Math.min(base, max)) * progress;
  const values = {
    Здоровье: scale(40, 25 * (1 + balance.maximumHealthBonusMultiplier)),
    Урон: scale(3.5, 1 + balance.maximumAttackDamageBonusMultiplier),
    Броня: progress * balance.maximumArmorPoints,
    "Атак / сек": scale(
      0.6,
      0.5 * (1 + balance.maximumAttackSpeedBonusMultiplier),
    ),
    Скорость:
      0.25 * (1 + progress * balance.maximumMovementSpeedBonusMultiplier),
    "Работа, ×": 1 + progress * balance.maximumWorkRateBonusMultiplier,
    Вместимость: Math.round(
      100 * (1 + progress * balance.maximumCarryCapacityBonusMultiplier),
    ),
  };
  $("#stats").innerHTML =
    `<p>Вход: ${money(payable(entry))} · Максимум: ${money(payable(entry + extra))}</p>

    ${
      total < entry
        ? "До появления не хватает " + money(entry - total)
        : '<div class="stats">' +
          Object.entries(values)
            .map(
              ([label, n]) =>
                `<span>${label}<b>${n.toLocaleString("ru-RU")}</b></span>`,
            )
            .join("") +
          "</div>"
    }`;
}

function update() {
  const m = factor.validity.valid ? factor.valueAsNumber : 0;
  let amount = 0,
    command = "",
    rows = [],
    hint = "Выбери действие";
  for (const el of document.querySelectorAll("[data-price]"))
    el.textContent = m ? money(payable(el.dataset.price * m)) : "—";
  if (mode === "army") {
    hint = "Добавь юнитов в отряд";
    $("#count").textContent = count() + " / " + limit;
    for (const card of document.querySelectorAll("[data-unit]")) {
      const n = cart.get(card.dataset.unit) || 0;
      card.classList.toggle("picked", n > 0);
      card.querySelector("output").value = n || "";
      card.setAttribute("aria-disabled", count() >= limit);
      card.setAttribute("aria-label", names[card.dataset.unit]+" · "+money(payable(prices[card.dataset.unit]*m)));
      card.onfocus = card.onpointerenter = () => {
        $("#inspect").dataset.id=card.dataset.unit;
        $("#inspect").textContent = card.getAttribute("aria-label");
      };
      if ($("#inspect").dataset.id===card.dataset.unit)
        $("#inspect").textContent=m?card.getAttribute("aria-label"):"Проверь множитель";
    }
    $("#squad").innerHTML = [...cart].map(([id,n]) =>
      `<button data-minus="${id}" aria-label="Убрать: ${names[id]}">${art(id)}<output>${n}</output></button>`
    ).join("") + "<i></i>".repeat(Math.max(0,9-cart.size));
    const parts = [];
    for (const [id, n] of cart) {
      parts.push(id + (n > 1 ? " " + n : ""));
      amount += prices[id] * m * n;
      rows.push(names[id] + " × " + n);
    }
    if (parts.length)
      command = (side === "help" ? "reinforce " : "spawn ") + parts.join(" ");
  } else if (mode === "effects" && choice) {
    command = choice;
    amount = balance.effectCost * m;
    rows.push(effects[choice][0]);
  } else if (mode === "wave") {
    const n = Number($("#wave").value);
    $("#bonus").value = "+" + n;
    amount =
      m *
      Math.max(
        balance.baseMinimumContributionForWaveEvents,
        Math.ceil(n / balance.populationBonusPerContributionCost) *
          balance.basePopulationBonusContributionCost,
      );
    command = "buffwave pop " + n;
    rows.push("Население волны +" + n);
  } else if (side === "join") {
    const entry = m * balance.baseMinimumContributionToSpawn;
    const valid =
      $("#amount").validity.valid &&
      (!$("#previous") || $("#previous").validity.valid);
    const slider = $("#upgrade");
    slider.min = mode === "join" ? payable(entry) : minimumDonation;
    slider.max = Math.max(Number(slider.min), entry + m * balance.baseAdditionalContributionForMaximumStats - Number($("#previous")?.value || 0));
    slider.value = $("#amount").value;
    slider.disabled = !m || slider.min === slider.max;
    amount = valid ? Number($("#amount").value) : 0;
    const name = $("#skin")?.value.trim();
    hint = "Укажи ник для скина";
    if (mode === "powerup") command = "powerup";
    else if (/^[a-zA-Z0-9_]{1,16}$/.test(name)) command = mode + " " + name;
    if (!valid || (mode === "join" && amount < entry)) {
      command = "";
      hint = valid ? "Минимум для входа: " + money(entry) : "Проверь сумму";
    }
    if (command) rows.push(mode === "join" ? "Вход в игру" : mode === "skin" ? "Смена скина" : "Усиление юнита");
    if (m && valid)
      stats(
        amount + Number($("#previous")?.value || 0),
        entry,
        balance.baseAdditionalContributionForMaximumStats * m,
      );
    else $("#stats").replaceChildren();
  }
  if (!m) {
    command = "";
    hint = "Проверь множитель";
    rows = [];
  }
  $("#items").textContent = rows.join(" · ") || hint;
  if (amount > 0) amount = payable(amount);
  $("#sum").textContent = money(amount);
  $("#command").value = command;
  $("#command").placeholder = hint;
  $("#copy").disabled = !command;
  $("#copy span").textContent = "Скопировать команду";
  $("#jump").textContent = "Твой донат · " + money(amount) + " ↓";
  $("#jump").hidden = !command;
}

document.addEventListener("contextmenu", e => {
  const slot=e.target.closest("[data-unit]");
  if(!slot)return;
  e.preventDefault();
  document.querySelector('[data-minus="'+slot.dataset.unit+'"]')?.click();
});
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const d = btn.dataset;
  if (d.side === side || d.mode === mode) return;
  if (d.side || d.mode || btn.id === "clear") {
    if (d.side) side = d.side;
    if (d.side || d.mode) mode = d.mode || (side === "join" ? "join" : "army");
    choice = "";
    cart.clear();
    render();
    return;
  }
  if (d.effect) {
    choice = d.effect;
    render();
    return;
  }
  if (d.add || d.minus) {
    if(d.add && count()>=limit)return;
    const id = d.add || d.minus;
    const n = (cart.get(id) || 0) + (d.add ? 1 : -1);
    if (n) cart.set(id, n);
    else cart.delete(id);
    update();
    $("#inspect").dataset.id=id;
    $("#inspect").textContent=factor.validity.valid?names[id]+" · "+money(payable(prices[id]*factor.value)):"Проверь множитель";
  }
  if (btn.id === "info") $("dialog").showModal();
  if (btn.id === "close") $("dialog").close();
  if (btn.id === "preview") {
    const name = $("#skin").value.trim();
    if (!/^[a-zA-Z0-9_]{1,16}$/.test(name)) {
      $("#hint").textContent = "Нужен ник Minecraft";
      return;
    }
    const image = $("#avatar");
    image.onerror = () => {
      image.onerror = null;
      image.src = "art/villager.png";
      $("#hint").textContent = "Скин недоступен";
    };
    image.referrerPolicy = "no-referrer";
    image.src = "https://mc-heads.net/body/" + name;
  }
  if (btn.id === "copy") {
    try {
      await navigator.clipboard.writeText($("#command").value);
      $("#copy span").textContent = "Команда скопирована!";
    } catch {
      $("#command").select();
      $("#copy span").textContent = "Скопируй выделенный текст";
    }
    clearTimeout(copied);
    copied = setTimeout(
      () => ($("#copy span").textContent = "Скопировать команду"),
      2500,
    );
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "upgrade") $("#amount").value = e.target.value;
  if (e.target === factor && $("#amount") && factor.validity.valid) {
    $("#amount").value =
      payable(factor.value * (mode === "join" ? balance.baseMinimumContributionToSpawn : 1));
  }
  if (e.target.id === "skin") {
    $("#avatar").src = "art/villager.png";
    $("#hint").textContent = "";
  }
  update();
});
for (const link of document.querySelectorAll("#links a")) {
  link.target = "_blank";
  link.rel = "noopener noreferrer";
}
new IntersectionObserver(([entry]) => {
  $("#jump").classList.toggle("near-checkout", entry.isIntersecting);
}).observe($("#checkout"));
render();
