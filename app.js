const DATA_FILE = "./raw_pages/data_with_quick_slot_items.json";

let data = null;

const AMMO_STACK_SIZES = {
  light_ammo: 100,
  medium_ammo: 80,
  heavy_ammo: 60,
  shotgun_ammo: 20,
  launcher_ammo: 24,
};

const RARE_MATERIAL_HINTS = [
  "mod components",
  "advanced",
  "complex",
  "heavy gun parts",
  "magnetic accelerator",
  "arc circuitry",
  "power rod",
  "voltage converter",
  "processor",
];

const state = {
  primaryWeaponId: null,
  secondaryWeaponId: null,
  shieldId: null,
  augmentId: null,

  primaryAmmoId: null,
  secondaryAmmoId: null,
  primaryAmmoStackCount: 2,
  secondaryAmmoStackCount: 2,

  activeGadgetSlot: 0,
  gadgetIds: [null, null, null, null],

  loadoutMenuOpen: false,
  activePickerType: null,
  activePickerSlotIndex: null,
};

const elements = {
  currentMaterialTypes: document.getElementById("currentMaterialTypes"),
  currentMaterialCount: document.getElementById("currentMaterialCount"),
  currentCostList: document.getElementById("currentCostList"),

  weaponCount: document.getElementById("weaponCount"),
  shieldCount: document.getElementById("shieldCount"),
  gadgetCount: document.getElementById("gadgetCount"),

  primaryWeaponSlot: document.getElementById("primaryWeaponSlot"),
  secondaryWeaponSlot: document.getElementById("secondaryWeaponSlot"),
  shieldSlot: document.getElementById("shieldSlot"),
  augmentSlot: document.getElementById("augmentSlot"),

  // Preferred new HTML IDs.
  primaryAmmoSlot: document.getElementById("primaryAmmoSlot"),
  secondaryAmmoSlot: document.getElementById("secondaryAmmoSlot"),

  // Old fallback ID, in case your HTML still has only one ammo slot.
  ammoSlot: document.getElementById("ammoSlot"),

  quickUseCounter: document.getElementById("quickUseCounter"),
  quickSlots: document.querySelectorAll("[data-gadget-slot]"),

  quickUseMenu: document.getElementById("quickUseMenu"),
  quickUseMenuBackdrop: document.getElementById("quickUseMenuBackdrop"),
  quickUseMenuTitle: document.getElementById("quickUseMenuTitle"),
  quickUseMenuSearch: document.getElementById("quickUseMenuSearch"),
  quickUseMenuList: document.getElementById("quickUseMenuList"),
  quickUseMenuClose: document.getElementById("quickUseMenuClose"),

  primaryWeaponSearch: document.getElementById("primaryWeaponSearch"),
  secondaryWeaponSearch: document.getElementById("secondaryWeaponSearch"),
  shieldSearch: document.getElementById("shieldSearch"),
  augmentSearch: document.getElementById("augmentSearch"),
  ammoSearch: document.getElementById("ammoSearch"),
  gadgetSearch: document.getElementById("gadgetSearch"),

  primaryWeaponList: document.getElementById("primaryWeaponList"),
  secondaryWeaponList: document.getElementById("secondaryWeaponList"),
  shieldList: document.getElementById("shieldList"),
  augmentList: document.getElementById("augmentList"),
  ammoList: document.getElementById("ammoList"),
  gadgetList: document.getElementById("gadgetList"),

  materialsList: document.getElementById("materialsList"),

  playstyleFilter: document.getElementById("playstyleFilter"),
  budgetFilter: document.getElementById("budgetFilter"),
  rangeFilter: document.getElementById("rangeFilter"),
  survivabilityFilter: document.getElementById("survivabilityFilter"),
  blueprintFilter: document.getElementById("blueprintFilter"),
  generateKitsButton: document.getElementById("generateKitsButton"),
  generatedKitsList: document.getElementById("generatedKitsList"),
};

async function loadData() {
  const response = await fetch(DATA_FILE);

  if (!response.ok) {
    throw new Error(`Could not load ${DATA_FILE}`);
  }

  data = await response.json();

  normalizeData();
  ensureAmmoControls();
  attachEvents();
  render();
}

function normalizeData() {
  data.guns = data.guns || [];
  data.shields = data.shields || [];
  data.augments = data.augments || [];
  data.ammunition = data.ammunition || [];

  data.gadgets = [
    ...(data.gadgets || []),
    ...(data.grenades || []),
    ...(data.medical || []),
    ...(data.utilities || []),
    ...(data.utility || []),
  ];
}

function ensureAmmoControls() {
  if (!elements.ammoList) return;

  const existing = document.getElementById("ammoStackControls");

  if (existing) {
    elements.primaryAmmoStackInput = document.getElementById("primaryAmmoStackInput");
    elements.secondaryAmmoStackInput = document.getElementById("secondaryAmmoStackInput");
    elements.ammoRoundPreview = document.getElementById("ammoRoundPreview");
    return;
  }

  const controls = document.createElement("div");
  controls.id = "ammoStackControls";
  controls.className = "ammoStackControls";
  controls.innerHTML = `
    <label>Ammo stacks</label>

    <div class="ammoStackGroup">
      <span class="ammoStackLabel">Primary Ammo</span>
      <div class="ammoStackRow">
        <button type="button" id="primaryAmmoStackMinus">-</button>
        <input id="primaryAmmoStackInput" type="number" min="1" step="1" value="2" />
        <button type="button" id="primaryAmmoStackPlus">+</button>
      </div>
    </div>

    <div class="ammoStackGroup">
      <span class="ammoStackLabel">Secondary Ammo</span>
      <div class="ammoStackRow">
        <button type="button" id="secondaryAmmoStackMinus">-</button>
        <input id="secondaryAmmoStackInput" type="number" min="1" step="1" value="2" />
        <button type="button" id="secondaryAmmoStackPlus">+</button>
      </div>
    </div>

    <p id="ammoRoundPreview" class="hint">Select ammo to see round counts.</p>
  `;

  elements.ammoList.parentNode.insertBefore(controls, elements.ammoList);

  elements.primaryAmmoStackInput = document.getElementById("primaryAmmoStackInput");
  elements.secondaryAmmoStackInput = document.getElementById("secondaryAmmoStackInput");

  elements.primaryAmmoStackMinus = document.getElementById("primaryAmmoStackMinus");
  elements.primaryAmmoStackPlus = document.getElementById("primaryAmmoStackPlus");

  elements.secondaryAmmoStackMinus = document.getElementById("secondaryAmmoStackMinus");
  elements.secondaryAmmoStackPlus = document.getElementById("secondaryAmmoStackPlus");

  elements.ammoRoundPreview = document.getElementById("ammoRoundPreview");
}

