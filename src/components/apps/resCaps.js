import React, { useState } from "react";

export const DIGIT_COLORS = [
  "black",
  "brown",
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "violet",
  "gray",
  "white",
];

export const FIRST_DIGIT_COLORS = DIGIT_COLORS.filter((color) => color !== "black");

export const MULTIPLIER_COLORS = [...DIGIT_COLORS, "gold", "silver"];

export const TOLERANCE_OPTIONS = [
  { value: "none", label: "None (±20%)", text: "±20%" },
  { value: "brown", label: "Brown (±1%)", text: "±1%" },
  { value: "red", label: "Red (±2%)", text: "±2%" },
  { value: "green", label: "Green (±0.5%)", text: "±0.5%" },
  { value: "blue", label: "Blue (±0.25%)", text: "±0.25%" },
  { value: "violet", label: "Violet (±0.1%)", text: "±0.1%" },
  { value: "gold", label: "Gold (±5%)", text: "±5%" },
  { value: "silver", label: "Silver (±10%)", text: "±10%" },
];

const DIGIT_VALUES = {
  black: 0,
  brown: 1,
  red: 2,
  orange: 3,
  yellow: 4,
  green: 5,
  blue: 6,
  violet: 7,
  gray: 8,
  white: 9,
};

const MULTIPLIER_VALUES = {
  black: 1,
  brown: 10,
  red: 100,
  orange: 1e3,
  yellow: 1e4,
  green: 1e5,
  blue: 1e6,
  violet: 1e7,
  gray: 1e8,
  white: 1e9,
  gold: 0.1,
  silver: 0.01,
};

const MULTIPLIER_EXPONENT_TO_COLOR = {
  "-2": "silver",
  "-1": "gold",
  0: "black",
  1: "brown",
  2: "red",
  3: "orange",
  4: "yellow",
  5: "green",
  6: "blue",
  7: "violet",
  8: "gray",
  9: "white",
};

const TOLERANCE_TEXT = TOLERANCE_OPTIONS.reduce((map, option) => {
  map[option.value] = option.text;
  return map;
}, {});

const capitalize = (value) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

export function formatSignificantNumber(value) {
  if (!Number.isFinite(value)) return "";
  return String(Number(value.toPrecision(12)));
}

export function formatResistance(ohms) {
  const abs = Math.abs(ohms);
  let scaled = ohms;
  let unit = "Ω";

  if (abs >= 1e9) {
    scaled = ohms / 1e9;
    unit = "GΩ";
  } else if (abs >= 1e6) {
    scaled = ohms / 1e6;
    unit = "MΩ";
  } else if (abs >= 1e3) {
    scaled = ohms / 1e3;
    unit = "kΩ";
  }

  return `${formatSignificantNumber(scaled)} ${unit}`;
}

export function calculateResistanceFromBands({
  bandCount,
  stripeOne,
  stripeTwo,
  stripeThree,
  multiplier,
  tolerance,
}) {
  const digit1 = DIGIT_VALUES[stripeOne];
  const digit2 = DIGIT_VALUES[stripeTwo];
  const digit3 = DIGIT_VALUES[stripeThree];
  const multiplierValue = MULTIPLIER_VALUES[multiplier];

  if (
    digit1 === undefined ||
    digit2 === undefined ||
    multiplierValue === undefined ||
    (bandCount === 5 && digit3 === undefined)
  ) {
    return { error: "Select a valid color for every band." };
  }

  const significand =
    bandCount === 5 ? digit1 * 100 + digit2 * 10 + digit3 : digit1 * 10 + digit2;
  const ohms = significand * multiplierValue;
  const toleranceText = TOLERANCE_TEXT[tolerance] || "±20%";

  return {
    ohms,
    text: `${formatResistance(ohms)} ${toleranceText}`,
  };
}

export function resistanceToColorBands(value, bandCount, tolerance = "gold") {
  const parsedValue = typeof value === "number" ? value : parseFloat(value);

  if (value === "" || value === null || value === undefined) {
    return { error: "Enter a resistance value in ohms." };
  }
  if (!Number.isFinite(parsedValue)) {
    return { error: "Enter a numeric resistance value in ohms." };
  }
  if (parsedValue <= 0) {
    return { error: "Enter a resistance greater than 0 Ω." };
  }

  const sigDigits = bandCount === 5 ? 3 : 2;
  const exponential = parsedValue.toExponential(sigDigits - 1);
  const match = exponential.match(/^(\d(?:\.\d+)?)e([+-]?\d+)$/i);

  if (!match) {
    return { error: "Could not convert that resistance to color bands." };
  }

  const digits = match[1].replace(".", "").split("");
  const exponent = parseInt(match[2], 10);
  const multiplierExponent = exponent - (sigDigits - 1);
  const multiplierColor = MULTIPLIER_EXPONENT_TO_COLOR[String(multiplierExponent)];

  if (!multiplierColor) {
    return {
      error:
        bandCount === 5
          ? "That value is outside the 5-band range of 1 Ω to 999 GΩ."
          : "That value is outside the 4-band range of 0.1 Ω to 99 GΩ.",
    };
  }

  const colors = digits.map((digit) => DIGIT_COLORS[Number(digit)]);
  if (colors.some((color) => !color) || colors[0] === "black") {
    return { error: "Could not convert that resistance to color bands." };
  }

  colors.push(multiplierColor);
  colors.push(tolerance === "none" || !tolerance ? "none" : tolerance);

  return { colors };
}

