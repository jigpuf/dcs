import {
  ANALOG_CONFIG_CHOICES,
  ANALOG_CONFIGS,
  ANALOG_TYPES,
  CHANNEL_TYPES,
  DEFAULT_ANALOG_CONFIG,
  DEFAULT_MODULES,
  MODULE_ASSIGNMENT_RULE,
  MODULE_CHOICES,
  POWER_LENGTH_RULE,
  TC_TYPES,
  VALVE_SET_SIZE,
  WIRE_MODULES,
  moduleCapacity,
  tcPairWires,
} from "../../data/wireCatalog";

export {
  ANALOG_CONFIG_CHOICES,
  ANALOG_CONFIGS,
  ANALOG_TYPES,
  CHANNEL_TYPES,
  DEFAULT_ANALOG_CONFIG,
  DEFAULT_MODULES,
  MODULE_ASSIGNMENT_RULE,
  MODULE_CHOICES,
  POWER_LENGTH_RULE,
  TC_TYPES,
  VALVE_SET_SIZE,
  WIRE_MODULES,
  moduleCapacity,
};

export function analogConfig(configId) {
  return ANALOG_CONFIGS[configId];
}

function emptyAnalogBank(typeId) {
  return {
    configId: DEFAULT_ANALOG_CONFIG[typeId],
    count: "",
    lengthGroups: defaultLengthGroups(""),
  };
}

export function parseNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return NaN;
  }
  return Number(value);
}

export function isBlank(value) {
  return value === "" || value === null || value === undefined;
}

export function channelCountOrZero(value) {
  if (isBlank(value)) {
    return 0;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : NaN;
}

export function usedChannelTypes(counts) {
  return CHANNEL_TYPES.filter((type) => {
    if (ANALOG_TYPES.indexOf(type.id) !== -1) {
      return false;
    }
    return channelCountOrZero(counts[type.id]) > 0;
  });
}

export function usedAnalogBanks(form, typeId) {
  const banks = (form.analogBanks && form.analogBanks[typeId]) || [];
  return banks.filter((bank) => channelCountOrZero(bank.count) > 0);
}

export function usedVoltageBanks(form) {
  return usedAnalogBanks(form, "voltage");
}

export function formHasChannels(form) {
  if (usedChannelTypes(form.counts).length > 0) {
    return true;
  }
  return ANALOG_TYPES.some((typeId) => usedAnalogBanks(form, typeId).length > 0);
}

export function countStepForType(form, typeId) {
  if (typeId === "valve") {
    return VALVE_SET_SIZE;
  }
  return moduleCapacity(form.modules[typeId] || DEFAULT_MODULES[typeId]);
}

export function defaultLengthGroups(count) {
  const channelCount = channelCountOrZero(count);
  return [
    {
      count: channelCount > 0 ? String(channelCount) : "",
      lengthIn: "",
    },
  ];
}

export function createInitialForm() {
  const counts = {};
  const modules = {};
  const lengthGroups = {};
  CHANNEL_TYPES.forEach((type) => {
    if (ANALOG_TYPES.indexOf(type.id) !== -1) {
      return;
    }
    counts[type.id] = "";
    modules[type.id] = DEFAULT_MODULES[type.id];
    lengthGroups[type.id] = defaultLengthGroups("");
  });
  return {
    counts,
    modules,
    analogBanks: {
      voltage: [emptyAnalogBank("voltage")],
      aoi: [emptyAnalogBank("aoi")],
      aov: [emptyAnalogBank("aov")],
    },
    tcSplit: { K: "", E: "" },
    lengthGroups,
    tcLengthGroups: {
      K: defaultLengthGroups(""),
      E: defaultLengthGroups(""),
    },
    limitLengthGroups: defaultLengthGroups(""),
    valveOptions: {
      commandLengthIn: "",
      feedbackLengthIn: "",
      limitHarnessLengthIn: "",
    },
    boxes: "1",
    jobName: "",
    notes: "",
  };
}

function integerError(value, label, { min = 0, allowBlank = false } = {}) {
  if (isBlank(value)) {
    return allowBlank ? null : `${label} is required.`;
  }
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return `${label} must be a number.`;
  }
  if (number < 0) {
    return `${label} cannot be negative.`;
  }
  if (!Number.isInteger(number)) {
    return `${label} must be a whole number.`;
  }
  if (number < min) {
    return `${label} must be at least ${min}.`;
  }
  return null;
}