function attachEvents() {
  addInputListener(elements.primaryWeaponSearch, renderPrimaryWeaponList);
  addInputListener(elements.secondaryWeaponSearch, renderSecondaryWeaponList);
  addInputListener(elements.shieldSearch, renderShieldList);
  addInputListener(elements.augmentSearch, renderAugmentList);
  addInputListener(elements.ammoSearch, renderAmmoList);
  addInputListener(elements.gadgetSearch, renderGadgetList);

  bindLoadoutSlot(elements.primaryWeaponSlot, () => {
    openLoadoutMenu("primaryWeapon");
  });

  bindLoadoutSlot(elements.secondaryWeaponSlot, () => {
    openLoadoutMenu("secondaryWeapon");
  });

  bindLoadoutSlot(elements.shieldSlot, () => {
    openLoadoutMenu("shield");
  });

  bindLoadoutSlot(elements.augmentSlot, () => {
    openLoadoutMenu("augment");
  });

  bindLoadoutSlot(elements.primaryAmmoSlot, () => {
    openLoadoutMenu("primaryAmmo");
  });

  bindLoadoutSlot(elements.secondaryAmmoSlot, () => {
    openLoadoutMenu("secondaryAmmo");
  });

  // Fallback: if the HTML still only has one ammo slot, make it select primary ammo.
  bindLoadoutSlot(elements.ammoSlot, () => {
    openLoadoutMenu("primaryAmmo");
  });

  elements.quickSlots.forEach((slot) => {
    slot.addEventListener("click", () => {
      openLoadoutMenu("gadget", Number(slot.dataset.gadgetSlot));
    });
  });

  if (elements.quickUseMenuSearch) {
    elements.quickUseMenuSearch.addEventListener("input", renderLoadoutMenuItems);
  }

  if (elements.quickUseMenuClose) {
    elements.quickUseMenuClose.addEventListener("click", closeLoadoutMenu);
  }

  if (elements.quickUseMenuBackdrop) {
    elements.quickUseMenuBackdrop.addEventListener("click", closeLoadoutMenu);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && state.loadoutMenuOpen) {
      closeLoadoutMenu();
    }
  });

  if (elements.primaryAmmoStackInput) {
    elements.primaryAmmoStackInput.addEventListener("input", () => {
      const value = Number(elements.primaryAmmoStackInput.value);

      state.primaryAmmoStackCount =
        Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;

      renderLoadoutSlots();
      renderAmmoStackPreview();
      renderMaterials();
    });
  }

  if (elements.secondaryAmmoStackInput) {
    elements.secondaryAmmoStackInput.addEventListener("input", () => {
      const value = Number(elements.secondaryAmmoStackInput.value);

      state.secondaryAmmoStackCount =
        Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;

      renderLoadoutSlots();
      renderAmmoStackPreview();
      renderMaterials();
    });
  }

  if (elements.primaryAmmoStackMinus) {
    elements.primaryAmmoStackMinus.addEventListener("click", () => {
      state.primaryAmmoStackCount = Math.max(1, state.primaryAmmoStackCount - 1);
      syncAmmoStackInputs();
      renderLoadoutSlots();
      renderAmmoStackPreview();
      renderMaterials();
    });
  }

  if (elements.primaryAmmoStackPlus) {
    elements.primaryAmmoStackPlus.addEventListener("click", () => {
      state.primaryAmmoStackCount += 1;
      syncAmmoStackInputs();
      renderLoadoutSlots();
      renderAmmoStackPreview();
      renderMaterials();
    });
  }

  if (elements.secondaryAmmoStackMinus) {
    elements.secondaryAmmoStackMinus.addEventListener("click", () => {
      state.secondaryAmmoStackCount = Math.max(1, state.secondaryAmmoStackCount - 1);
      syncAmmoStackInputs();
      renderLoadoutSlots();
      renderAmmoStackPreview();
      renderMaterials();
    });
  }

  if (elements.secondaryAmmoStackPlus) {
    elements.secondaryAmmoStackPlus.addEventListener("click", () => {
      state.secondaryAmmoStackCount += 1;
      syncAmmoStackInputs();
      renderLoadoutSlots();
      renderAmmoStackPreview();
      renderMaterials();
    });
  }

  if (elements.generateKitsButton) {
    elements.generateKitsButton.addEventListener("click", renderGeneratedKits);
  }
}

function addInputListener(element, callback) {
  if (!element) {
    console.warn("Missing input element for callback:", callback.name);
    return;
  }

  element.addEventListener("input", callback);
}

function bindLoadoutSlot(element, callback) {
  if (!element) return;

  element.addEventListener("click", callback);
  element.setAttribute("role", "button");
  element.setAttribute("tabindex", "0");

  element.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      callback();
    }
  });
}

function render() {
  elements.weaponCount.textContent = data.guns.length;
  elements.shieldCount.textContent = data.shields.length;
  elements.gadgetCount.textContent = data.gadgets.length;

  renderPrimaryWeaponList();
  renderSecondaryWeaponList();
  renderShieldList();
  renderAugmentList();
  renderAmmoList();
  renderGadgetList();

  renderLoadoutSlots();
  renderQuickSlots();
  renderAmmoStackPreview();
  renderMaterials();

  if (state.loadoutMenuOpen) {
    renderLoadoutMenuItems();
  }
}

function renderPrimaryWeaponList() {
  renderItemList({
    container: elements.primaryWeaponList,
    items: data.guns,
    query: elements.primaryWeaponSearch.value,
    selectedId: state.primaryWeaponId,
    onSelect: (item) => {
      state.primaryWeaponId = item.id;
      autoSelectAmmoFromWeapon(item, "primaryAmmoId");
      render();
    },
  });
}

