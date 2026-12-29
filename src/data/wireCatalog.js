/**
 * Wire-counter catalog.
 *
 * Counts and colors for modules that already live in modules.js are taken from
 * that file. Per-channel vs shared wires are derived from the pin labels, not
 * by dividing totals. TC and quarter-bridge modules are not in modules.js;
 * their channel capacities and terminal roles come from NI documentation
 * linked on each entry.
 *
 * Each wire record is shaped so a later terminal-demand step can count
 * terminations from count, color, role, and ends without changing this catalog.
 */

export const CHANNEL_TYPES = [
  { id: "tc", label: "TC" },
  { id: "rtd", label: "RTD" },
  { id: "voltage", label: "Voltage" },
  { id: "loadCell", label: "Load cell" },
  { id: "quarterStrain", label: "Quarter strain" },
  { id: "valve", label: "Valve" },
  { id: "aoi", label: "Analog out (I)" },
  { id: "aov", label: "Analog out (V)" },
];

export const TC_TYPES = [
  {
    id: "K",
    label: "Type K",
    plusColor: "yellow",
    minusColor: "red",
    plusLabel: "Type K TC, yellow (+)",
    minusLabel: "Type K TC, red (-)",
  },
  {
    id: "E",
    label: "Type E",
    plusColor: "purple",
    minusColor: "red",
    plusLabel: "Type E TC, purple (+)",
    minusLabel: "Type E TC, red (-)",
  },
];

export const POWER_LENGTH_RULE =
  "Power, Vsup, and Vcc wires are cut at twice the channel wire length. Both sides of a labeled supply pair such as Vsup+ and Vsup- use 2x. Sensor excitation (Ex+/Ex-), signal, remote sense, and ordinary Com stay at 1x.";

export const MODULE_ASSIGNMENT_RULE =
  "Channels are assigned to modules in length-group order as entered. When a module holds channels of different lengths, its shared wires use the longest channel length on that module.";

const hookup = (color, role, extras = {}) => ({
  color,
  colorKey: color,
  colorLabel: color.charAt(0).toUpperCase() + color.slice(1),
  family: "hookup",
  role,
  lengthFactor: extras.lengthFactor || 1,
  assumedColor: Boolean(extras.assumedColor),
  ends: extras.ends || { from: "DAQ module", to: "Field device" },
});