function lengthError(value, label) {
  if (isBlank(value)) {
    return `${label} is required.`;
  }
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return `${label} must be a number.`;
  }
  if (number < 0) {
    return `${label} cannot be negative.`;
  }
  if (number === 0) {
    return `${label} must be greater than 0.`;
  }
  return null;
}

function validateGroups(groups, expectedCount, label) {
  const errors = [];
  if (!groups || groups.length === 0) {
    errors.push(`${label} needs at least one length group.`);
    return errors;
  }
  let sum = 0;
  groups.forEach((group, index) => {
    const groupLabel = `${label} group ${index + 1}`;
    const countErr = integerError(group.count, `${groupLabel} channel count`, {
      min: 1,
    });
    if (countErr) {
      errors.push(countErr);
    } else {
      sum += Number(group.count);
    }
    const lenErr = lengthError(group.lengthIn, `${groupLabel} length`);
    if (lenErr) {
      errors.push(lenErr);
    }
  });
  if (errors.length === 0 && sum !== expectedCount) {
    errors.push(
      `${label} length-group counts add up to ${sum}, but ${expectedCount} channels were entered.`
    );
  }
  return errors;
}

function wholeModuleError(value, step, label) {
  const err = integerError(value, `${label} channels`, {
    min: 0,
    allowBlank: true,
  });
  if (err) {
    return err;
  }
  const count = channelCountOrZero(value);
  if (count > 0 && step > 0 && count % step !== 0) {
    return `${label} channels must be 0 or a multiple of ${step}.`;
  }
  return null;
}

export function validateCounts(form) {
  const errors = [];
  CHANNEL_TYPES.forEach((type) => {
    if (ANALOG_TYPES.indexOf(type.id) !== -1) {
      return;
    }
    const err = wholeModuleError(
      form.counts[type.id],
      countStepForType(form, type.id),
      type.label
    );
    if (err) {
      errors.push(err);
    }
  });
  ANALOG_TYPES.forEach((typeId) => {
    const banks = (form.analogBanks && form.analogBanks[typeId]) || [];
    banks.forEach((bank, index) => {
      const config = analogConfig(bank.configId);
      if (!config) {
        errors.push(`Choose a module and configuration for ${typeId} bank ${index + 1}.`);
        return;
      }
      const err = wholeModuleError(
        bank.count,
        config.channelCapacity,
        `${config.label}`
      );
      if (err) {
        errors.push(err);
      }
    });
  });
  if (errors.length === 0 && !formHasChannels(form)) {
    errors.push("Enter at least one channel. Zero or blank skips that type.");
  }
  return errors;
}