function renderSecondaryWeaponList() {
  renderItemList({
    container: elements.secondaryWeaponList,
    items: data.guns,
    query: elements.secondaryWeaponSearch.value,
    selectedId: state.secondaryWeaponId,
    onSelect: (item) => {
      state.secondaryWeaponId = item.id;
      autoSelectAmmoFromWeapon(item, "secondaryAmmoId");
      render();
    },
  });
}

function renderShieldList() {
  renderItemList({
    container: elements.shieldList,
    items: data.shields,
    query: elements.shieldSearch.value,
    selectedId: state.shieldId,
    onSelect: (item) => {
      state.shieldId = item.id;
      render();
    },
  });
}

function renderAugmentList() {
  renderItemList({
    container: elements.augmentList,
    items: data.augments,
    query: elements.augmentSearch.value,
    selectedId: state.augmentId,
    onSelect: (item) => {
      state.augmentId = item.id;
      render();
    },
  });
}

function renderAmmoList() {
  renderItemList({
    container: elements.ammoList,
    items: data.ammunition,
    query: elements.ammoSearch.value,
    selectedId: state.primaryAmmoId,
    onSelect: (item) => {
      state.primaryAmmoId = item.id;
      render();
    },
  });
}

function renderGadgetList() {
  renderItemList({
    container: elements.gadgetList,
    items: data.gadgets,
    query: elements.gadgetSearch.value,
    selectedId: state.gadgetIds[state.activeGadgetSlot],
    onSelect: (item) => {
      state.gadgetIds[state.activeGadgetSlot] = item.id;

      if (elements.gadgetSearch) {
        elements.gadgetSearch.value = "";
      }

      render();
    },
  });
}

function renderItemList({ container, items, query, selectedId, onSelect }) {
  if (!container) return;

  container.innerHTML = "";

  const filteredItems = filterItems(items, query);

  if (filteredItems.length === 0) {
    const empty = document.createElement("p");
    empty.className = "emptyText";
    empty.textContent = "No items found.";
    container.appendChild(empty);
    return;
  }

  filteredItems.forEach((item) => {
    const button = document.createElement("button");
    button.className = "itemButton";
    button.type = "button";

    if (item.id === selectedId) {
      button.classList.add("selected");
    }

    const name = document.createElement("strong");
    name.textContent = getItemName(item);

    const meta = document.createElement("span");
    meta.textContent = getItemMeta(item);

    button.appendChild(name);
    button.appendChild(meta);

    button.addEventListener("click", () => onSelect(item));

    container.appendChild(button);
  });
}

function openLoadoutMenu(pickerType, slotIndex = null) {
  state.activePickerType = pickerType;
  state.activePickerSlotIndex = slotIndex;
  state.loadoutMenuOpen = true;

  if (pickerType === "gadget" && slotIndex !== null) {
    state.activeGadgetSlot = slotIndex;
    renderQuickSlots();
  }

  const config = getLoadoutPickerConfig();

  if (!config) return;

  if (elements.quickUseMenuTitle) {
    elements.quickUseMenuTitle.textContent = config.title;
  }

  if (elements.quickUseMenuSearch) {
    elements.quickUseMenuSearch.value = "";
    elements.quickUseMenuSearch.placeholder = config.placeholder;
  }

  renderLoadoutMenuItems();

  if (elements.quickUseMenuBackdrop) {
    elements.quickUseMenuBackdrop.hidden = false;
  }

  if (elements.quickUseMenu) {
    elements.quickUseMenu.classList.add("open");
    elements.quickUseMenu.setAttribute("aria-hidden", "false");
  }

  window.setTimeout(() => {
    if (elements.quickUseMenuSearch) {
      elements.quickUseMenuSearch.focus();
    }
  }, 0);
}

function closeLoadoutMenu() {
  state.loadoutMenuOpen = false;
  state.activePickerType = null;
  state.activePickerSlotIndex = null;

  if (elements.quickUseMenu) {
    elements.quickUseMenu.classList.remove("open");
    elements.quickUseMenu.setAttribute("aria-hidden", "true");
  }

  if (elements.quickUseMenuBackdrop) {
    elements.quickUseMenuBackdrop.hidden = true;
  }
}

function getLoadoutPickerConfig() {
  switch (state.activePickerType) {
    case "primaryWeapon":
      return {
        title: "Select Primary Weapon",
        placeholder: "Search weapons...",
        items: data.guns,
        selectedId: state.primaryWeaponId,
        onSelect: (item) => {
          state.primaryWeaponId = item.id;
          autoSelectAmmoFromWeapon(item, "primaryAmmoId");
        },
      };

    case "secondaryWeapon":
      return {
        title: "Select Secondary Weapon",
        placeholder: "Search weapons...",
        items: data.guns,
        selectedId: state.secondaryWeaponId,
        onSelect: (item) => {
          state.secondaryWeaponId = item.id;
          autoSelectAmmoFromWeapon(item, "secondaryAmmoId");
        },
      };

    case "shield":
      return {
        title: "Select Shield",
        placeholder: "Search shields...",
        items: data.shields,
        selectedId: state.shieldId,
        onSelect: (item) => {
          state.shieldId = item.id;
        },
      };

    case "augment":
      return {
        title: "Select Augment",
        placeholder: "Search augments...",
        items: data.augments,
        selectedId: state.augmentId,
        onSelect: (item) => {
          state.augmentId = item.id;
        },
      };

    case "primaryAmmo":
      return {
        title: "Select Primary Ammo",
        placeholder: "Search primary ammo...",
        items: data.ammunition,
        selectedId: state.primaryAmmoId,
        onSelect: (item) => {
          state.primaryAmmoId = item.id;
        },
      };

    case "secondaryAmmo":
      return {
        title: "Select Secondary Ammo",
        placeholder: "Search secondary ammo...",
        items: data.ammunition,
        selectedId: state.secondaryAmmoId,
        onSelect: (item) => {
          state.secondaryAmmoId = item.id;
        },
      };

    case "gadget":
      return {
        title: `Select Quick-Use Slot ${state.activeGadgetSlot + 1}`,
        placeholder: "Search medical, grenades, gadgets...",
        items: data.gadgets,
        selectedId: state.gadgetIds[state.activeGadgetSlot],
        onSelect: (item) => {
          state.gadgetIds[state.activeGadgetSlot] = item.id;
        },
      };

    default:
      return null;
  }
}

