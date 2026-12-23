import React, { useState } from "react";

const RESISTOR_KOHM = 0.25;

export function parseNumericInput(value) {
  if (value === "" || value === null || value === undefined) {
    return NaN;
  }
  return Number(value);
}

export function formatScaledNumber(value) {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return String(Number(value.toFixed(6)));
}

export function calculateScaling({
  zero,
  span,
  input,
  minAmp,
  maxAmp,
  resistor = RESISTOR_KOHM,
}) {
  const z = parseNumericInput(zero);
  const s = parseNumericInput(span);
  const inp = parseNumericInput(input);
  const minA = parseNumericInput(minAmp);
  const maxA = parseNumericInput(maxAmp);
  const r = parseNumericInput(resistor);

  const inputsAreValid = [z, s, inp, minA, maxA, r].every(Number.isFinite);
  const currentSpan = maxA - minA;

  if (!inputsAreValid || currentSpan === 0 || r === 0) {
    return {
      valid: false,
      error:
        currentSpan === 0 && Number.isFinite(minA) && Number.isFinite(maxA)
          ? "Max mA must be different from Min mA."
          : "Enter valid numeric values for the instrument range and signal.",
    };
  }

  const currentSlope = (s - z) / currentSpan;
  const currentOffset = z - currentSlope * minA;
  const activeCurrentValue = inp * currentSlope + currentOffset;

  const minV = minA * r;
  const voltageSlope = (s - z) / (currentSpan * r);
  const voltageOffset = z - voltageSlope * minV;
  const activeVoltageValue = inp * r * voltageSlope + voltageOffset;

  const pointAt = (fraction) => {
    const current = currentSpan * fraction + minA;
    return {
      value: (s - z) * fraction + z,
      current,
      voltage: current * r,
    };
  };

  return {
    valid: true,
    currentSlope,
    currentOffset,
    activeCurrentValue,
    voltageSlope,
    voltageOffset,
    activeVoltageValue,
    unscaledVoltage: inp * r,
    deadValue: currentOffset,
    zeroPoint: {
      value: z,
      current: minA,
      voltage: minV,
    },
    quarterPoint: pointAt(0.25),
    halfPoint: pointAt(0.5),
    threeQuarterPoint: pointAt(0.75),
    spanPoint: {
      value: s,
      current: maxA,
      voltage: maxA * r,
    },
  };
}