export function validateModules(form) {
  const errors = [];
  const used = usedChannelTypes(normalizedCounts(form.counts));
  used.forEach((type) => {
    const choices = MODULE_CHOICES[type.id] || [];
    if (!choices.includes(form.modules[type.id])) {
      errors.push(`Choose a module for ${type.label}.`);
    }
  });
  ANALOG_TYPES.forEach((typeId) => {
    usedAnalogBanks(form, typeId).forEach((bank) => {
      if (!(ANALOG_CONFIG_CHOICES[typeId] || []).includes(bank.configId)) {
        errors.push(`Choose a module and configuration for ${typeId}.`);
      }
    });
  });
  if (channelCountOrZero(form.counts.tc) > 0) {
    const kErr = integerError(form.tcSplit.K, "Type K TC channels", {
      min: 0,
      allowBlank: true,
    });
    const eErr = integerError(form.tcSplit.E, "Type E TC channels", {
      min: 0,
      allowBlank: true,
    });
    if (kErr) errors.push(kErr);
    if (eErr) errors.push(eErr);
    const k = channelCountOrZero(form.tcSplit.K) || 0;
    const e = channelCountOrZero(form.tcSplit.E) || 0;
    const total = channelCountOrZero(form.counts.tc);
    if (!kErr && !eErr && k + e !== total) {
      errors.push(
        `Type K and Type E counts add up to ${k + e}, but ${total} TC channels were entered.`
      );
    }
    if (!kErr && !eErr && k + e === 0) {
      errors.push("Split the TC channels between Type K and Type E.");
    }
  }
  return errors;
}

export function validateLengths(form) {
  const errors = [];
  const counts = normalizedCounts(form.counts);
  usedChannelTypes(counts).forEach((type) => {
    if (type.id === "tc") {
      const k = channelCountOrZero(form.tcSplit.K) || 0;
      const e = channelCountOrZero(form.tcSplit.E) || 0;
      if (k > 0) {
        errors.push(...validateGroups(form.tcLengthGroups.K, k, "Type K TC"));
      }
      if (e > 0) {
        errors.push(...validateGroups(form.tcLengthGroups.E, e, "Type E TC"));
      }
      return;
    }
    errors.push(
      ...validateGroups(form.lengthGroups[type.id], counts[type.id], type.label)
    );
  });
  ANALOG_TYPES.forEach((typeId) => {
    usedAnalogBanks(form, typeId).forEach((bank, index) => {
      const config = analogConfig(bank.configId);
      errors.push(
        ...validateGroups(
          bank.lengthGroups,
          channelCountOrZero(bank.count),
          `${config ? config.label : typeId} bank ${index + 1}`
        )
      );
    });
  });
  if (counts.valve > 0) {
    errors.push(
      ...validateGroups(
        form.limitLengthGroups,
        counts.valve,
        "Limit field"
      )
    );
    [
      ["commandLengthIn", "Valve command harness length"],
      ["feedbackLengthIn", "Valve command feedback harness length"],
      ["limitHarnessLengthIn", "Limit board output harness length"],
    ].forEach(([key, label]) => {
      const err = lengthError(form.valveOptions[key], label);
      if (err) errors.push(err);
    });
  }
  return errors;
}

export function validateBoxes(form) {
  const err = integerError(form.boxes, "Identical boxes", { min: 1 });
  return err ? [err] : [];
}

export function validateForm(form) {
  return [
    ...validateCounts(form),
    ...validateModules(form),
    ...validateLengths(form),
    ...validateBoxes(form),
  ];
}

function normalizedCounts(counts) {
  const next = {};
  CHANNEL_TYPES.forEach((type) => {
    if (ANALOG_TYPES.indexOf(type.id) !== -1) {
      next[type.id] = 0;
      return;
    }
    const value = channelCountOrZero(counts[type.id]);
    next[type.id] = !value || Number.isNaN(value) ? 0 : value;
  });
  return next;
}

function expandChannels(groups) {
  const channels = [];
  groups.forEach((group) => {
    const count = Number(group.count);
    const lengthIn = Number(group.lengthIn);
    for (let i = 0; i < count; i += 1) {
      channels.push({ lengthIn });
    }
  });
  return channels;
}

export function assignChannelsToModules(groups, capacity) {
  const channels = expandChannels(groups);
  const modules = [];
  for (let i = 0; i < channels.length; i += capacity) {
    const slice = channels.slice(i, i + capacity);
    const lengths = slice.map((channel) => channel.lengthIn);
    modules.push({
      index: modules.length + 1,
      channelCount: slice.length,
      longestIn: Math.max.apply(null, lengths),
      lengths,
    });
  }
  return modules;
}