function renderLoadoutMenuItems() {
  if (!elements.quickUseMenuList) return;

  const config = getLoadoutPickerConfig();

  if (!config) return;

  const query = elements.quickUseMenuSearch ? elements.quickUseMenuSearch.value : "";
  const filteredItems = filterItems(config.items, query);

  elements.quickUseMenuList.innerHTML = "";

  if (filteredItems.length === 0) {
    const empty = document.createElement("p");
    empty.className = "quickUseMenuEmpty";
    empty.textContent = "No items found.";
    elements.quickUseMenuList.appendChild(empty);
    return;
  }

  filteredItems.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "quickUseMenuItem";

    if (item.id === config.selectedId) {
      button.classList.add("selected");
    }

    const name = document.createElement("strong");
    name.textContent = getItemName(item);

    const meta = document.createElement("span");
    meta.textContent = getLoadoutMenuItemMeta(item);

    button.appendChild(name);
    button.appendChild(meta);

    button.addEventListener("click", () => {
      config.onSelect(item);
      closeLoadoutMenu();
      render();
    });

    elements.quickUseMenuList.appendChild(button);
  });
}

function getLoadoutMenuItemMeta(item) {
  const parts = [];

  if (item.type) parts.push(item.type);
  if (item.rarity) parts.push(item.rarity);
  if (item.ammo_type) parts.push(item.ammo_type);
  if (item.trader) parts.push(`Trader: ${item.trader}`);
  if (item.healing) parts.push(`Healing: ${item.healing}`);
  if (item.damage) parts.push(`Damage: ${item.damage}`);
  if (item.duration) parts.push(`Duration: ${item.duration}`);

  if (isAmmoItem(item)) {
    parts.push(`Stack: ${getAmmoStackSize(item)} rounds`);
  }

  const materials = getCraftMaterials(item);
  const materialCount = Object.keys(materials).length;

  if (materialCount > 0) {
    parts.push(`${materialCount} material${materialCount === 1 ? "" : "s"}`);
  }

  return parts.length > 0 ? parts.join(" • ") : item.id;
}

function renderLoadoutSlots() {
  const primaryWeapon = findById(data.guns, state.primaryWeaponId);
  const secondaryWeapon = findById(data.guns, state.secondaryWeaponId);
  const shield = findById(data.shields, state.shieldId);
  const augment = findById(data.augments, state.augmentId);

  const primaryAmmo = findById(data.ammunition, state.primaryAmmoId);
  const secondaryAmmo = findById(data.ammunition, state.secondaryAmmoId);

  renderSlot(elements.primaryWeaponSlot, "Primary Weapon", primaryWeapon);
  renderSlot(elements.secondaryWeaponSlot, "Secondary Weapon", secondaryWeapon);
  renderSlot(elements.shieldSlot, "Shield", shield);
  renderSlot(elements.augmentSlot, "Augment", augment);

  if (elements.primaryAmmoSlot || elements.secondaryAmmoSlot) {
    renderAmmoSlot(
      elements.primaryAmmoSlot,
      "Primary Ammo",
      primaryAmmo,
      state.primaryAmmoStackCount
    );

    renderAmmoSlot(
      elements.secondaryAmmoSlot,
      "Secondary Ammo",
      secondaryAmmo,
      state.secondaryAmmoStackCount
    );
  } else {
    renderCombinedAmmoSlot(elements.ammoSlot, primaryAmmo, secondaryAmmo);
  }
}

function renderSlot(slotElement, label, item) {
  if (!slotElement) return;

  slotElement.innerHTML = "";

  const labelEl = document.createElement("span");
  labelEl.textContent = label;

  const nameEl = document.createElement("strong");
  nameEl.textContent = item ? getItemName(item) : "Empty";

  slotElement.appendChild(labelEl);
  slotElement.appendChild(nameEl);
}

function renderAmmoSlot(slotElement, label, ammo, stackCount) {
  if (!slotElement) return;

  slotElement.innerHTML = "";

  const labelEl = document.createElement("span");
  labelEl.textContent = label;

  const nameEl = document.createElement("strong");

  if (!ammo) {
    nameEl.textContent = "Empty";
    slotElement.appendChild(labelEl);
    slotElement.appendChild(nameEl);
    return;
  }

  const stackSize = getAmmoStackSize(ammo);
  const totalRounds = stackSize * stackCount;

  nameEl.textContent = `${getItemName(ammo)} x${stackCount}`;

  const metaEl = document.createElement("small");
  metaEl.className = "slotMeta";
  metaEl.textContent = `${totalRounds} rounds total`;

  slotElement.appendChild(labelEl);
  slotElement.appendChild(nameEl);
  slotElement.appendChild(metaEl);
}

function renderCombinedAmmoSlot(slotElement, primaryAmmo, secondaryAmmo) {
  if (!slotElement) return;

  slotElement.innerHTML = "";

  const labelEl = document.createElement("span");
  labelEl.textContent = "Ammo";

  const nameEl = document.createElement("strong");

  const primaryText = primaryAmmo
    ? `${getItemName(primaryAmmo)} x${state.primaryAmmoStackCount}`
    : "Primary: Empty";

  const secondaryText = secondaryAmmo
    ? `${getItemName(secondaryAmmo)} x${state.secondaryAmmoStackCount}`
    : "Secondary: Empty";

  nameEl.textContent = `${primaryText} / ${secondaryText}`;

  const metaEl = document.createElement("small");
  metaEl.className = "slotMeta";
  metaEl.textContent = "Click to change primary ammo. Add primaryAmmoSlot and secondaryAmmoSlot in HTML for separate slots.";

  slotElement.appendChild(labelEl);
  slotElement.appendChild(nameEl);
  slotElement.appendChild(metaEl);
}

function renderQuickSlots() {
  const selectedCount = state.gadgetIds.filter(Boolean).length;
  elements.quickUseCounter.textContent = `${selectedCount}/4`;

  elements.quickSlots.forEach((slot) => {
    const index = Number(slot.dataset.gadgetSlot);
    const item = findById(data.gadgets, state.gadgetIds[index]);

    slot.innerHTML = "";

    const label = document.createElement("span");
    label.className = "quickSlotLabel";
    label.textContent = `Slot ${index + 1}`;

    const name = document.createElement("strong");
    name.className = "quickSlotName";
    name.textContent = item ? getItemName(item) : "Empty";

    slot.appendChild(label);
    slot.appendChild(name);

    slot.classList.toggle("active", state.activeGadgetSlot === index);
  });
}