export const WIRE_MODULES = {
  "9202": {
    id: "9202",
    label: "NI 9202 differential",
    channelType: "voltage",
    channelCapacity: 16,
    connector: "DB-37 Socket",
    purpose: "Voltage, differential",
    source: "src/data/modules.js — 9202 Differential AI",
    perChannel: [
      hookup("white", "AI+", { ends: { from: "NI 9202", to: "Instrument +" } }),
      hookup("green", "AI-", { ends: { from: "NI 9202", to: "Instrument -" } }),
    ],
    shared: [
      {
        ...hookup("black", "Com", {
          ends: { from: "NI 9202", to: "Instrument common" },
        }),
        count: 4,
      },
    ],
  },
  "9205": {
    id: "9205",
    label: "NI 9205 single-ended",
    channelType: "voltage",
    channelCapacity: 32,
    connector: "DB-37 Socket",
    purpose: "Voltage, single-ended",
    source: "src/data/modules.js — 9205 AI(V) Single ended",
    perChannel: [
      hookup("white", "AI+", { ends: { from: "NI 9205", to: "Instrument" } }),
    ],
    shared: [
      {
        ...hookup("black", "Com", {
          ends: { from: "NI 9205", to: "Instrument common" },
        }),
        count: 2,
      },
      {
        ...hookup("black", "AI Sense", {
          ends: { from: "NI 9205", to: "AI Sense" },
        }),
        count: 1,
      },
    ],
  },
  "9220": {
    id: "9220",
    label: "NI 9220",
    channelType: "voltage",
    channelCapacity: 16,
    connector: "DB-37 Socket",
    purpose: "Voltage",
    source: "src/data/modules.js — 9220",
    perChannel: [
      hookup("white", "AI+", { ends: { from: "NI 9220", to: "Instrument +" } }),
      hookup("green", "AI-", { ends: { from: "NI 9220", to: "Instrument -" } }),
    ],
    shared: [
      {
        ...hookup("black", "Com", {
          ends: { from: "NI 9220", to: "Instrument common" },
        }),
        count: 5,
      },
    ],
  },
  "9216": {
    id: "9216",
    label: "NI 9216 RTD",
    channelType: "rtd",
    channelCapacity: 8,
    connector: "DB-37 Socket",
    purpose: "RTD",
    source: "src/data/modules.js — 9216 100 Ohm RTD; owner confirmed red/white/green/black",
    perChannel: [
      hookup("red", "Ex+", { ends: { from: "NI 9216", to: "RTD Ex+" } }),
      hookup("white", "Sig+", { ends: { from: "NI 9216", to: "RTD Sig+" } }),
      hookup("green", "Sig-", { ends: { from: "NI 9216", to: "RTD Sig-" } }),
      hookup("black", "Ex-", { ends: { from: "NI 9216", to: "RTD Ex-" } }),
    ],
    shared: [],
  },
  "9237": {
    id: "9237",
    label: "NI 9237 full-bridge load cell",
    channelType: "loadCell",
    channelCapacity: 4,
    connector: "DB-37 Socket",
    purpose: "Full-bridge load cell",
    source: "src/data/modules.js — 9237 Full Bridge Load Cell",
    perChannel: [
      hookup("red", "Ex+", { ends: { from: "NI 9237", to: "Load cell Ex+" } }),
      hookup("white", "AI+", { ends: { from: "NI 9237", to: "Load cell AI+" } }),
      hookup("green", "AI-", { ends: { from: "NI 9237", to: "Load cell AI-" } }),
      hookup("black", "Ex-", { ends: { from: "NI 9237", to: "Load cell Ex-" } }),
      hookup("blue", "RS-", { ends: { from: "NI 9237", to: "Load cell RS-" } }),
      hookup("orange", "RS+", { ends: { from: "NI 9237", to: "Load cell RS+" } }),
    ],
    shared: [
      {
        ...hookup("red", "Vsup+", {
          lengthFactor: 2,
          ends: { from: "NI 9237 Vsup+", to: "Supply +" },
        }),
        count: 1,
      },
      {
        ...hookup("black", "Vsup-", {
          lengthFactor: 2,
          ends: { from: "NI 9237 Vsup-", to: "Supply -" },
        }),
        count: 1,
      },
    ],
  },
  "9264": {
    id: "9264",
    label: "NI 9264 analog out (V)",
    channelType: "aov",
    channelCapacity: 16,
    connector: "DB-37 Socket",
    purpose: "Analog out (V)",
    source: "src/data/modules.js — 9264 Analog Out(V)",
    perChannel: [
      hookup("red", "AO+", { ends: { from: "NI 9264", to: "Load +" } }),
      hookup("black", "Com", { ends: { from: "NI 9264", to: "Load -" } }),
    ],
    shared: [
      {
        ...hookup("black", "Com (shared)", {
          ends: { from: "NI 9264", to: "Common" },
        }),
        count: 1,
      },
    ],
  },
  "9266": {
    id: "9266",
    label: "NI 9266 analog out (I)",
    channelType: "aoi",
    channelCapacity: 8,
    connector: "DB-37 Socket",
    purpose: "Analog out (I)",
    source:
      "src/data/modules.js — 9266 (channelCount blank; 8 AO+ pins). NI 9266 is 8 channels: https://www.ni.com/docs/en-US/bundle/ni-9266-specs/page/specs.html",
    perChannel: [
      hookup("red", "AO+", { ends: { from: "NI 9266", to: "Load +" } }),
      hookup("black", "Com", { ends: { from: "NI 9266", to: "Load -" } }),
    ],
    shared: [
      {
        ...hookup("red", "Vsup", {
          lengthFactor: 2,
          ends: { from: "NI 9266 Vsup", to: "External supply +" },
        }),
        count: 1,
      },
      {
        ...hookup("black", "Com (shared)", {
          ends: { from: "NI 9266", to: "External supply COM" },
        }),
        count: 1,
      },
    ],
  },
  valveDriver: {
    id: "valveDriver",
    label: "Valve Driver board",
    channelType: "valve",
    channelCapacity: 16,
    connector: "DB-37 Pin(All 4 Connectors)",
    purpose: "Valve field drive",
    source: "src/data/modules.js — Valve Driver Valve Channels",
    perChannel: [
      hookup("red", "Valve+", {
        ends: { from: "Valve Driver", to: "Valve +" },
      }),
      hookup("black", "Valve-", {
        ends: { from: "Valve Driver", to: "Valve -" },
      }),
    ],
    shared: [],
  },
  "9476": {
    id: "9476",
    label: "NI 9476 digital out",
    channelType: "valveCommand",
    channelCapacity: 32,
    connector: "DB-37 Socket",
    purpose: "Valve command",
    source:
      "src/data/modules.js — 9476 Valve Command. Driver-side listing shows 36 red and black count 0 with pin 37 labeled black; the 9476 side (36 red + 1 black) is used. Counted once.",
    perChannel: [],
    shared: [
      {
        ...hookup("red", "CMD", {
          ends: { from: "NI 9476", to: "Valve Driver CMD" },
        }),
        count: 32,
      },
      {
        ...hookup("red", "Vsup", {
          lengthFactor: 2,
          ends: { from: "NI 9476 Vsup", to: "Valve Driver Vsup" },
        }),
        count: 4,
      },
      {
        ...hookup("black", "Com", {
          ends: { from: "NI 9476 Com", to: "Valve Driver Com" },
        }),
        count: 1,
      },
    ],
  },
  valveFeedback: {
    id: "valveFeedback",
    label: "NI 9205 command feedback",
    channelType: "valveFeedback",
    channelCapacity: 32,
    connector: "DB-37 Socket",
    purpose: "Valve command feedback",
    source:
      "src/data/modules.js — 9205 Module to Valve Command Board Feedback and Valve Driver Valve CMD-FDBK to 9205 (same 37 white wires, counted once)",
    perChannel: [],
    shared: [
      {
        ...hookup("white", "Command feedback harness", {
          ends: { from: "NI 9205", to: "Valve Driver feedback" },
        }),
        count: 37,
      },
    ],
  },
  valveLimits: {
    id: "valveLimits",
    label: "NI 9205 limits",
    channelType: "valveLimits",
    channelCapacity: 32,
    connector: "DB-37 Socket",
    purpose: "Valve limits",
    source:
      "src/data/modules.js — 9205 Module to Limit Board Output and Limit Board Output to Module 9205 (same 37 white wires, counted once)",
    perChannel: [],
    shared: [
      {
        ...hookup("white", "Limit harness", {
          ends: { from: "Limit Board output", to: "NI 9205 limits" },
        }),
        count: 37,
      },
    ],
  },
  limitBoard: {
    id: "limitBoard",
    label: "Limit Board",
    channelType: "valveLimitField",
    channelCapacity: 32,
    connector: "DB-37 Open=Pin, Close=Pin, Output=Pin, Return=Socket",
    purpose: "Valve limit field D-subs",
    source: "src/data/modules.js — Limit Board Open, Close, and Return",
    perChannel: [
      hookup("purple", "Limit Open", {
        ends: { from: "Limit Board Open", to: "Valve open limit" },
      }),
      hookup("brown", "Limit Close", {
        ends: { from: "Limit Board Close", to: "Valve close limit" },
      }),
      hookup("white", "Limit Return", {
        ends: { from: "Limit Board Return", to: "Valve limit return" },
      }),
    ],
    shared: [],
  },
  // NI 9212: 8 isolated TC channels, TC+ and TC- only.
  // https://www.ni.com/docs/en-US/bundle/ni-9212-specs/page/specs.html
  // https://download.ni.com/support/manuals/ (NI 9212 Getting Started, TB-9212 pinout)
  "9212": {
    id: "9212",
    label: "NI 9212 thermocouple (8 ch)",
    channelType: "tc",
    channelCapacity: 8,
    connector: "TB-9212 isothermal terminal block (NI docs; not in modules.js)",
    purpose: "Thermocouple",
    source:
      "NI 9212: 8 TC channels, TC+ and TC-. https://www.ni.com/docs/en-US/bundle/ni-9212-specs/page/specs.html",
    perChannel: "tcPair",
    shared: [],
  },
  // NI 9213: 16 TC channels. COM exists but NI says COM is not required for most floating TCs.
  // https://www.ni.com/docs/en-US/bundle/ni-9213-specs/page/specs.html
  "9213": {
    id: "9213",
    label: "NI 9213 thermocouple (16 ch)",
    channelType: "tc",
    channelCapacity: 16,
    connector: "Spring terminal (NI docs; not in modules.js)",
    purpose: "Thermocouple",
    source:
      "NI 9213: 16 TC channels, TC+ and TC-. https://www.ni.com/docs/en-US/bundle/ni-9213-specs/page/specs.html",
    perChannel: "tcPair",
    shared: [],
  },
  // NI 9214: 16 TC channels. COM optional for most applications.
  // https://www.ni.com/docs/en-US/bundle/ni-9214-specs/page/specs.html
  "9214": {
    id: "9214",
    label: "NI 9214 thermocouple (16 ch)",
    channelType: "tc",
    channelCapacity: 16,
    connector: "TB-9214 isothermal terminal block (NI docs; not in modules.js)",
    purpose: "Thermocouple",
    source:
      "NI 9214: 16 TC channels, TC+ and TC-. https://www.ni.com/docs/en-US/bundle/ni-9214-specs/page/specs.html",
    perChannel: "tcPair",
    shared: [],
  },
  // NI 9235: 8 quarter-bridge channels, 120 ohm, terminals EXC / AI / RC. No external Vsup.
  // https://www.ni.com/docs/en-US/bundle/ni-9235-getting-started/page/overview.html
  "9235": {
    id: "9235",
    label: "NI 9235 quarter-bridge (120 Ω)",
    channelType: "quarterStrain",
    channelCapacity: 8,
    connector: "Spring terminal (NI docs; not in modules.js)",
    purpose: "Quarter-bridge strain, 120 Ω",
    source:
      "NI 9235: 8 ch, EXC/AI/RC, internal excitation. https://www.ni.com/docs/en-US/bundle/ni-9235-getting-started/page/overview.html",
    perChannel: [
      hookup("red", "EXC", {
        ends: { from: "NI 9235 EXC", to: "Strain gauge" },
      }),
      hookup("white", "AI", {
        ends: { from: "NI 9235 AI", to: "Strain gauge" },
      }),
      hookup("black", "RC", {
        ends: { from: "NI 9235 RC", to: "Strain gauge" },
      }),
    ],
    shared: [],
  },
  // NI 9236: 8 quarter-bridge channels, 350 ohm, terminals EXC / AI / RC. No external Vsup.
  // https://download.ni.com/support/manuals/375336a.pdf
  "9236": {
    id: "9236",
    label: "NI 9236 quarter-bridge (350 Ω)",
    channelType: "quarterStrain",
    channelCapacity: 8,
    connector: "Spring terminal (NI docs; not in modules.js)",
    purpose: "Quarter-bridge strain, 350 Ω",
    source:
      "NI 9236: 8 ch, EXC/AI/RC, internal excitation. https://download.ni.com/support/manuals/375336a.pdf",
    perChannel: [
      hookup("red", "EXC", {
        ends: { from: "NI 9236 EXC", to: "Strain gauge" },
      }),
      hookup("white", "AI", {
        ends: { from: "NI 9236 AI", to: "Strain gauge" },
      }),
      hookup("black", "RC", {
        ends: { from: "NI 9236 RC", to: "Strain gauge" },
      }),
    ],
    shared: [],
  },
};