function addWire(list, spec, count, channelLengthIn, meta) {
  if (!count) {
    return;
  }
  const cutLengthIn = channelLengthIn * (spec.lengthFactor || 1);
  list.push({
    color: spec.color,
    colorKey: spec.colorKey,
    colorLabel: spec.colorLabel,
    family: spec.family,
    role: spec.role,
    count,
    channelLengthIn,
    cutLengthIn,
    lengthFactor: spec.lengthFactor || 1,
    assumedColor: Boolean(spec.assumedColor),
    ends: spec.ends,
    shared: Boolean(meta.shared),
    channelType: meta.channelType,
    channelTypeLabel: meta.channelTypeLabel,
    moduleId: meta.moduleId,
    moduleLabel: meta.moduleLabel,
    configuration: meta.configuration || "",
    tcType: meta.tcType || null,
  });
}

function addGroupedChannelWires(list, groups, wires, meta) {
  groups.forEach((group) => {
    const count = Number(group.count);
    const lengthIn = Number(group.lengthIn);
    wires.forEach((spec) => {
      addWire(list, spec, count, lengthIn, { ...meta, shared: false });
    });
  });
}

function addSharedWires(list, moduleSlots, shared, meta) {
  moduleSlots.forEach((slot) => {
    shared.forEach((spec) => {
      addWire(list, spec, spec.count, slot.longestIn, { ...meta, shared: true });
    });
  });
}

function typeLabel(id) {
  const found = CHANNEL_TYPES.find((type) => type.id === id);
  return found ? found.label : id;
}

function processStandardType(wires, form, typeId) {
  const counts = normalizedCounts(form.counts);
  const channelCount = counts[typeId];
  if (!channelCount) {
    return null;
  }
  const moduleId = form.modules[typeId];
  const moduleDef = WIRE_MODULES[moduleId];
  const groups = form.lengthGroups[typeId];
  const slots = assignChannelsToModules(groups, moduleDef.channelCapacity);
  const meta = {
    channelType: typeId,
    channelTypeLabel: typeLabel(typeId),
    moduleId,
    moduleLabel: moduleDef.label,
    configuration: moduleDef.purpose || "",
  };
  addGroupedChannelWires(wires, groups, moduleDef.perChannel, meta);
  addSharedWires(wires, slots, moduleDef.shared, meta);
  return {
    channelType: typeId,
    channelTypeLabel: typeLabel(typeId),
    moduleId,
    moduleLabel: moduleDef.label,
    configuration: moduleDef.purpose || "",
    channelCount,
    modulesNeeded: slots.length,
    moduleSlots: slots,
    groups: groups.map((group) => ({
      count: Number(group.count),
      lengthIn: Number(group.lengthIn),
    })),
  };
}

function processAnalogBanks(wires, form, typeId) {
  return usedAnalogBanks(form, typeId).map((bank, index) => {
    const config = analogConfig(bank.configId);
    const channelCount = channelCountOrZero(bank.count);
    const slots = assignChannelsToModules(
      bank.lengthGroups,
      config.channelCapacity
    );
    const meta = {
      channelType: typeId,
      channelTypeLabel: typeLabel(typeId),
      moduleId: config.moduleId,
      moduleLabel: config.moduleLabel,
      configuration: config.configuration,
    };
    addGroupedChannelWires(wires, bank.lengthGroups, config.perChannel, meta);
    addSharedWires(wires, slots, config.shared, meta);
    return {
      channelType: typeId,
      channelTypeLabel: typeLabel(typeId),
      moduleId: config.moduleId,
      moduleLabel: config.moduleLabel,
      configuration: config.configuration,
      configId: config.id,
      channelCount,
      modulesNeeded: slots.length,
      moduleSlots: slots,
      bankIndex: index + 1,
      groups: bank.lengthGroups.map((group) => ({
        count: Number(group.count),
        lengthIn: Number(group.lengthIn),
      })),
    };
  });
}