function renderAmmoStackPreview() {
  if (!elements.ammoRoundPreview) return;

  const primaryAmmo = findById(data.ammunition, state.primaryAmmoId);
  const secondaryAmmo = findById(data.ammunition, state.secondaryAmmoId);

  if (!primaryAmmo && !secondaryAmmo) {
    elements.ammoRoundPreview.textContent = "Select ammo to see round counts.";
    return;
  }

  const lines = [];

  if (primaryAmmo) {
    const stackSize = getAmmoStackSize(primaryAmmo);
    const totalRounds = stackSize * state.primaryAmmoStackCount;

    lines.push(
      `Primary: ${getItemName(primaryAmmo)} stacks to ${stackSize}. ` +
      `${state.primaryAmmoStackCount} stack${state.primaryAmmoStackCount === 1 ? "" : "s"} = ${totalRounds} rounds.`
    );
  }

  if (secondaryAmmo) {
    const stackSize = getAmmoStackSize(secondaryAmmo);
    const totalRounds = stackSize * state.secondaryAmmoStackCount;

    lines.push(
      `Secondary: ${getItemName(secondaryAmmo)} stacks to ${stackSize}. ` +
      `${state.secondaryAmmoStackCount} stack${state.secondaryAmmoStackCount === 1 ? "" : "s"} = ${totalRounds} rounds.`
    );
  }

  elements.ammoRoundPreview.textContent = lines.join(" ");
}

function renderMaterials() {
  const selectedItems = getSelectedItemsWithMultipliers();
  const totals = {};

  selectedItems.forEach(({ item, multiplier }) => {
    const materials = getCraftMaterials(item);

    Object.entries(materials).forEach(([material, count]) => {
      const numericCount = Number(count) || 0;
      totals[material] = (totals[material] || 0) + numericCount * multiplier;
    });
  });

  if (elements.materialsList) {
    elements.materialsList.innerHTML = "";
  }

  const entries = Object.entries(totals).sort(([a], [b]) => {
    return a.localeCompare(b);
  });

  renderCurrentCostSummary(entries);

  if (!elements.materialsList) return;

  if (entries.length === 0) {
    const empty = document.createElement("p");
    empty.className = "emptyText";
    empty.textContent = "Select gear to see material totals.";
    elements.materialsList.appendChild(empty);
    return;
  }

  entries.forEach(([material, count]) => {
    const row = document.createElement("div");
    row.className = "materialRow";

    const name = document.createElement("span");
    name.textContent = material;

    const value = document.createElement("strong");
    value.textContent = count;

    row.appendChild(name);
    row.appendChild(value);

    elements.materialsList.appendChild(row);
  });
}

function renderCurrentCostSummary(entries) {
  if (
    !elements.currentMaterialTypes ||
    !elements.currentMaterialCount ||
    !elements.currentCostList
  ) {
    return;
  }

  const sortedByCount = [...entries].sort(([, a], [, b]) => {
    return Number(b || 0) - Number(a || 0);
  });

  const materialTypes = sortedByCount.length;

  const totalMaterialCount = sortedByCount.reduce((sum, [, count]) => {
    return sum + Number(count || 0);
  }, 0);

  elements.currentMaterialTypes.textContent = `${materialTypes} type${materialTypes === 1 ? "" : "s"}`;
  elements.currentMaterialCount.textContent = `${totalMaterialCount} total`;

  elements.currentCostList.innerHTML = "";

  if (sortedByCount.length === 0) {
    const empty = document.createElement("p");
    empty.className = "emptyText";
    empty.textContent = "Select gear to see material costs.";
    elements.currentCostList.appendChild(empty);
    return;
  }

  sortedByCount.forEach(([material, count]) => {
    const row = document.createElement("div");
    row.className = "currentCostRow";

    const name = document.createElement("span");
    name.className = "currentCostName";
    name.title = material;
    name.textContent = material;

    const value = document.createElement("strong");
    value.className = "currentCostCount";
    value.textContent = count;

    row.appendChild(name);
    row.appendChild(value);

    elements.currentCostList.appendChild(row);
  });
}

function renderGeneratedKits() {
  if (!elements.generatedKitsList) return;

  const filters = getKitFilters();
  const kits = generateKits(filters, 5);

  elements.generatedKitsList.innerHTML = "";

  if (kits.length === 0) {
    const empty = document.createElement("p");
    empty.className = "emptyText";
    empty.textContent = "No kits could be generated with these filters.";
    elements.generatedKitsList.appendChild(empty);
    return;
  }

  kits.forEach((kit, index) => {
    const card = document.createElement("article");
    card.className = "kitCard";

    const materials = summarizeKitMaterials(kit);
    const materialPreview = Object.entries(materials)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 6)
      .map(([name, count]) => `
        <div class="kitMaterialRow">
          <span class="kitMaterialName">${name}</span>
          <strong class="kitMaterialCount">${count}</strong>
        </div>
      `)
      .join("");

    card.innerHTML = `
      <h3>${kit.title || `Generated Kit ${index + 1}`}</h3>
      <dl>
        <div><dt>Primary</dt><dd>${getItemName(kit.primaryWeapon)}</dd></div>
        <div><dt>Secondary</dt><dd>${getItemName(kit.secondaryWeapon)}</dd></div>
        <div><dt>Shield</dt><dd>${getItemName(kit.shield)}</dd></div>
        <div><dt>Augment</dt><dd>${getItemName(kit.augment)}</dd></div>
        <div><dt>Primary Ammo</dt><dd>${getItemName(kit.primaryAmmo)} x${kit.primaryAmmoStackCount}</dd></div>
        <div><dt>Secondary Ammo</dt><dd>${getItemName(kit.secondaryAmmo)} x${kit.secondaryAmmoStackCount}</dd></div>
      </dl>

      <div class="kitCostPreview">
        <div class="kitMaterialRows">
          ${materialPreview || `<p class="kitNoMaterials">No craft materials found.</p>`}
        </div>
      </div>

      <button class="useKitButton" type="button">Use This Kit</button>
    `;

    card.querySelector(".useKitButton").addEventListener("click", () => {
      applyGeneratedKit(kit);
    });

    elements.generatedKitsList.appendChild(card);
  });
}