export const MODULE_CHOICES = {
  tc: ["9213", "9214"],
  rtd: ["9216"],
  voltage: ["9202-diff", "9205-se", "9205-diff", "9220-diff"],
  loadCell: ["9237"],
  quarterStrain: ["9236", "9235"],
  valve: ["valveDriver"],
  aoi: ["9266-iout"],
  aov: ["9264-vout"],
};

export const ANALOG_TYPES = ["voltage", "aoi", "aov"];

export const ANALOG_CONFIGS = {
  "9202-diff": {
    id: "9202-diff",
    moduleId: "9202",
    channelType: "voltage",
    moduleLabel: "NI 9202",
    configuration: "Differential",
    label: "NI 9202 differential",
    channelCapacity: 16,
    connector: "DB-37 Socket",
    purpose: "Voltage, differential",
    source: "src/data/modules.js — 9202 Differential AI",
    perChannel: [
      hookup("white", "AI+", { ends: { from: "NI 9202", to: "Instrument +" } }),
      hookup("green", "AI-", { ends: { from: "NI 9202", to: "Instrument -" } }),
    ],
    shared: [
      {
        ...hookup("black", "Com", {
          ends: { from: "NI 9202", to: "Instrument common" },
        }),
        count: 4,
      },
    ],
  },
  "9205-se": {
    id: "9205-se",
    moduleId: "9205",
    channelType: "voltage",
    moduleLabel: "NI 9205",
    configuration: "Single-ended",
    label: "NI 9205 single-ended",
    channelCapacity: 32,
    connector: "DB-37 Socket",
    purpose: "Voltage, single-ended",
    source: "src/data/modules.js — 9205 AI(V) Single ended",
    perChannel: [
      hookup("white", "AI+", { ends: { from: "NI 9205", to: "Instrument" } }),
    ],
    shared: [
      {
        ...hookup("black", "Com", {
          ends: { from: "NI 9205", to: "Instrument common" },
        }),
        count: 2,
      },
      {
        ...hookup("black", "AI Sense", {
          ends: { from: "NI 9205", to: "AI Sense" },
        }),
        count: 1,
      },
    ],
  },
  // NI 9205 differential: 16 channels. DSUB COM pins 10 and 29.
  // https://www.ni.com/docs/en-US/bundle/ni-9205-getting-started/page/overview.html
  // Owner confirmed white AI+ and green AI-. Shared Com color is not in modules.js.
  "9205-diff": {
    id: "9205-diff",
    moduleId: "9205",
    channelType: "voltage",
    moduleLabel: "NI 9205",
    configuration: "Differential",
    label: "NI 9205 differential",
    channelCapacity: 16,
    connector: "DB-37 Socket",
    purpose: "Voltage, differential",
    source:
      "NI 9205 differential pairs and COM: https://www.ni.com/docs/en-US/bundle/ni-9205-getting-started/page/overview.html. Owner confirmed white AI+ and green AI-.",
    perChannel: [
      hookup("white", "AI+", { ends: { from: "NI 9205", to: "Instrument +" } }),
      hookup("green", "AI-", { ends: { from: "NI 9205", to: "Instrument -" } }),
    ],
    shared: [
      {
        ...hookup("black", "Com", {
          assumedColor: true,
          ends: { from: "NI 9205 COM", to: "Instrument common" },
        }),
        count: 2,
      },
    ],
  },
  "9220-diff": {
    id: "9220-diff",
    moduleId: "9220",
    channelType: "voltage",
    moduleLabel: "NI 9220",
    configuration: "Differential",
    label: "NI 9220 differential",
    channelCapacity: 16,
    connector: "DB-37 Socket",
    purpose: "Voltage, differential",
    source:
      "src/data/modules.js — 9220 white/green pairs. NI 9220 is 16 differential channels with AI+, AI-, and COM: https://www.ni.com/docs/en-US/bundle/ni-9220-specs/page/specs.html",
    perChannel: [
      hookup("white", "AI+", { ends: { from: "NI 9220", to: "Instrument +" } }),
      hookup("green", "AI-", { ends: { from: "NI 9220", to: "Instrument -" } }),
    ],
    shared: [
      {
        ...hookup("black", "Com", {
          ends: { from: "NI 9220", to: "Instrument common" },
        }),
        count: 5,
      },
    ],
  },
  "9264-vout": {
    id: "9264-vout",
    moduleId: "9264",
    channelType: "aov",
    moduleLabel: "NI 9264",
    configuration: "Voltage out",
    label: "NI 9264 voltage out",
    channelCapacity: 16,
    connector: "DB-37 Socket",
    purpose: "Analog out (V)",
    source: "src/data/modules.js — 9264 Analog Out(V)",
    perChannel: [
      hookup("red", "AO+", { ends: { from: "NI 9264", to: "Load +" } }),
      hookup("black", "Com", { ends: { from: "NI 9264", to: "Load -" } }),
    ],
    shared: [
      {
        ...hookup("black", "Com (shared)", {
          ends: { from: "NI 9264", to: "Common" },
        }),
        count: 1,
      },
    ],
  },
  "9266-iout": {
    id: "9266-iout",
    moduleId: "9266",
    channelType: "aoi",
    moduleLabel: "NI 9266",
    configuration: "Current out",
    label: "NI 9266 current out",
    channelCapacity: 8,
    connector: "DB-37 Socket",
    purpose: "Analog out (I)",
    source:
      "src/data/modules.js — 9266. NI 9266 is 8 channels: https://www.ni.com/docs/en-US/bundle/ni-9266-specs/page/specs.html",
    perChannel: [
      hookup("red", "AO+", { ends: { from: "NI 9266", to: "Load +" } }),
      hookup("black", "Com", { ends: { from: "NI 9266", to: "Load -" } }),
    ],
    shared: [
      {
        ...hookup("red", "Vsup", {
          lengthFactor: 2,
          ends: { from: "NI 9266 Vsup", to: "External supply +" },
        }),
        count: 1,
      },
      {
        ...hookup("black", "Com (shared)", {
          ends: { from: "NI 9266", to: "External supply COM" },
        }),
        count: 1,
      },
    ],
  },
};

