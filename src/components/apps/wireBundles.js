import modules from "../../data/modules";
import {
  ANALOG_CONFIGS,
  WIRE_MODULES,
  tcPairWires,
} from "../../data/wireCatalog";
function channelCountOrZero(value) {
  if (value === "" || value === null || value === undefined) {
    return 0;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function assignChannelsToModules(groups, capacity) {
  const channels = [];
  (groups || []).forEach((group) => {
    const count = Number(group.count);
    const lengthIn = Number(group.lengthIn);
    for (let i = 0; i < count; i += 1) {
      channels.push({ lengthIn });
    }
  });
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

function findModule(moduleName) {
  return modules.find((item) => item.module === moduleName);
}

function findUse(moduleName, useName) {
  const moduleDef = findModule(moduleName);
  if (!moduleDef) {
    return null;
  }
  return moduleDef.uses.find((item) => item.use === useName) || null;
}

export function expandPinToken(token) {
  const pins = [];
  String(token || "")
    .split(",")
    .forEach((part) => {
      const piece = part.trim();
      const range = piece.match(/^(\d+)\s*-\s*(\d+)$/);
      if (range) {
        const start = Number(range[1]);
        const end = Number(range[2]);
        const step = start <= end ? 1 : -1;
        for (let pin = start; step > 0 ? pin <= end : pin >= end; pin += step) {
          pins.push(pin);
        }
      } else if (/^\d+$/.test(piece)) {
        pins.push(Number(piece));
      }
    });
  return pins;
}

export function parsePinField(text) {
  if (!text) {
    return [];
  }
  const groups = [];
  const labeled = /\(([^)]+)\)\s*([^()]*)/g;
  let match = labeled.exec(text);
  let found = false;
  while (match) {
    found = true;
    groups.push({
      label: match[1].trim(),
      pins: expandPinToken(match[2]),
    });
    match = labeled.exec(text);
  }
  if (!found) {
    groups.push({ label: "", pins: expandPinToken(text) });
  }
  return groups;
}

function pinsForLabel(pinField, label) {
  const groups = parsePinField(pinField);
  if (!label) {
    return groups.reduce((all, group) => all.concat(group.pins), []);
  }
  const found = groups.find(
    (group) => group.label.toLowerCase() === label.toLowerCase()
  );
  return found ? found.pins : [];
}

function channelLengths(groups) {
  const lengths = [];
  (groups || []).forEach((group) => {
    const count = Number(group.count);
    const lengthIn = Number(group.lengthIn);
    for (let i = 0; i < count; i += 1) {
      lengths.push(lengthIn);
    }
  });
  return lengths;
}

function row(fields) {
  return {
    pin: fields.pin,
    otherPin: fields.otherPin || "",
    pinKind: fields.pinKind || "pin",
    color: fields.color,
    colorKey: fields.colorKey,
    colorLabel: fields.colorLabel,
    role: fields.role,
    channel: fields.channel || "",
    cutLengthIn: fields.cutLengthIn,
    confirmed: fields.confirmed !== false,
    note: fields.note || "",
  };
}

function collapseRows(rows) {
  const collapsed = [];
  rows.forEach((item) => {
    const prev = collapsed[collapsed.length - 1];
    const pinNumber = Number(item.pin);
    const prevEnd = prev ? Number(String(prev.pin).split("-").pop()) : NaN;
    const canJoin =
      prev &&
      item.confirmed &&
      prev.confirmed &&
      Number.isFinite(pinNumber) &&
      Number.isFinite(prevEnd) &&
      pinNumber === prevEnd + 1 &&
      !item.otherPin &&
      !prev.otherPin &&
      prev.colorKey === item.colorKey &&
      prev.role === item.role &&
      prev.cutLengthIn === item.cutLengthIn &&
      prev.pinKind === item.pinKind;
    if (canJoin) {
      const start = String(prev.pin).split("-")[0];
      prev.pin = `${start}-${pinNumber}`;
      if (prev.channel && item.channel && prev.channel !== item.channel) {
        const channelStart = String(prev.channel).split("-")[0];
        prev.channel = `${channelStart}-${item.channel}`;
      }
      prev.wireCount = (prev.wireCount || 1) + 1;
      return;
    }
    collapsed.push({ ...item, wireCount: 1 });
  });
  return collapsed;
}

function finishBundle(bundle, boxes) {
  const rows = collapseRows(bundle.rows);
  const wireCount = rows.reduce((sum, item) => sum + (item.wireCount || 1), 0);
  return {
    ...bundle,
    rows,
    wireCount,
    quantityPerBox: 1,
    quantityAllBoxes: boxes,
  };
}

function groupIdentical(bundles, boxes) {
  const grouped = [];
  bundles.forEach((bundle) => {
    const signature = JSON.stringify(
      bundle.rows.map((item) => [
        item.pin,
        item.otherPin,
        item.colorKey,
        item.role,
        item.channel,
        item.cutLengthIn,
        item.confirmed,
      ])
    );
    const existing = grouped.find((item) => item.signature === signature);
    if (existing) {
      existing.quantityPerBox += 1;
      existing.quantityAllBoxes = existing.quantityPerBox * boxes;
      existing.heading = existing.heading.replace(/ #\d+$/, "");
      return;
    }
    grouped.push({ ...bundle, signature });
  });
  return grouped.map(({ signature, ...bundle }) => bundle);
}

function moduleBundle({
  heading,
  moduleLabel,
  configuration,
  use,
  connector,
  pinKind,
  rows,
  notes,
  boxes,
}) {
  return finishBundle(
    {
      heading,
      moduleLabel,
      configuration,
      use,
      connector,
      pinKind: pinKind || "pin",
      rows,
      notes: notes || [],
    },
    boxes
  );
}

function addChannelRows(rows, channelPins, lengths, lengthFactorByRole) {
  lengths.forEach((lengthIn, index) => {
    channelPins.forEach((spec) => {
      const pin = spec.pins[index];
      rows.push(
        row({
          pin: pin == null ? "not confirmed" : String(pin),
          pinKind: spec.pinKind || "pin",
          color: spec.color,
          colorKey: spec.colorKey || spec.color,
          colorLabel: spec.colorLabel,
          role: spec.role,
          channel: String(index + 1),
          cutLengthIn: lengthIn * (spec.lengthFactor || 1),
          confirmed: pin != null && spec.confirmed !== false,
          note: spec.note || "",
        })
      );
    });
  });
}

function addSharedRows(rows, sharedPins, longestIn) {
  sharedPins.forEach((spec) => {
    spec.pins.forEach((pin) => {
      rows.push(
        row({
          pin: String(pin),
          color: spec.color,
          colorKey: spec.colorKey || spec.color,
          colorLabel: spec.colorLabel,
          role: spec.role,
          cutLengthIn: longestIn * (spec.lengthFactor || 1),
          confirmed: spec.confirmed !== false,
          note: spec.note || "",
        })
      );
    });
  });
}

function hookupLabel(color) {
  return color.charAt(0).toUpperCase() + color.slice(1);
}

function buildStandardBundles(form, typeId, boxes) {
  const count = channelCountOrZero(form.counts[typeId]);
  if (!count) {
    return [];
  }
  const moduleId = form.modules[typeId];
  const moduleDef = WIRE_MODULES[moduleId];
  const lengths = channelLengths(form.lengthGroups[typeId]);
  const slots = assignChannelsToModules(
    form.lengthGroups[typeId],
    moduleDef.channelCapacity
  );
  const pinout = STANDARD_PINOUTS[moduleId];
  return slots.map((slot, slotIndex) => {
    const slotLengths = lengths.slice(
      slotIndex * moduleDef.channelCapacity,
      slotIndex * moduleDef.channelCapacity + slot.channelCount
    );
    const rows = [];
    addChannelRows(rows, pinout.channelPins, slotLengths);
    addSharedRows(rows, pinout.sharedPins, slot.longestIn);
    const number = slots.length > 1 ? ` #${slot.index}` : "";
    return moduleBundle({
      heading: `${moduleDef.label}${number}`,
      moduleLabel: moduleDef.label,
      configuration: moduleDef.purpose,
      use: moduleDef.purpose,
      connector: pinout.connector,
      pinKind: pinout.pinKind,
      rows,
      notes: pinout.notes,
      boxes,
    });
  });
}

function buildAnalogBundles(form, typeId, boxes) {
  const bundles = [];
  const banks = (form.analogBanks[typeId] || []).filter(
    (bank) => channelCountOrZero(bank.count) > 0
  );
  banks.forEach((bank) => {
    const config = ANALOG_CONFIGS[bank.configId];
    const lengths = channelLengths(bank.lengthGroups);
    const slots = assignChannelsToModules(
      bank.lengthGroups,
      config.channelCapacity
    );
    const pinout = ANALOG_PINOUTS[config.id];
    slots.forEach((slot, slotIndex) => {
      const slotLengths = lengths.slice(
        slotIndex * config.channelCapacity,
        slotIndex * config.channelCapacity + slot.channelCount
      );
      const rows = [];
      addChannelRows(rows, pinout.channelPins, slotLengths);
      addSharedRows(rows, pinout.sharedPins, slot.longestIn);
      const number = slots.length > 1 ? ` #${slot.index}` : "";
      bundles.push(
        moduleBundle({
          heading: `${config.moduleLabel}${number}`,
          moduleLabel: config.moduleLabel,
          configuration: config.configuration,
          use: config.purpose,
          connector: pinout.connector,
          rows,
          notes: pinout.notes,
          boxes,
        })
      );
    });
  });
  return bundles;
}

function buildTcBundles(form, boxes) {
  const count = channelCountOrZero(form.counts.tc);
  if (!count) {
    return [];
  }
  const moduleId = form.modules.tc;
  const moduleDef = WIRE_MODULES[moduleId];
  const channels = [];
  ["K", "E"].forEach((tcType) => {
    const typeCount = channelCountOrZero(form.tcSplit[tcType]) || 0;
    if (!typeCount) {
      return;
    }
    channelLengths(form.tcLengthGroups[tcType]).forEach((lengthIn) => {
      channels.push({ tcType, lengthIn });
    });
  });
  const bundles = [];
  for (let start = 0; start < channels.length; start += moduleDef.channelCapacity) {
    const slice = channels.slice(start, start + moduleDef.channelCapacity);
    const rows = [];
    slice.forEach((channel, index) => {
      const pair = tcPairWires(channel.tcType);
      const niChannel = index;
      pair.forEach((spec) => {
        const terminal =
          spec.role === "TC+"
            ? `TC${niChannel}+`
            : `TC${niChannel}-`;
        rows.push(
          row({
            pin: terminal,
            pinKind: "terminal",
            color: spec.color,
            colorKey: spec.colorKey,
            colorLabel: spec.colorLabel,
            role: spec.role,
            channel: String(start + index + 1),
            cutLengthIn: channel.lengthIn,
            confirmed: true,
            note: "NI terminal name",
          })
        );
      });
    });
    const index = bundles.length + 1;
    const number =
      channels.length > moduleDef.channelCapacity ? ` #${index}` : "";
    bundles.push(
      moduleBundle({
        heading: `${moduleDef.label}${number}`,
        moduleLabel: moduleDef.label,
        configuration: "Thermocouple",
        use: "TC",
        connector: moduleDef.connector,
        pinKind: "terminal",
        rows,
        notes: [
          "This module has no D-sub in modules.js. Terminal names come from NI documentation.",
        ],
        boxes,
      })
    );
  }
  return bundles;
}

function buildValveBundles(form, boxes) {
  const count = channelCountOrZero(form.counts.valve);
  if (!count) {
    return [];
  }
  const bundles = [];
  const fieldLengths = channelLengths(form.lengthGroups.valve);
  const limitLengths = channelLengths(form.limitLengthGroups);
  const driverCount = count / 16;
  for (let driver = 0; driver < driverCount; driver += 1) {
    const rows = [];
    for (let i = 0; i < 16; i += 1) {
      const channel = driver * 16 + i + 1;
      const lengthIn = fieldLengths[driver * 16 + i];
      rows.push(
        row({
          pin: String(i + 1),
          color: "red",
          colorKey: "red",
          colorLabel: "Red",
          role: "Valve+",
          channel: String(channel),
          cutLengthIn: lengthIn,
        })
      );
      rows.push(
        row({
          pin: String(20 + i),
          color: "black",
          colorKey: "black",
          colorLabel: "Black",
          role: "Valve-",
          channel: String(channel),
          cutLengthIn: lengthIn,
        })
      );
    }
    bundles.push(
      moduleBundle({
        heading: `Valve Driver #${driver + 1}`,
        moduleLabel: "Valve Driver board",
        configuration: "Valve field",
        use: "Valve+ and Valve-",
        connector: "DB-37 Pin(All 4 Connectors)",
        rows,
        notes: ["modules.js lists 16 valve channels on each driver connector."],
        boxes,
      })
    );
  }

  const sets = count / 32;
  for (let set = 0; set < sets; set += 1) {
    const commandLength = Number(form.valveOptions.commandLengthIn);
    const commandRows = [];
    const cmdPins = pinsForLabel(
      findUse("9476", "Valve Command").wires.pins.red,
      "CMD"
    );
    const vsupPins = pinsForLabel(
      findUse("9476", "Valve Command").wires.pins.red,
      "VSup"
    );
    const comPins = pinsForLabel(
      findUse("9476", "Valve Command").wires.pins.black,
      "Com"
    );
    cmdPins.forEach((pin, index) => {
      const conflictsWithCom = comPins.indexOf(pin) !== -1;
      commandRows.push(
        row({
          pin: conflictsWithCom ? "not confirmed" : String(pin),
          otherPin: "",
          color: "red",
          colorKey: "red",
          colorLabel: "Red",
          role: "CMD",
          channel: String(set * 32 + index + 1),
          cutLengthIn: commandLength,
          note: conflictsWithCom
            ? "modules.js lists pin 37 as both CMD and Com. The CMD pin is not confirmed."
            : "9476 CMD pin is from modules.js. Driver-end pin is not confirmed because the driver listing only says red 1-36.",
          confirmed: !conflictsWithCom,
        })
      );
    });
    vsupPins.forEach((pin) => {
      commandRows.push(
        row({
          pin: String(pin),
          otherPin: "",
          color: "red",
          colorKey: "red",
          colorLabel: "Red",
          role: "Vsup",
          cutLengthIn: commandLength * 2,
          confirmed: true,
          note: "9476 Vsup pin is from modules.js and is cut at 2x. Driver-end pin is not confirmed because the driver listing only says red 1-36.",
        })
      );
    });
    comPins.forEach((pin) => {
      commandRows.push(
        row({
          pin: String(pin),
          otherPin: "",
          color: "black",
          colorKey: "black",
          colorLabel: "Black",
          role: "Com",
          cutLengthIn: commandLength,
          confirmed: false,
          note: "9476 lists Com on pin 37, and the CMD pin list also includes 37. Driver-side pins list black 37, but the driver-side count lists black 0.",
        })
      );
    });
    bundles.push(
      moduleBundle({
        heading: sets > 1 ? `9476 to valve driver #${set + 1}` : "9476 to valve driver",
        moduleLabel: "NI 9476",
        configuration: "Valve command harness",
        use: "Command",
        connector: "DB-37 Socket to valve driver",
        rows: commandRows,
        notes: [
          "Command harness pins on the 9476 side come from modules.js. Driver-end pins are not confirmed where the two listings disagree.",
        ],
        boxes,
      })
    );

    const feedbackLength = Number(form.valveOptions.feedbackLengthIn);
    const feedbackRows = [];
    for (let pin = 1; pin <= 37; pin += 1) {
      feedbackRows.push(
        row({
          pin: String(pin),
          otherPin: String(pin),
          color: "white",
          colorKey: "white",
          colorLabel: "White",
          role: "Command feedback harness",
          cutLengthIn: feedbackLength,
        })
      );
    }
    bundles.push(
      moduleBundle({
        heading:
          sets > 1
            ? `Valve driver to 9205 feedback #${set + 1}`
            : "Valve driver to 9205 feedback",
        moduleLabel: "NI 9205",
        configuration: "Command feedback",
        use: "Command feedback harness",
        connector: "DB-37 Socket",
        rows: feedbackRows,
        notes: ["Both ends list white pins 1-37 in modules.js."],
        boxes,
      })
    );

    const limitLength = Number(form.valveOptions.limitHarnessLengthIn);
    const limitRows = [];
    for (let pin = 1; pin <= 37; pin += 1) {
      limitRows.push(
        row({
          pin: String(pin),
          otherPin: String(pin),
          color: "white",
          colorKey: "white",
          colorLabel: "White",
          role: "Limit harness",
          cutLengthIn: limitLength,
        })
      );
    }
    bundles.push(
      moduleBundle({
        heading:
          sets > 1
            ? `Limit board to 9205 #${set + 1}`
            : "Limit board to 9205",
        moduleLabel: "Limit Board",
        configuration: "Limit output",
        use: "Limit harness",
        connector: "DB-37 Open=Pin, Close=Pin, Output=Pin, Return=Socket",
        rows: limitRows,
        notes: ["Both ends list white pins 1-37 in modules.js."],
        boxes,
      })
    );

    [
      { role: "Limit Open", color: "purple", label: "Purple" },
      { role: "Limit Close", color: "brown", label: "Brown" },
      { role: "Limit Return", color: "white", label: "White" },
    ].forEach((spec) => {
      const rows = [];
      for (let i = 0; i < 32; i += 1) {
        rows.push(
          row({
            pin: String(i + 1),
            color: spec.color,
            colorKey: spec.color,
            colorLabel: spec.label,
            role: spec.role,
            channel: String(set * 32 + i + 1),
            cutLengthIn: limitLengths[set * 32 + i],
          })
        );
      }
      bundles.push(
        moduleBundle({
          heading:
            sets > 1
              ? `Limit Board ${spec.role} #${set + 1}`
              : `Limit Board ${spec.role}`,
          moduleLabel: "Limit Board",
          configuration: spec.role,
          use: spec.role,
          connector: "DB-37 Open=Pin, Close=Pin, Output=Pin, Return=Socket",
          rows,
          boxes,
        })
      );
    });
  }
  return bundles;
}

function pinsFromUse(moduleName, useName, color, label) {
  const use = findUse(moduleName, useName);
  return pinsForLabel(use.wires.pins[color], label);
}

const STANDARD_PINOUTS = {
  "9216": {
    connector: "DB-37 Socket",
    pinKind: "pin",
    notes: [],
    channelPins: [
      {
        role: "Ex+",
        color: "red",
        colorLabel: "Red",
        pins: pinsFromUse("9216", "100 Ohm RTD", "red", "Ex+"),
      },
      {
        role: "Sig+",
        color: "white",
        colorLabel: "White",
        pins: pinsFromUse("9216", "100 Ohm RTD", "white", "Sig+"),
      },
      {
        role: "Sig-",
        color: "green",
        colorLabel: "Green",
        pins: pinsFromUse("9216", "100 Ohm RTD", "green", "Sig-"),
      },
      {
        role: "Ex-",
        color: "black",
        colorLabel: "Black",
        pins: pinsFromUse("9216", "100 Ohm RTD", "black", "Ex-"),
      },
    ],
    sharedPins: [],
  },
  "9237": {
    connector: "DB-37 Socket",
    pinKind: "pin",
    notes: [],
    channelPins: [
      {
        role: "Ex+",
        color: "red",
        colorLabel: "Red",
        pins: pinsFromUse("9237", "Full Bridge Load Cell", "red", "Ex+"),
      },
      {
        role: "AI+",
        color: "white",
        colorLabel: "White",
        pins: pinsFromUse("9237", "Full Bridge Load Cell", "white", "AI+"),
      },
      {
        role: "AI-",
        color: "green",
        colorLabel: "Green",
        pins: pinsFromUse("9237", "Full Bridge Load Cell", "green", "AI-"),
      },
      {
        role: "Ex-",
        color: "black",
        colorLabel: "Black",
        pins: pinsFromUse("9237", "Full Bridge Load Cell", "black", "EX-"),
      },
      {
        role: "RS-",
        color: "blue",
        colorLabel: "Blue",
        pins: pinsFromUse("9237", "Full Bridge Load Cell", "blue", "RS-"),
      },
      {
        role: "RS+",
        color: "orange",
        colorLabel: "Orange",
        pins: pinsFromUse("9237", "Full Bridge Load Cell", "orange", "RS+"),
      },
    ],
    sharedPins: [
      {
        role: "Vsup+",
        color: "red",
        colorLabel: "Red",
        lengthFactor: 2,
        pins: pinsFromUse("9237", "Full Bridge Load Cell", "red", "VSup+"),
      },
      {
        role: "Vsup-",
        color: "black",
        colorLabel: "Black",
        lengthFactor: 2,
        pins: pinsFromUse("9237", "Full Bridge Load Cell", "black", "Vsup-"),
      },
    ],
  },
  "9236": quarterPinout("9236"),
  "9235": quarterPinout("9235"),
};

function quarterPinout(moduleId) {
  const channelPins = [];
  for (let channel = 0; channel < 8; channel += 1) {
    channelPins.push(channel);
  }
  return {
    connector: "Spring terminal (NI docs; not in modules.js)",
    pinKind: "terminal",
    notes: [
      "Quarter-strain colors are red, white, and black. Mapping red to EXC, white to AI, and black to RC is not confirmed.",
    ],
    channelPins: [
      {
        role: "EXC",
        color: "red",
        colorLabel: "Red",
        pinKind: "terminal",
        confirmed: false,
        note: "Terminal map not confirmed",
        pins: channelPins.map((channel) => `EXC${channel}`),
      },
      {
        role: "AI",
        color: "white",
        colorLabel: "White",
        pinKind: "terminal",
        confirmed: false,
        note: "Terminal map not confirmed",
        pins: channelPins.map((channel) => `AI${channel}`),
      },
      {
        role: "RC",
        color: "black",
        colorLabel: "Black",
        pinKind: "terminal",
        confirmed: false,
        note: "Terminal map not confirmed",
        pins: channelPins.map((channel) => `RC${channel}`),
      },
    ],
    sharedPins: [],
  };
}

// NI 9205 DSUB differential pairs. Not in modules.js.
// https://www.ni.com/docs/en-US/bundle/ni-9205-getting-started/page/overview.html
const NI_9205_DIFF_PLUS = [1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18];
const NI_9205_DIFF_MINUS = [20, 21, 22, 23, 24, 25, 26, 27, 30, 31, 32, 33, 34, 35, 36, 37];

const ANALOG_PINOUTS = {
  "9202-diff": {
    connector: "DB-37 Socket",
    notes: [],
    channelPins: [
      {
        role: "AI+",
        color: "white",
        colorLabel: "White",
        pins: pinsFromUse("9202", "Differential AI", "white", "AI+"),
      },
      {
        role: "AI-",
        color: "green",
        colorLabel: "Green",
        pins: pinsFromUse("9202", "Differential AI", "green", "AI-"),
      },
    ],
    sharedPins: [
      {
        role: "Com",
        color: "black",
        colorLabel: "Black",
        pins: pinsFromUse("9202", "Differential AI", "black", "Com"),
      },
    ],
  },
  "9205-se": {
    connector: "DB-37 Socket",
    notes: [],
    channelPins: [
      {
        role: "AI+",
        color: "white",
        colorLabel: "White",
        pins: pinsFromUse("9205", "AI(V) Single ended", "white", "AI+"),
      },
    ],
    sharedPins: [
      {
        role: "Com",
        color: "black",
        colorLabel: "Black",
        pins: pinsFromUse("9205", "AI(V) Single ended", "black", "Com"),
      },
      {
        role: "AI Sense",
        color: "black",
        colorLabel: "Black",
        pins: pinsFromUse("9205", "AI(V) Single ended", "black", "AI Sense"),
      },
    ],
  },
  "9205-diff": {
    connector: "DB-37 Socket",
    notes: [
      "9205 differential pins come from NI documentation, not modules.js. White AI+ and green AI- are confirmed by the owner. Shared Com color black is assumed.",
    ],
    channelPins: [
      {
        role: "AI+",
        color: "white",
        colorLabel: "White",
        pins: NI_9205_DIFF_PLUS,
      },
      {
        role: "AI-",
        color: "green",
        colorLabel: "Green",
        pins: NI_9205_DIFF_MINUS,
      },
    ],
    sharedPins: [
      {
        role: "Com",
        color: "black",
        colorLabel: "Black",
        pins: [10, 29],
        confirmed: true,
        note: "NI DSUB COM pins 10 and 29",
      },
    ],
  },
  "9220-diff": {
    connector: "DB-37 Socket",
    notes: [],
    channelPins: [
      {
        role: "AI+",
        color: "white",
        colorLabel: "White",
        pins: pinsFromUse("9220", "", "white", ""),
      },
      {
        role: "AI-",
        color: "green",
        colorLabel: "Green",
        pins: pinsFromUse("9220", "", "green", ""),
      },
    ],
    sharedPins: [
      {
        role: "Com",
        color: "black",
        colorLabel: "Black",
        pins: pinsFromUse("9220", "", "black", ""),
      },
    ],
  },
  "9264-vout": {
    connector: "DB-37 Socket",
    notes: [],
    channelPins: [
      {
        role: "AO+",
        color: "red",
        colorLabel: "Red",
        pins: pinsFromUse("9264", "Analog Out(V)", "red", "AO+"),
      },
      {
        role: "Com",
        color: "black",
        colorLabel: "Black",
        pins: pinsFromUse("9264", "Analog Out(V)", "black", "Com").filter(
          (pin) => pin !== 19
        ),
      },
    ],
    sharedPins: [
      {
        role: "Com (shared)",
        color: "black",
        colorLabel: "Black",
        pins: [19],
      },
    ],
  },
  "9266-iout": {
    connector: "DB-37 Socket",
    notes: [],
    channelPins: [
      {
        role: "AO+",
        color: "red",
        colorLabel: "Red",
        pins: pinsFromUse("9266", "", "red", "AO+"),
      },
      {
        role: "Com",
        color: "black",
        colorLabel: "Black",
        pins: pinsFromUse("9266", "", "black", "Com").filter((pin) => pin !== 19),
      },
    ],
    sharedPins: [
      {
        role: "Vsup",
        color: "red",
        colorLabel: "Red",
        lengthFactor: 2,
        pins: pinsFromUse("9266", "", "red", "VSup"),
      },
      {
        role: "Com (shared)",
        color: "black",
        colorLabel: "Black",
        pins: [19],
      },
    ],
  },
};

export function buildBundles(form, boxes) {
  const bundles = [];
  bundles.push(...buildTcBundles(form, boxes));
  ["rtd", "loadCell", "quarterStrain"].forEach((typeId) => {
    bundles.push(...buildStandardBundles(form, typeId, boxes));
  });
  ["voltage", "aoi", "aov"].forEach((typeId) => {
    bundles.push(...buildAnalogBundles(form, typeId, boxes));
  });
  bundles.push(...buildValveBundles(form, boxes));
  return groupIdentical(bundles, boxes);
}

export function bundleWireTotals(bundles) {
  const totals = {};
  bundles.forEach((bundle) => {
    bundle.rows.forEach((item) => {
      const key = `${item.colorKey}|${item.cutLengthIn}`;
      totals[key] = (totals[key] || 0) + (item.wireCount || 1) * bundle.quantityPerBox;
    });
  });
  return totals;
}

export function duplicatePins(bundle) {
  const seen = {};
  const duplicates = [];
  bundle.rows.forEach((item) => {
    const pins = String(item.pin).includes("-") && /^\d+-\d+$/.test(item.pin)
      ? expandPinToken(item.pin)
      : [item.pin];
    pins.forEach((pin) => {
      const key = String(pin);
      if (seen[key]) {
        duplicates.push(key);
      }
      seen[key] = true;
    });
  });
  return duplicates;
}