const Scaling = () => {
  const [zero, setZero] = useState(0);
  const [span, setSpan] = useState(100);
  const [input, setInput] = useState(4);
  const [unit, setUnit] = useState("PSI");
  const [minAmp, setMinAmp] = useState(4);
  const [maxAmp, setMaxAmp] = useState(20);
  const resistor = RESISTOR_KOHM;

  const scaling = calculateScaling({
    zero,
    span,
    input,
    minAmp,
    maxAmp,
    resistor,
  });

  const display = (value) => formatScaledNumber(value);
  const displayWithUnit = (value, suffix) =>
    scaling.valid ? `${display(value)} ${suffix}` : "—";

  return (
    <div>
      <h1>Scaling</h1>
      <p>
        For 4-20mA device going through a 1-5v signal conditioner or 250 ohm
        resistor
      </p>
      <p>Instrument</p>
      <table>
        <tbody>
          <tr>
            <th>Unit</th>
            <td>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </td>
          </tr>
          <tr>
            <th>Min {unit}</th>
            <td>
              <input
                type="number"
                value={zero}
                onChange={(e) => setZero(e.target.value)}
              />
            </td>
          </tr>
          <tr>
            <th>Max {unit}</th>
            <td>
              <input
                type="number"
                value={span}
                onChange={(e) => setSpan(e.target.value)}
              />
            </td>
          </tr>
        </tbody>
      </table>
      <p>Signal</p>
      <table>
        <tbody>
          <tr>
            <th>Min mA</th>
            <td>
              <input
                type="number"
                value={minAmp}
                onChange={(e) => setMinAmp(e.target.value)}
              />
            </td>
          </tr>
          <tr>
            <th>Max mA</th>
            <td>
              <input
                type="number"
                value={maxAmp}
                onChange={(e) => setMaxAmp(e.target.value)}
              />
            </td>
          </tr>
          <tr>
            <th>Active mA</th>
            <td>
              <input
                type="number"
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </td>
          </tr>
        </tbody>
      </table>
      <hr />

      <h2>Slope | Offset</h2>
      {!scaling.valid && <p>{scaling.error}</p>}
      <table>
        <thead>
          <tr>
            <th>Measurement</th>
            <th>Slope</th>
            <th>Offset</th>
            <th>Active Unscaled</th>
            <th>Active {unit}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Current</td>
            <td>{scaling.valid ? display(scaling.currentSlope) : "—"}</td>
            <td>{scaling.valid ? display(scaling.currentOffset) : "—"}</td>
            <td>
              {scaling.valid ? `${display(parseNumericInput(input))}mA` : "—"}
            </td>
            <td>
              {scaling.valid ? display(scaling.activeCurrentValue) : "—"}
            </td>
          </tr>
          <tr>
            <td>Voltage</td>
            <td>{scaling.valid ? display(scaling.voltageSlope) : "—"}</td>
            <td>{scaling.valid ? display(scaling.voltageOffset) : "—"}</td>
            <td>
              {scaling.valid ? `${display(scaling.unscaledVoltage)}v` : "—"}
            </td>
            <td>
              {scaling.valid ? display(scaling.activeVoltageValue) : "—"}
            </td>
          </tr>
        </tbody>
      </table>
      For 4 to 20mA signals
      <ul>
        <li>
          CurrentSlope = (MaxRange-MinRange)/(MaxmA-MinmA), eg. (30psi-0psi)/16
        </li>
        <li>CurrentOffset = MinRange - (CurrentSlope * MinmA)</li>
        <li>
          VoltageSlope = (MaxRange-MinRange)/((MaxmA-MinmA)*0.25), eg.
          (30psi-0psi)/4
        </li>
        <li>VoltageOffset = MinRange - (VoltageSlope * MinV)</li>
      </ul>
      On current calculations 16 equals the mA scale 20mA-4mA, 4 is the bottom
      of the mA scale
      <br />
      On voltage calculations 4 equals 5v-1v, 1 is the bottom of the voltage
      scale
      <h2>Injection Meter</h2>
      <table>
        <thead>
          <tr>
            <th>Level</th>
            <th>Value</th>
            <th>Current</th>
            <th>Voltage across 250 ohm resistor</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>Dead</th>
            <td>{displayWithUnit(scaling.deadValue, unit)}</td>
            <td>0mA</td>
            <td>0v</td>
          </tr>
          <tr>
            <th>Zero</th>
            <td>{displayWithUnit(scaling.zeroPoint?.value, unit)}</td>
            <td>
              {scaling.valid ? `${display(scaling.zeroPoint.current)}mA` : "—"}
            </td>
            <td>
              {scaling.valid ? `${display(scaling.zeroPoint.voltage)}v` : "—"}
            </td>
          </tr>
          <tr>
            <th>25%</th>
            <td>{displayWithUnit(scaling.quarterPoint?.value, unit)}</td>
            <td>
              {scaling.valid
                ? `${display(scaling.quarterPoint.current)}mA`
                : "—"}
            </td>
            <td>
              {scaling.valid
                ? `${display(scaling.quarterPoint.voltage)}v`
                : "—"}
            </td>
          </tr>
          <tr>
            <th>50%</th>
            <td>{displayWithUnit(scaling.halfPoint?.value, unit)}</td>
            <td>
              {scaling.valid ? `${display(scaling.halfPoint.current)}mA` : "—"}
            </td>
            <td>
              {scaling.valid ? `${display(scaling.halfPoint.voltage)}v` : "—"}
            </td>
          </tr>
          <tr>
            <th>75%</th>
            <td>{displayWithUnit(scaling.threeQuarterPoint?.value, unit)}</td>
            <td>
              {scaling.valid
                ? `${display(scaling.threeQuarterPoint.current)}mA`
                : "—"}
            </td>
            <td>
              {scaling.valid
                ? `${display(scaling.threeQuarterPoint.voltage)}v`
                : "—"}
            </td>
          </tr>
          <tr>
            <th>Span</th>
            <td>{displayWithUnit(scaling.spanPoint?.value, unit)}</td>
            <td>
              {scaling.valid ? `${display(scaling.spanPoint.current)}mA` : "—"}
            </td>
            <td>
              {scaling.valid ? `${display(scaling.spanPoint.voltage)}v` : "—"}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default Scaling;