export const ANALOG_CONFIG_CHOICES = {
  voltage: ["9202-diff", "9205-se", "9205-diff", "9220-diff"],
  aoi: ["9266-iout"],
  aov: ["9264-vout"],
};

export const DEFAULT_ANALOG_CONFIG = {
  voltage: "9202-diff",
  aoi: "9266-iout",
  aov: "9264-vout",
};

export const VALVE_SET_SIZE = 32;

export function moduleCapacity(moduleId) {
  const moduleDef = WIRE_MODULES[moduleId];
  return moduleDef ? moduleDef.channelCapacity : 0;
}

export const DEFAULT_MODULES = {
  tc: "9213",
  rtd: "9216",
  voltage: "9202",
  loadCell: "9237",
  quarterStrain: "9236",
  valve: "valveDriver",
  aoi: "9266",
  aov: "9264",
};

export function tcPairWires(tcTypeId) {
  const tcType = TC_TYPES.find((item) => item.id === tcTypeId);
  if (!tcType) {
    return [];
  }
  return [
    {
      color: tcType.plusColor,
      colorKey: `tc-${tcType.id}-${tcType.plusColor}`,
      colorLabel: tcType.plusLabel,
      family: `tc-${tcType.id}`,
      role: "TC+",
      lengthFactor: 1,
      assumedColor: false,
      ends: { from: "TC module", to: "Thermocouple +" },
    },
    {
      color: tcType.minusColor,
      colorKey: `tc-${tcType.id}-${tcType.minusColor}`,
      colorLabel: tcType.minusLabel,
      family: `tc-${tcType.id}`,
      role: "TC-",
      lengthFactor: 1,
      assumedColor: false,
      ends: { from: "TC module", to: "Thermocouple -" },
    },
  ];
}