function getKitFilters() {
  return {
    playstyle: elements.playstyleFilter?.value || "balanced",
    budget: elements.budgetFilter?.value || "standard",
    range: elements.rangeFilter?.value || "any",
    survivability: elements.survivabilityFilter?.value || "balanced",
    blueprint: elements.blueprintFilter?.value || "any",
  };
}

function generateKits(filters, count) {
  const weapons = filterBlueprintItems(data.guns, filters.blueprint);
  const shields = filterBlueprintItems(data.shields, filters.blueprint);
  const augments = filterBlueprintItems(data.augments, filters.blueprint);

  if (!weapons.length || !shields.length || !augments.length) {
    return [];
  }

  const sortedPrimaryWeapons = sortByScore(weapons, (item) => scoreWeapon(item, filters, true));
  const sortedSecondaryWeapons = sortByScore(weapons, (item) => scoreWeapon(item, filters, false));
  const sortedShields = sortByScore(shields, (item) => scoreShield(item, filters));
  const sortedAugments = sortByScore(augments, (item) => scoreAugment(item, filters));
  const sortedGadgets = sortByScore(data.gadgets, (item) => scoreGadget(item, filters));

  const kits = [];

  for (let i = 0; i < count; i += 1) {
    const primaryWeapon = sortedPrimaryWeapons[i % sortedPrimaryWeapons.length];
    const secondaryWeapon = pickDifferent(sortedSecondaryWeapons, primaryWeapon) || primaryWeapon;
    const shield = sortedShields[i % sortedShields.length];
    const augment = sortedAugments[i % sortedAugments.length];

    const primaryAmmo = findAmmoForWeapon(primaryWeapon) || data.ammunition[0] || null;
    const secondaryAmmo = findAmmoForWeapon(secondaryWeapon) || data.ammunition[0] || null;

    const gadgets = pickGadgets(sortedGadgets, filters, 4);

    if (
      !primaryWeapon ||
      !secondaryWeapon ||
      !shield ||
      !augment ||
      !primaryAmmo ||
      !secondaryAmmo
    ) {
      continue;
    }

    const kit = {
      title: getKitTitle(filters, i),
      primaryWeapon,
      secondaryWeapon,
      shield,
      augment,
      primaryAmmo,
      secondaryAmmo,
      primaryAmmoStackCount: getRecommendedAmmoStacks(primaryWeapon, filters),
      secondaryAmmoStackCount: getRecommendedAmmoStacks(secondaryWeapon, filters),
      gadgets,
    };

    if (budgetRejectsKit(kit, filters.budget)) {
      continue;
    }

    kits.push(kit);
  }

  return kits;
}