function processTc(wires, form) {
  const channelCount = normalizedCounts(form.counts).tc;
  if (!channelCount) {
    return null;
  }
  const moduleId = form.modules.tc;
  const moduleDef = WIRE_MODULES[moduleId];
  const k = channelCountOrZero(form.tcSplit.K) || 0;
  const e = channelCountOrZero(form.tcSplit.E) || 0;
  const combinedGroups = [];
  if (k > 0) {
    form.tcLengthGroups.K.forEach((group) => combinedGroups.push(group));
  }
  if (e > 0) {
    form.tcLengthGroups.E.forEach((group) => combinedGroups.push(group));
  }
  const slots = assignChannelsToModules(combinedGroups, moduleDef.channelCapacity);
  const breakdown = {
    channelType: "tc",
    channelTypeLabel: "TC",
    moduleId,
    moduleLabel: moduleDef.label,
    channelCount,
    modulesNeeded: slots.length,
    moduleSlots: slots,
    tcSplit: { K: k, E: e },
    groups: [],
  };
  [
    { id: "K", count: k },
    { id: "E", count: e },
  ].forEach((part) => {
    if (!part.count) {
      return;
    }
    const groups = form.tcLengthGroups[part.id];
    const meta = {
      channelType: "tc",
      channelTypeLabel: "TC",
      moduleId,
      moduleLabel: moduleDef.label,
      configuration: "Thermocouple",
      tcType: part.id,
    };
    addGroupedChannelWires(wires, groups, tcPairWires(part.id), meta);
    groups.forEach((group) => {
      breakdown.groups.push({
        tcType: part.id,
        count: Number(group.count),
        lengthIn: Number(group.lengthIn),
      });
    });
  });
  return breakdown;
}

function addFullHarness(wires, setCount, lengthIn, moduleDef, meta) {
  for (let i = 0; i < setCount; i += 1) {
    moduleDef.shared.forEach((spec) => {
      addWire(wires, spec, spec.count, lengthIn, { ...meta, shared: true });
    });
  }
}

function processValve(wires, form) {
  const channelCount = normalizedCounts(form.counts).valve;
  if (!channelCount) {
    return null;
  }
  const field = processStandardType(wires, form, "valve");
  const setCount = Math.ceil(channelCount / 32);
  const limitModule = WIRE_MODULES.limitBoard;
  const limitSlots = assignChannelsToModules(
    form.limitLengthGroups,
    limitModule.channelCapacity
  );
  const limitMeta = {
    channelType: "valve",
    channelTypeLabel: "Valve",
    moduleId: "limitBoard",
    moduleLabel: limitModule.label,
  };
  addGroupedChannelWires(
    wires,
    form.limitLengthGroups,
    limitModule.perChannel,
    limitMeta
  );

  const commandLength = Number(form.valveOptions.commandLengthIn);
  const feedbackLength = Number(form.valveOptions.feedbackLengthIn);
  const limitHarnessLength = Number(form.valveOptions.limitHarnessLengthIn);

  addFullHarness(wires, setCount, commandLength, WIRE_MODULES["9476"], {
    channelType: "valve",
    channelTypeLabel: "Valve",
    moduleId: "9476",
    moduleLabel: WIRE_MODULES["9476"].label,
  });
  addFullHarness(wires, setCount, feedbackLength, WIRE_MODULES.valveFeedback, {
    channelType: "valve",
    channelTypeLabel: "Valve",
    moduleId: "valveFeedback",
    moduleLabel: WIRE_MODULES.valveFeedback.label,
  });
  addFullHarness(wires, setCount, limitHarnessLength, WIRE_MODULES.valveLimits, {
    channelType: "valve",
    channelTypeLabel: "Valve",
    moduleId: "valveLimits",
    moduleLabel: WIRE_MODULES.valveLimits.label,
  });

  return {
    ...field,
    extras: [
      {
        name: "Command harness (NI 9476 to Valve Driver), 37 wires per set",
        modulesNeeded: setCount,
        lengthIn: commandLength,
      },
      {
        name: "Command feedback harness (Valve Driver to NI 9205), 37 wires per set",
        modulesNeeded: setCount,
        lengthIn: feedbackLength,
      },
      {
        name: "Limit harness (Limit Board to NI 9205), 37 wires per set",
        modulesNeeded: setCount,
        lengthIn: limitHarnessLength,
      },
      {
        name: "Limit field D-subs (Open, Close, Return), all 32 of each per set",
        modulesNeeded: setCount,
        lengthIn: null,
      },
    ],
    limitGroups: form.limitLengthGroups.map((group) => ({
      count: Number(group.count),
      lengthIn: Number(group.lengthIn),
    })),
    valveSets: setCount,
  };
}