export function decodeCapacitorCode(code) {
  const trimmed = String(code ?? "").trim();

  if (trimmed === "") {
    return { error: "" };
  }
  if (!/^\d{3}$/.test(trimmed)) {
    return { error: "Enter a 3-digit capacitor code, such as 104 or 474." };
  }

  const firstDigit = Number(trimmed[0]);
  const secondDigit = Number(trimmed[1]);
  const multiplierDigit = Number(trimmed[2]);
  const significand = firstDigit * 10 + secondDigit;

  let picoFarads;
  if (multiplierDigit <= 7) {
    picoFarads = significand * 10 ** multiplierDigit;
  } else if (multiplierDigit === 8) {
    picoFarads = significand * 0.01;
  } else {
    picoFarads = significand * 0.1;
  }

  return {
    pF: picoFarads,
    nF: picoFarads / 1000,
    uF: picoFarads / 1e6,
  };
}

const ColorSelect = ({ label, value, onChange, colors }) => (
  <div>
    <label>
      {label}{" "}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {colors.map((color) => (
          <option key={color} value={color}>
            {capitalize(color)}
          </option>
        ))}
      </select>
    </label>
  </div>
);

const ResCaps = () => {
  const [bandCount, setBandCount] = useState(4);
  const [stripeOne, setStripeOne] = useState("brown");
  const [stripeTwo, setStripeTwo] = useState("black");
  const [stripeThree, setStripeThree] = useState("black");
  const [multiplier, setMultiplier] = useState("black");
  const [tolerance, setTolerance] = useState("gold");
  const [resistanceValue, setResistanceValue] = useState("");
  const [result, setResult] = useState("");
  const [bandError, setBandError] = useState("");
  const [colorBands, setColorBands] = useState([]);
  const [colorError, setColorError] = useState("");
  const [capCode, setCapCode] = useState("");

  const capacitor = decodeCapacitorCode(capCode);

  const handleBandCountChange = (nextCount) => {
    setBandCount(nextCount);
    setResult("");
    setBandError("");
    setColorBands([]);
    setColorError("");
  };

  const calculateResistance = () => {
    const calculated = calculateResistanceFromBands({
      bandCount,
      stripeOne,
      stripeTwo,
      stripeThree,
      multiplier,
      tolerance,
    });

    if (calculated.error) {
      setResult("");
      setBandError(calculated.error);
      return;
    }

    setBandError("");
    setResult(calculated.text);
  };

  const calculateColors = () => {
    const converted = resistanceToColorBands(
      resistanceValue,
      bandCount,
      tolerance
    );

    if (converted.error) {
      setColorBands([]);
      setColorError(converted.error);
      return;
    }

    setColorError("");
    setColorBands(converted.colors);
  };

  return (
    <div style={{ padding: "20px", maxWidth: "400px", margin: "auto" }}>
      <h2>Resistor Value Calculator</h2>

      <div>
        <label>
          <input
            type="radio"
            name="bandCount"
            checked={bandCount === 4}
            onChange={() => handleBandCountChange(4)}
          />{" "}
          4-band
        </label>{" "}
        <label>
          <input
            type="radio"
            name="bandCount"
            checked={bandCount === 5}
            onChange={() => handleBandCountChange(5)}
          />{" "}
          5-band
        </label>
      </div>

      <ColorSelect
        label="Stripe 1:"
        value={stripeOne}
        onChange={setStripeOne}
        colors={FIRST_DIGIT_COLORS}
      />
      <ColorSelect
        label="Stripe 2:"
        value={stripeTwo}
        onChange={setStripeTwo}
        colors={DIGIT_COLORS}
      />
      {bandCount === 5 && (
        <ColorSelect
          label="Stripe 3:"
          value={stripeThree}
          onChange={setStripeThree}
          colors={DIGIT_COLORS}
        />
      )}
      <ColorSelect
        label="Multiplier:"
        value={multiplier}
        onChange={setMultiplier}
        colors={MULTIPLIER_COLORS}
      />
      <div>
        <label>
          Tolerance:{" "}
          <select
            value={tolerance}
            onChange={(e) => setTolerance(e.target.value)}
          >
            {TOLERANCE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button onClick={calculateResistance}>Calculate</button>
      {bandError && <h3>{bandError}</h3>}
      {result && <h3>Resistance: {result}</h3>}

      <hr />

      <div>
        <input
          type="number"
          placeholder="Enter resistance value (Ω)"
          value={resistanceValue}
          onChange={(e) => setResistanceValue(e.target.value)}
        />
        <button onClick={calculateColors}>Get Colors</button>

        {colorError && <h3>{colorError}</h3>}
        {colorBands.length > 0 && (
          <h3>Color Bands: {colorBands.map(capitalize).join(", ")}</h3>
        )}
      </div>
      <hr />
      <h2>Capacitor Value</h2>
      <div>
        <label>
          3-digit code:{" "}
          <input
            type="text"
            inputMode="numeric"
            maxLength={3}
            placeholder="e.g. 104 or 474"
            value={capCode}
            onChange={(e) =>
              setCapCode(e.target.value.replace(/[^\d]/g, "").slice(0, 3))
            }
          />
        </label>
        <p>Digits 1–2 are the value. Digit 3 is the multiplier (0–7 = ×10ⁿ, 8 = ×0.01, 9 = ×0.1).</p>
        {capacitor.error && <h3>{capacitor.error}</h3>}
        {capacitor.pF !== undefined && (
          <table>
            <thead>
              <tr>
                <th>amount</th>
                <th>Unit</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{formatSignificantNumber(capacitor.pF)}</td>
                <td>pF</td>
              </tr>
              <tr>
                <td>{formatSignificantNumber(capacitor.nF)}</td>
                <td>nF</td>
              </tr>
              <tr>
                <td>{formatSignificantNumber(capacitor.uF)}</td>
                <td>µF</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ResCaps;