function sortByScore(items, scoreFn) {
  return [...items]
    .map((item) => ({ item, score: scoreFn(item) }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}

function scoreWeapon(weapon, filters, isPrimary) {
  const text = cleanText(`${weapon.id} ${weapon.name} ${weapon.type} ${weapon.rarity} ${weapon.ammo_type} ${weapon.arc_armor_penetration}`);
  let score = 0;

  score += rarityScore(weapon.rarity);

  if (filters.playstyle === "aggressive") {
    score += includesAny(text, ["smg", "assault", "lmg", "shotgun", "full"]) ? 8 : 0;
  }

  if (filters.playstyle === "stealth") {
    score += includesAny(text, ["silencer", "hairpin", "pistol"]) ? 10 : 0;
    score += includesAny(text, ["shotgun", "launcher", "lmg"]) ? -4 : 0;
  }

  if (filters.playstyle === "looting" || filters.playstyle === "budget_rat") {
    score += rarityScore(weapon.rarity) <= 2 ? 8 : -4;
  }

  if (filters.playstyle === "arc_hunting") {
    score += includesAny(text, ["strong", "very strong", "launcher", "heavy ammo", "energy"]) ? 10 : 0;
  }

  if (filters.playstyle === "support") {
    score += includesAny(text, ["mid", "assault", "medium ammo", "rifle"]) ? 5 : 0;
  }

  if (filters.range === "close") {
    score += includesAny(text, ["smg", "shotgun", "pistol"]) ? 9 : -2;
  }

  if (filters.range === "mid") {
    score += includesAny(text, ["assault", "rifle", "lmg", "medium ammo"]) ? 8 : 0;
  }

  if (filters.range === "long") {
    score += includesAny(text, ["sniper", "bolt", "battle rifle", "renegade", "ferro"]) ? 10 : -2;
  }

  if (filters.budget === "cheap") {
    score -= rarityScore(weapon.rarity) * 2;
    score -= materialCostScore(weapon) * 0.25;
  }

  if (filters.budget === "expensive") {
    score += rarityScore(weapon.rarity) * 2;
  }

  if (filters.budget === "no_rare_materials" && usesRareMaterials(weapon)) {
    score -= 100;
  }

  if (!isPrimary) {
    score += includesAny(text, ["pistol", "shotgun", "smg", "hairpin"]) ? 4 : 0;
  }

  return score;
}

function scoreShield(shield, filters) {
  const text = cleanText(`${shield.id} ${shield.name} ${shield.description}`);
  let score = 0;

  if (filters.survivability === "mobile") {
    score += text.includes("light") ? 10 : 0;
    score += text.includes("heavy") ? -8 : 0;
  }

  if (filters.survivability === "tank") {
    score += text.includes("heavy") ? 10 : 0;
    score += text.includes("medium") ? 4 : 0;
  }

  if (filters.survivability === "balanced") {
    score += text.includes("medium") ? 10 : 0;
    score += text.includes("light") ? 5 : 0;
  }

  if (filters.playstyle === "budget_rat" || filters.budget === "cheap") {
    score += text.includes("light") ? 8 : 0;
    score -= materialCostScore(shield) * 0.2;
  }

  if (filters.playstyle === "aggressive" || filters.playstyle === "arc_hunting") {
    score += text.includes("heavy") ? 6 : 0;
  }

  return score;
}

function scoreAugment(augment, filters) {
  const text = cleanText(`${augment.id} ${augment.name} ${augment.description} ${augment.additional_slots}`);
  let score = 0;

  if (filters.playstyle === "looting") {
    score += text.includes("looting") ? 12 : 0;
    score += includesAny(text, ["backpack", "safe pocket", "trinket"]) ? 4 : 0;
  }

  if (filters.playstyle === "aggressive" || filters.playstyle === "arc_hunting") {
    score += text.includes("combat") ? 12 : 0;
    score += text.includes("grenade") ? 4 : 0;
  }

  if (filters.playstyle === "support") {
    score += text.includes("tactical") ? 8 : 0;
    score += includesAny(text, ["healing", "revival", "defib"]) ? 8 : 0;
  }

  if (filters.playstyle === "stealth" || filters.playstyle === "budget_rat") {
    score += text.includes("looting") ? 6 : 0;
    score += text.includes("light") ? 2 : 0;
  }

  if (filters.survivability === "tank") {
    score += text.includes("heavy") ? 5 : 0;
  }

  if (filters.budget === "cheap") {
    score -= rarityFromNameScore(augment.name);
    score -= materialCostScore(augment) * 0.2;
  }

  if (filters.budget === "no_rare_materials" && usesRareMaterials(augment)) {
    score -= 100;
  }

  return score;
}

function scoreGadget(gadget, filters) {
  const text = cleanText(`${gadget.id} ${gadget.name} ${gadget.type} ${gadget.description}`);
  let score = 0;

  if (filters.playstyle === "aggressive") {
    score += includesAny(text, ["grenade", "explosive", "damage", "mine"]) ? 10 : 0;
  }

  if (filters.playstyle === "support") {
    score += includesAny(text, ["heal", "medical", "revive", "smoke"]) ? 10 : 0;
  }

  if (filters.playstyle === "looting" || filters.playstyle === "stealth" || filters.playstyle === "budget_rat") {
    score += includesAny(text, ["smoke", "utility", "heal", "zip", "escape"]) ? 8 : 0;
  }

  if (filters.playstyle === "arc_hunting") {
    score += includesAny(text, ["arc", "explosive", "launcher", "grenade"]) ? 10 : 0;
  }

  if (filters.budget === "cheap") {
    score -= materialCostScore(gadget) * 0.25;
  }

  if (filters.budget === "no_rare_materials" && usesRareMaterials(gadget)) {
    score -= 100;
  }

  return score;
}

function filterBlueprintItems(items, blueprintFilter) {
  if (blueprintFilter !== "no_blueprint") {
    return items;
  }

  return items.filter((item) => {
    const blueprint = item.blueprint_required ?? item.blueprintRequired ?? item.crafting?.blueprintRequired;
    const text = cleanText(`${blueprint} ${item.note || ""}`);

    return blueprint === false || blueprint === null || text === "" || text === "no";
  });
}

function pickDifferent(items, avoidItem) {
  return items.find((item) => item.id !== avoidItem?.id) || null;
}

function pickGadgets(gadgets, filters, maxCount) {
  if (!gadgets.length) return [];

  const picked = [];
  const used = new Set();

  for (const gadget of gadgets) {
    if (picked.length >= maxCount) break;
    if (used.has(gadget.id)) continue;

    picked.push(gadget);
    used.add(gadget.id);
  }

  return picked;
}

function findAmmoForWeapon(weapon) {
  if (!weapon) return null;

  const ammoName = cleanText(weapon.ammo_type);

  return data.ammunition.find((ammo) => {
    return cleanText(`${ammo.id} ${ammo.name}`).includes(ammoName);
  }) || null;
}

function autoSelectAmmoFromWeapon(weapon, ammoStateKey) {
  const ammo = findAmmoForWeapon(weapon);

  if (ammo && ammoStateKey) {
    state[ammoStateKey] = ammo.id;
  }
}

function getRecommendedAmmoStacks(weapon, filters) {
  const ammoText = cleanText(weapon?.ammo_type || "");

  if (filters.playstyle === "budget_rat") return 1;
  if (filters.playstyle === "arc_hunting") return ammoText.includes("launcher") ? 2 : 3;
  if (ammoText.includes("shotgun")) return 3;
  if (ammoText.includes("light")) return 3;
  if (ammoText.includes("medium")) return 2;
  if (ammoText.includes("heavy")) return 2;
  if (ammoText.includes("launcher")) return 1;

  return 1;
}

function getKitTitle(filters, index) {
  const playstyleNames = {
    balanced: "Balanced",
    aggressive: "Aggressive",
    stealth: "Stealth",
    looting: "Loot",
    arc_hunting: "ARC Hunter",
    budget_rat: "Budget Rat",
    support: "Support",
  };

  return `${playstyleNames[filters.playstyle] || "Generated"} Kit ${index + 1}`;
}

function summarizeKitMaterials(kit) {
  const totals = {};
  const entries = [
    { item: kit.primaryWeapon, multiplier: 1 },
    { item: kit.secondaryWeapon, multiplier: 1 },
    { item: kit.shield, multiplier: 1 },
    { item: kit.augment, multiplier: 1 },
    { item: kit.primaryAmmo, multiplier: kit.primaryAmmoStackCount },
    { item: kit.secondaryAmmo, multiplier: kit.secondaryAmmoStackCount },
    ...kit.gadgets.map((item) => ({ item, multiplier: 1 })),
  ];

  entries.forEach(({ item, multiplier }) => {
    Object.entries(getCraftMaterials(item)).forEach(([material, count]) => {
      totals[material] = (totals[material] || 0) + (Number(count) || 0) * multiplier;
    });
  });

  return totals;
}

function applyGeneratedKit(kit) {
  state.primaryWeaponId = kit.primaryWeapon.id;
  state.secondaryWeaponId = kit.secondaryWeapon.id;
  state.shieldId = kit.shield.id;
  state.augmentId = kit.augment.id;

  state.primaryAmmoId = kit.primaryAmmo.id;
  state.secondaryAmmoId = kit.secondaryAmmo.id;
  state.primaryAmmoStackCount = kit.primaryAmmoStackCount;
  state.secondaryAmmoStackCount = kit.secondaryAmmoStackCount;

  state.gadgetIds = [null, null, null, null];

  kit.gadgets.slice(0, 4).forEach((gadget, index) => {
    state.gadgetIds[index] = gadget.id;
  });

  syncAmmoStackInputs();
  render();
}

function budgetRejectsKit(kit, budget) {
  if (budget === "no_rare_materials") {
    return [
      kit.primaryWeapon,
      kit.secondaryWeapon,
      kit.shield,
      kit.augment,
      kit.primaryAmmo,
      kit.secondaryAmmo,
      ...kit.gadgets,
    ].some(usesRareMaterials);
  }

  return false;
}

function materialCostScore(item) {
  return Object.values(getCraftMaterials(item)).reduce((sum, count) => sum + (Number(count) || 0), 0);
}

function usesRareMaterials(item) {
  const materials = Object.keys(getCraftMaterials(item)).join(" ");
  const text = cleanText(materials);
  return RARE_MATERIAL_HINTS.some((hint) => text.includes(hint));
}

function rarityScore(rarity) {
  const text = cleanText(rarity);

  if (text.includes("legendary")) return 5;
  if (text.includes("epic")) return 4;
  if (text.includes("rare")) return 3;
  if (text.includes("uncommon")) return 2;
  if (text.includes("common")) return 1;

  return 1;
}

function rarityFromNameScore(name) {
  const text = cleanText(name);

  if (text.includes("mk.3") || text.includes("mk3")) return 3;
  if (text.includes("mk.2") || text.includes("mk2")) return 2;
  if (text.includes("mk.1") || text.includes("mk1")) return 1;

  return 1;
}

function includesAny(text, needles) {
  return needles.some((needle) => text.includes(needle));
}

function getSelectedItemsWithMultipliers() {
  const selected = [];

  const primaryWeapon = findById(data.guns, state.primaryWeaponId);
  const secondaryWeapon = findById(data.guns, state.secondaryWeaponId);
  const shield = findById(data.shields, state.shieldId);
  const augment = findById(data.augments, state.augmentId);

  const primaryAmmo = findById(data.ammunition, state.primaryAmmoId);
  const secondaryAmmo = findById(data.ammunition, state.secondaryAmmoId);

  if (primaryWeapon) selected.push({ item: primaryWeapon, multiplier: 1 });
  if (secondaryWeapon) selected.push({ item: secondaryWeapon, multiplier: 1 });
  if (shield) selected.push({ item: shield, multiplier: 1 });
  if (augment) selected.push({ item: augment, multiplier: 1 });

  if (primaryAmmo) {
    selected.push({ item: primaryAmmo, multiplier: state.primaryAmmoStackCount });
  }

  if (secondaryAmmo) {
    selected.push({ item: secondaryAmmo, multiplier: state.secondaryAmmoStackCount });
  }

  state.gadgetIds.forEach((id) => {
    const gadget = findById(data.gadgets, id);

    if (gadget) {
      selected.push({ item: gadget, multiplier: 1 });
    }
  });

  return selected;
}

function getCraftMaterials(item) {
  if (!item) return {};

  if (
    item.craft_materials &&
    typeof item.craft_materials === "object" &&
    !Array.isArray(item.craft_materials)
  ) {
    return item.craft_materials;
  }

  if (
    item.crafting &&
    item.crafting.materials &&
    typeof item.crafting.materials === "object" &&
    !Array.isArray(item.crafting.materials)
  ) {
    return item.crafting.materials;
  }

  return {};
}

function filterItems(items, query) {
  const cleanedQuery = cleanText(query);

  if (!cleanedQuery) {
    return items;
  }

  return items.filter((item) => {
    const searchableText = cleanText([
      item.id,
      item.name,
      item.title,
      item.rarity,
      item.type,
      item.ammo_type,
      item.trader,
      item.description,
      item.healing,
      item.damage,
    ].join(" "));

    return searchableText.includes(cleanedQuery);
  });
}

function findById(items, id) {
  if (!id) return null;
  return items.find((item) => item.id === id) || null;
}

function getItemName(item) {
  if (!item) return "None";
  return item.name || item.title || titleizeId(item.id);
}

function getItemMeta(item) {
  const parts = [];

  if (item.rarity) parts.push(item.rarity);
  if (item.type) parts.push(item.type);
  if (item.ammo_type) parts.push(item.ammo_type);
  if (item.trader) parts.push(`Trader: ${item.trader}`);

  if (isAmmoItem(item)) {
    parts.push(`Stack: ${getAmmoStackSize(item)} rounds`);
  }

  const materials = getCraftMaterials(item);
  const materialCount = Object.keys(materials).length;

  if (materialCount > 0) {
    parts.push(`${materialCount} material${materialCount === 1 ? "" : "s"}`);
  }

  return parts.length > 0 ? parts.join(" • ") : item.id;
}

function isAmmoItem(item) {
  if (!item) return false;

  const id = cleanText(item.id);
  const name = cleanText(getItemName(item));

  return (
    id.includes("ammo") ||
    id.includes("clip") ||
    name.includes("ammo") ||
    name.includes("clip")
  );
}

function getAmmoStackSize(ammo) {
  if (!ammo) return 1;

  if (AMMO_STACK_SIZES[ammo.id]) {
    return AMMO_STACK_SIZES[ammo.id];
  }

  const text = cleanText(`${ammo.id} ${getItemName(ammo)}`);

  if (text.includes("light")) return 100;
  if (text.includes("medium")) return 80;
  if (text.includes("heavy")) return 60;
  if (text.includes("shotgun")) return 20;
  if (text.includes("launcher")) return 24;

  return 1;
}

function syncAmmoStackInputs() {
  if (elements.primaryAmmoStackInput) {
    elements.primaryAmmoStackInput.value = state.primaryAmmoStackCount;
  }

  if (elements.secondaryAmmoStackInput) {
    elements.secondaryAmmoStackInput.value = state.secondaryAmmoStackCount;
  }
}

// Backward-compatible alias in case older code still calls this.
function syncAmmoStackInput() {
  syncAmmoStackInputs();
}

function cleanText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[_-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function titleizeId(id) {
  return String(id || "")
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

loadData().catch((error) => {
  document.body.innerHTML = `
    <main class="app">
      <section class="panel">
        <h1>Failed to load app</h1>
        <p>${error.message}</p>
        <p>Make sure <code>${DATA_FILE}</code> is in the same folder as index.html.</p>
      </section>
    </main>
  `;
});