function moduleRow(moduleDef, quantity, boxes, purpose) {
  const capacity = moduleDef.channelCapacity;
  return {
    moduleId: moduleDef.id,
    moduleLabel: moduleDef.label,
    purpose: purpose || moduleDef.purpose,
    connector: moduleDef.connector,
    channelsEach: capacity,
    quantityPerBox: quantity,
    totalChannels: quantity * capacity,
    quantityAllBoxes: quantity * boxes,
  };
}

function buildModulesNeeded(form, breakdown, boxes) {
  const rows = [];
  breakdown.forEach((item) => {
    if (item.channelType === "valve") {
      const sets = item.channelCount / VALVE_SET_SIZE;
      rows.push(
        moduleRow(
          WIRE_MODULES.valveDriver,
          item.channelCount / WIRE_MODULES.valveDriver.channelCapacity,
          boxes
        )
      );
      rows.push(moduleRow(WIRE_MODULES["9476"], sets, boxes));
      rows.push(moduleRow(WIRE_MODULES.valveFeedback, sets, boxes));
      rows.push(moduleRow(WIRE_MODULES.valveLimits, sets, boxes));
      rows.push(moduleRow(WIRE_MODULES.limitBoard, sets, boxes));
      return;
    }
    const config = item.configId ? analogConfig(item.configId) : null;
    const moduleDef = config
      ? {
          id: config.moduleId,
          label: config.moduleLabel,
          purpose: `${config.moduleLabel} ${config.configuration}`,
          connector: config.connector,
          channelCapacity: config.channelCapacity,
        }
      : WIRE_MODULES[item.moduleId];
    rows.push(moduleRow(moduleDef, item.modulesNeeded, boxes));
  });
  return rows;
}

function summarize(wires, boxes) {
  const byColorMap = {};
  const cutMap = {};
  const lengthTotalsMap = {};

  wires.forEach((wire) => {
    const colorEntry = byColorMap[wire.colorKey] || {
      colorKey: wire.colorKey,
      colorLabel: wire.colorLabel,
      family: wire.family,
      totalLengthPerBox: 0,
      totalLengthAllBoxes: 0,
      wireCountPerBox: 0,
      wireCountAllBoxes: 0,
    };
    colorEntry.totalLengthPerBox += wire.count * wire.cutLengthIn;
    colorEntry.wireCountPerBox += wire.count;
    byColorMap[wire.colorKey] = colorEntry;

    const cutKey = [
      wire.colorKey,
      wire.role,
      wire.cutLengthIn,
      wire.moduleId,
      wire.configuration,
    ].join("|");
    const cutEntry = cutMap[cutKey] || {
      colorKey: wire.colorKey,
      colorLabel: wire.colorLabel,
      family: wire.family,
      role: wire.role,
      moduleLabel: wire.moduleLabel,
      configuration: wire.configuration,
      cutLengthIn: wire.cutLengthIn,
      lengthFactor: wire.lengthFactor,
      quantityPerBox: 0,
      quantityAllBoxes: 0,
      ends: wire.ends,
    };
    cutEntry.quantityPerBox += wire.count;
    cutMap[cutKey] = cutEntry;

    const lengthKey = String(wire.cutLengthIn);
    const lengthEntry = lengthTotalsMap[lengthKey] || {
      cutLengthIn: wire.cutLengthIn,
      quantityPerBox: 0,
      quantityAllBoxes: 0,
    };
    lengthEntry.quantityPerBox += wire.count;
    lengthTotalsMap[lengthKey] = lengthEntry;
  });

  const byColor = Object.keys(byColorMap)
    .map((key) => {
      const entry = byColorMap[key];
      const inchesPerBox = entry.totalLengthPerBox;
      return {
        ...entry,
        totalLengthInPerBox: inchesPerBox,
        totalLengthPerBox: inchesPerBox / 12,
        totalLengthAllBoxes: (inchesPerBox * boxes) / 12,
        wireCountAllBoxes: entry.wireCountPerBox * boxes,
      };
    })
    .sort((a, b) => a.colorLabel.localeCompare(b.colorLabel));

  const cutList = Object.keys(cutMap)
    .map((key) => {
      const entry = cutMap[key];
      return {
        ...entry,
        quantityAllBoxes: entry.quantityPerBox * boxes,
      };
    })
    .sort((a, b) => {
      if (a.cutLengthIn !== b.cutLengthIn) {
        return a.cutLengthIn - b.cutLengthIn;
      }
      return a.colorLabel.localeCompare(b.colorLabel);
    });

  const wiresAtEachLength = Object.keys(lengthTotalsMap)
    .map((key) => {
      const entry = lengthTotalsMap[key];
      return {
        ...entry,
        quantityAllBoxes: entry.quantityPerBox * boxes,
      };
    })
    .sort((a, b) => a.cutLengthIn - b.cutLengthIn);

  return { byColor, cutList, wiresAtEachLength };
}

export function calculateWireCount(form) {
  const errors = validateForm(form);
  if (errors.length) {
    return { valid: false, errors };
  }

  const boxes = Number(form.boxes);
  const wires = [];
  const breakdown = [];

  const tc = processTc(wires, form);
  if (tc) breakdown.push(tc);

  ["rtd", "loadCell", "quarterStrain"].forEach((typeId) => {
    const item = processStandardType(wires, form, typeId);
    if (item) breakdown.push(item);
  });

  ANALOG_TYPES.forEach((typeId) => {
    processAnalogBanks(wires, form, typeId).forEach((item) =>
      breakdown.push(item)
    );
  });

  const valve = processValve(wires, form);
  if (valve) breakdown.push(valve);

  const summary = summarize(wires, boxes);
  const assumedColors = wires
    .filter((wire) => wire.assumedColor)
    .map((wire) => `${wire.colorLabel} (${wire.role})`);
  const modulesNeeded = buildModulesNeeded(form, breakdown, boxes);

  return {
    valid: true,
    errors: [],
    boxes,
    wires,
    breakdown,
    modulesNeeded,
    byColor: summary.byColor,
    cutList: summary.cutList,
    wiresAtEachLength: summary.wiresAtEachLength,
    rules: {
      power: POWER_LENGTH_RULE,
      assignment: MODULE_ASSIGNMENT_RULE,
    },
    assumedColors: Array.from(new Set(assumedColors)),
    assumedSharedNote: assumedColors.length
      ? "Shared-wire colors marked assumed are not in the owner's module data."
      : null,
    quarterStrainPinNote:
      normalizedCounts(form.counts).quarterStrain > 0
        ? "Quarter-strain colors are red, white, and black, one of each per channel. Which color lands on EXC, AI, and RC is not confirmed; the calculator maps red to EXC, white to AI, and black to RC from the shop convention used on RTD and load-cell wiring."
        : null,
  };
}

export function formatInches(value) {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return String(Number(value.toFixed(2)));
}

export function formatFeet(value) {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return String(Number(value.toFixed(2)));
}
