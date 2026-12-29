import React, { useEffect, useMemo, useState } from "react";
import {
  ANALOG_CONFIG_CHOICES,
  ANALOG_CONFIGS,
  ANALOG_TYPES,
  CHANNEL_TYPES,
  MODULE_CHOICES,
  POWER_LENGTH_RULE,
  WIRE_MODULES,
  analogConfig,
  calculateWireCount,
  channelCountOrZero,
  countStepForType,
  createInitialForm,
  defaultLengthGroups,
  formHasChannels,
  formatFeet,
  formatInches,
  usedAnalogBanks,
  usedChannelTypes,
  validateBoxes,
  validateCounts,
  validateLengths,
  validateModules,
} from "./wireCountCalc";
import "./wireCounter.css";

const STEPS = [
  { id: "counts", label: "1. Channel counts" },
  { id: "modules", label: "2. Module type" },
  { id: "lengths", label: "3. Lengths" },
  { id: "boxes", label: "4. Identical boxes" },
  { id: "results", label: "5. Results" },
];

function cloneForm(form) {
  return JSON.parse(JSON.stringify(form));
}

function valveSetCount(value) {
  const count = channelCountOrZero(value) || 0;
  return count > 0 && count % 32 === 0 ? count / 32 : 0;
}

function todayLabel() {
  return new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

const WireCounter = () => {
  const [form, setForm] = useState(createInitialForm);
  const [step, setStep] = useState("counts");
  const [errors, setErrors] = useState([]);

  const used = usedChannelTypes(
    CHANNEL_TYPES.reduce((acc, type) => {
      if (type.id === "voltage") {
        acc[type.id] = 0;
        return acc;
      }
      acc[type.id] = channelCountOrZero(form.counts[type.id]) || 0;
      return acc;
    }, {})
  );
  const hasChannels = formHasChannels(form);
  const result = useMemo(() => calculateWireCount(form), [form]);

  useEffect(() => {
    document.body.classList.add("wire-counter-open");
    return () => document.body.classList.remove("wire-counter-open");
  }, []);

  useEffect(() => {
    const enablePrint = () => {
      if (step === "results") {
        document.body.classList.add("wire-counter-printing");
      }
    };
    const disablePrint = () => {
      document.body.classList.remove("wire-counter-printing");
    };
    window.addEventListener("beforeprint", enablePrint);
    window.addEventListener("afterprint", disablePrint);
    return () => {
      window.removeEventListener("beforeprint", enablePrint);
      window.removeEventListener("afterprint", disablePrint);
      document.body.classList.remove("wire-counter-printing");
    };
  }, [step]);

  const updateCount = (typeId, value) => {
    setForm((current) => {
      const next = cloneForm(current);
      next.counts[typeId] = value;
      const count = channelCountOrZero(value);
      if (typeId === "tc") {
        if (count > 0 && !next.tcSplit.K && !next.tcSplit.E) {
          next.tcSplit = { K: String(count), E: "0" };
        }
        next.tcLengthGroups.K = defaultLengthGroups(next.tcSplit.K);
        next.tcLengthGroups.E = defaultLengthGroups(next.tcSplit.E);
      } else {
        next.lengthGroups[typeId] = defaultLengthGroups(value);
      }
      if (typeId === "valve") {
        next.limitLengthGroups = defaultLengthGroups(value);
      }
      return next;
    });
  };

  const goNext = () => {
    let nextErrors = [];
    if (step === "counts") nextErrors = validateCounts(form);
    if (step === "modules") nextErrors = validateModules(form);
    if (step === "lengths") nextErrors = validateLengths(form);
    if (step === "boxes") nextErrors = validateBoxes(form);
    setErrors(nextErrors);
    if (nextErrors.length) {
      return;
    }
    if (step === "counts") {
      setForm((current) => {
        const next = cloneForm(current);
        usedChannelTypes(
          CHANNEL_TYPES.reduce((acc, type) => {
            acc[type.id] =
              type.id === "voltage"
                ? 0
                : channelCountOrZero(next.counts[type.id]) || 0;
            return acc;
          }, {})
        ).forEach((type) => {
          if (type.id !== "tc") {
            const count = channelCountOrZero(next.counts[type.id]);
            const groups = next.lengthGroups[type.id];
            if (
              groups.length === 1 &&
              (!groups[0].count || Number(groups[0].count) !== count)
            ) {
              next.lengthGroups[type.id] = defaultLengthGroups(count);
              next.lengthGroups[type.id][0].lengthIn = groups[0].lengthIn;
            }
          }
        });
        ANALOG_TYPES.forEach((typeId) => {
          next.analogBanks[typeId] = next.analogBanks[typeId].map((bank) => {
            const count = channelCountOrZero(bank.count) || 0;
            const groups = bank.lengthGroups || defaultLengthGroups(count);
            if (
              count > 0 &&
              groups.length === 1 &&
              (!groups[0].count || Number(groups[0].count) !== count)
            ) {
              const lengthIn = groups[0].lengthIn;
              const nextGroups = defaultLengthGroups(count);
              nextGroups[0].lengthIn = lengthIn;
              return { ...bank, lengthGroups: nextGroups };
            }
            return bank;
          });
        });
        return next;
      });
      setStep("modules");
    } else if (step === "modules") {
      setForm((current) => {
        const next = cloneForm(current);
        const k = channelCountOrZero(next.tcSplit.K) || 0;
        const e = channelCountOrZero(next.tcSplit.E) || 0;
        if (k > 0) {
          const groups = next.tcLengthGroups.K;
          if (groups.length === 1) {
            const lengthIn = groups[0].lengthIn;
            next.tcLengthGroups.K = defaultLengthGroups(k);
            next.tcLengthGroups.K[0].lengthIn = lengthIn;
          }
        }
        if (e > 0) {
          const groups = next.tcLengthGroups.E;
          if (groups.length === 1) {
            const lengthIn = groups[0].lengthIn;
            next.tcLengthGroups.E = defaultLengthGroups(e);
            next.tcLengthGroups.E[0].lengthIn = lengthIn;
          }
        }
        return next;
      });
      setStep("lengths");
    } else if (step === "lengths") {
      setStep("boxes");
    } else if (step === "boxes") {
      setStep("results");
    }
  };

  const goBack = () => {
    setErrors([]);
    if (step === "modules") setStep("counts");
    if (step === "lengths") setStep("modules");
    if (step === "boxes") setStep("lengths");
    if (step === "results") setStep("boxes");
  };

  const startOver = () => {
    setForm(createInitialForm());
    setStep("counts");
    setErrors([]);
  };

  const printCutList = () => {
    document.body.classList.add("wire-counter-printing");
    window.print();
  };

  const stepState = (id) => {
    if (!hasChannels && id !== "counts") return "is-skipped";
    if (id === step) return "is-current";
    const order = STEPS.map((item) => item.id);
    return order.indexOf(id) < order.indexOf(step) ? "is-done" : "";
  };

  return (
    <div className="wire-counter">
      <div className="wire-counter-screen">
        <h1>Wire Counter</h1>
        <p>
          Guided cut-list calculator for DAQ boxes. Zero or blank skips a
          channel type.
        </p>
        <ol className="wire-counter-flow">
          {STEPS.map((item) => (
            <li key={item.id} className={stepState(item.id)}>
              <button
                type="button"
                onClick={() => {
                  if (item.id === "counts" || hasChannels) {
                    setErrors([]);
                    setStep(item.id);
                  }
                }}
              >
                {item.label}
                {!hasChannels && item.id !== "counts" ? " (skipped)" : ""}
              </button>
            </li>
          ))}
        </ol>

        {errors.length > 0 && (
          <div className="wire-counter-error">
            {errors.map((error) => (
              <div key={error}>{error}</div>
            ))}
          </div>
        )}

        {step === "counts" && (
          <section className="wire-counter-panel">
            <h2>How many channels of each type?</h2>
            <p>
              Counts are 0 or a whole number of modules. Every module is fully
              wired.
            </p>
            <div className="wire-counter-grid">
              {CHANNEL_TYPES.filter(
                (type) => ANALOG_TYPES.indexOf(type.id) === -1
              ).map(
                (type) => {
                  const stepSize = countStepForType(form, type.id);
                  const count = channelCountOrZero(form.counts[type.id]) || 0;
                  const modules =
                    count > 0 && count % stepSize === 0 ? count / stepSize : 0;
                  return (
                    <div key={type.id} className="wire-counter-field">
                      {type.label} channels
                      <CountStepper
                        value={form.counts[type.id]}
                        step={stepSize}
                        onChange={(value) => updateCount(type.id, value)}
                      />
                      <span>
                        {modules} module{modules === 1 ? "" : "s"} of {stepSize}
                      </span>
                    </div>
                  );
                }
              )}
            </div>
            {ANALOG_TYPES.map((typeId) => {
              const type = CHANNEL_TYPES.find((item) => item.id === typeId);
              return (
                <div key={typeId}>
                  <h3>{type.label}</h3>
                  <p>
                    Choose the module and the configuration, even when only one
                    option is listed. More than one module and configuration can
                    be used for this type in the same box.
                  </p>
                  {form.analogBanks[typeId].map((bank, index) => {
                    const config = analogConfig(bank.configId);
                    const stepSize = config ? config.channelCapacity : 16;
                    const count = channelCountOrZero(bank.count) || 0;
                    const modules =
                      count > 0 && count % stepSize === 0 ? count / stepSize : 0;
                    const moduleIds = [];
                    ANALOG_CONFIG_CHOICES[typeId].forEach((id) => {
                      const moduleId = ANALOG_CONFIGS[id].moduleId;
                      if (moduleIds.indexOf(moduleId) === -1) {
                        moduleIds.push(moduleId);
                      }
                    });
                    const configsForModule = ANALOG_CONFIG_CHOICES[typeId].filter(
                      (id) =>
                        ANALOG_CONFIGS[id].moduleId ===
                        (config ? config.moduleId : moduleIds[0])
                    );
                    return (
                      <div
                        key={`${typeId}-${index}`}
                        className="wire-counter-bank"
                      >
                        <label>
                          {type.label} module {index + 1}
                          <select
                            value={config ? config.moduleId : moduleIds[0]}
                            onChange={(event) =>
                              setForm((current) => {
                                const next = cloneForm(current);
                                const nextConfig = ANALOG_CONFIG_CHOICES[
                                  typeId
                                ].find(
                                  (id) =>
                                    ANALOG_CONFIGS[id].moduleId ===
                                    event.target.value
                                );
                                next.analogBanks[typeId][index].configId =
                                  nextConfig;
                                return next;
                              })
                            }
                          >
                            {moduleIds.map((id) => (
                              <option key={id} value={id}>
                                NI {id}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Configuration
                          <select
                            value={bank.configId}
                            onChange={(event) =>
                              setForm((current) => {
                                const next = cloneForm(current);
                                next.analogBanks[typeId][index].configId =
                                  event.target.value;
                                return next;
                              })
                            }
                          >
                            {configsForModule.map((id) => (
                              <option key={id} value={id}>
                                {ANALOG_CONFIGS[id].configuration}
                              </option>
                            ))}
                          </select>
                        </label>
                        <div className="wire-counter-field">
                          Channels
                          <CountStepper
                            value={bank.count}
                            step={stepSize}
                            onChange={(value) =>
                              setForm((current) => {
                                const next = cloneForm(current);
                                next.analogBanks[typeId][index].count = value;
                                next.analogBanks[typeId][index].lengthGroups =
                                  defaultLengthGroups(value);
                                return next;
                              })
                            }
                          />
                          <span>
                            {modules} module{modules === 1 ? "" : "s"} of{" "}
                            {stepSize}
                          </span>
                        </div>
                        {form.analogBanks[typeId].length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((current) => {
                                const next = cloneForm(current);
                                next.analogBanks[typeId] = next.analogBanks[
                                  typeId
                                ].filter((_, bankIndex) => bankIndex !== index);
                                return next;
                              })
                            }
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() =>
                      setForm((current) => {
                        const next = cloneForm(current);
                        next.analogBanks[typeId] = next.analogBanks[
                          typeId
                        ].concat([
                          {
                            configId: ANALOG_CONFIG_CHOICES[typeId][0],
                            count: "",
                            lengthGroups: defaultLengthGroups(""),
                          },
                        ]);
                        return next;
                      })
                    }
                  >
                    Add another {type.label} module and configuration
                  </button>
                </div>
              );
            })}
          </section>
        )}

        {step === "modules" && (
          <section className="wire-counter-panel">
            <h2>Module type</h2>
            <p>
              Only channel types with a count are shown. A single available
              module is listed so more options can be added later.
            </p>
            {ANALOG_TYPES.map((typeId) =>
              usedAnalogBanks(form, typeId).map((bank, index) => {
                const config = analogConfig(bank.configId);
                return (
                  <p key={`${typeId}-mod-${index}`}>
                    {config.moduleLabel} {config.configuration}: {bank.count}{" "}
                    channels. Change the module and configuration on the first
                    step.
                  </p>
                );
              })
            )}
            {used.map((type) => {
              const choices = MODULE_CHOICES[type.id];
              return (
                <div key={type.id} className="wire-counter-field">
                  <label>
                    {type.label} module
                    {choices.length === 1 ? (
                      <input
                        type="text"
                        readOnly
                        value={WIRE_MODULES[choices[0]].label}
                      />
                    ) : (
                      <select
                        value={form.modules[type.id]}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            modules: {
                              ...current.modules,
                              [type.id]: event.target.value,
                            },
                          }))
                        }
                      >
                        {choices.map((id) => (
                          <option key={id} value={id}>
                            {WIRE_MODULES[id].label}
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                </div>
              );
            })}

            {channelCountOrZero(form.counts.tc) > 0 && (
              <div>
                <h3>Thermocouple type</h3>
                <p>
                  Type K uses yellow (+) and red (-). Type E uses purple (+) and
                  red (-). TC alloy is kept separate from hookup wire.
                </p>
                <div className="wire-counter-grid">
                  <label>
                    Type K channels
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={form.tcSplit.K}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          tcSplit: { ...current.tcSplit, K: event.target.value },
                        }))
                      }
                    />
                  </label>
                  <label>
                    Type E channels
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={form.tcSplit.E}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          tcSplit: { ...current.tcSplit, E: event.target.value },
                        }))
                      }
                    />
                  </label>
                </div>
              </div>
            )}

            {channelCountOrZero(form.counts.valve) > 0 && (
              <div>
                <h3>Valve modules</h3>
                <p>
                  Each set of 32 valves uses one NI 9476, two NI 9205s, Valve
                  Driver boards, and a Limit Board. Every set is fully wired: 37
                  command, 37 command feedback, 37 limit output, 32 Open, 32
                  Close, 32 Return, 32 Valve+, and 32 Valve-. Harnesses are
                  counted once, not at both ends.
                </p>
              </div>
            )}
          </section>
        )}

        {step === "lengths" && (
          <section className="wire-counter-panel">
            <h2>Lengths in inches</h2>
            <p>
              Split a type into more than one length group when channels run to
              different places. Group counts must add up to the channel count.
            </p>
            {used.map((type) => {
              if (type.id === "tc") {
                return (
                  <div key="tc">
                    {channelCountOrZero(form.tcSplit.K) > 0 && (
                      <LengthGroups
                        title="Type K TC"
                        groups={form.tcLengthGroups.K}
                        onChange={(groups) =>
                          setForm((current) => ({
                            ...current,
                            tcLengthGroups: {
                              ...current.tcLengthGroups,
                              K: groups,
                            },
                          }))
                        }
                      />
                    )}
                    {channelCountOrZero(form.tcSplit.E) > 0 && (
                      <LengthGroups
                        title="Type E TC"
                        groups={form.tcLengthGroups.E}
                        onChange={(groups) =>
                          setForm((current) => ({
                            ...current,
                            tcLengthGroups: {
                              ...current.tcLengthGroups,
                              E: groups,
                            },
                          }))
                        }
                      />
                    )}
                  </div>
                );
              }
              return (
                <div key={type.id}>
                  <LengthGroups
                    title={
                      type.id === "valve" ? "Valve field wiring" : type.label
                    }
                    groups={form.lengthGroups[type.id]}
                    onChange={(groups) =>
                      setForm((current) => ({
                        ...current,
                        lengthGroups: {
                          ...current.lengthGroups,
                          [type.id]: groups,
                        },
                      }))
                    }
                  />
                  {type.id === "valve" && (
                    <LengthGroups
                      title="Limit field wiring (Open, Close, Return) — groups add up to 32 per set"
                      groups={form.limitLengthGroups}
                      onChange={(groups) =>
                        setForm((current) => ({
                          ...current,
                          limitLengthGroups: groups,
                        }))
                      }
                    />
                  )}
                </div>
              );
            })}
            {ANALOG_TYPES.map((typeId) =>
              form.analogBanks[typeId].map((bank, index) => {
                if (!(channelCountOrZero(bank.count) > 0)) {
                  return null;
                }
                const config = analogConfig(bank.configId);
                return (
                  <LengthGroups
                    key={`${typeId}-len-${index}`}
                    title={`${config.label}`}
                    groups={bank.lengthGroups}
                    onChange={(groups) =>
                      setForm((current) => {
                        const next = cloneForm(current);
                        next.analogBanks[typeId][index].lengthGroups = groups;
                        return next;
                      })
                    }
                  />
                );
              })
            )}
            {channelCountOrZero(form.counts.valve) > 0 && (
              <div className="wire-counter-grid">
                <label>
                  Command harness length (in)
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={form.valveOptions.commandLengthIn}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        valveOptions: {
                          ...current.valveOptions,
                          commandLengthIn: event.target.value,
                        },
                      }))
                    }
                  />
                </label>
                <label>
                  Command feedback harness length (in)
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={form.valveOptions.feedbackLengthIn}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        valveOptions: {
                          ...current.valveOptions,
                          feedbackLengthIn: event.target.value,
                        },
                      }))
                    }
                  />
                </label>
                <label>
                  Limit harness length (in)
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={form.valveOptions.limitHarnessLengthIn}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        valveOptions: {
                          ...current.valveOptions,
                          limitHarnessLengthIn: event.target.value,
                        },
                      }))
                    }
                  />
                </label>
              </div>
            )}
          </section>
        )}

        {step === "boxes" && (
          <section className="wire-counter-panel">
            <h2>How many identical boxes?</h2>
            <label>
              Identical boxes
              <input
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={form.boxes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, boxes: event.target.value }))
                }
              />
            </label>
          </section>
        )}

        {step === "results" && (
          <ResultsScreen
            form={form}
            result={result}
            onJobName={(jobName) =>
              setForm((current) => ({ ...current, jobName }))
            }
            onNotes={(notes) => setForm((current) => ({ ...current, notes }))}
            onPrint={printCutList}
            onPrintChoice={(printChoice) =>
              setForm((current) => ({ ...current, printChoice }))
            }
          />
        )}

        <div className="wire-counter-actions">
          {step !== "counts" && (
            <button type="button" onClick={goBack}>
              Back
            </button>
          )}
          {step !== "results" && (
            <button type="button" onClick={goNext}>
              Next
            </button>
          )}
          <button type="button" onClick={startOver}>
            Start over
          </button>
        </div>
      </div>

      {result.valid && (
        <PrintCutList form={form} result={result} dateLabel={todayLabel()} />
      )}
    </div>
  );
};

function CountStepper({ value, step, onChange }) {
  const current = channelCountOrZero(value) || 0;
  return (
    <div className="wire-counter-stepper">
      <button
        type="button"
        onClick={() => onChange(String(Math.max(0, current - step)))}
      >
        −{step}
      </button>
      <input
        type="number"
        inputMode="numeric"
        min="0"
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        onClick={() => {
          const next =
            current % step === 0 ? current + step : Math.ceil(current / step) * step;
          onChange(String(next));
        }}
      >
        +{step}
      </button>
    </div>
  );
}

function LengthGroups({ title, groups, onChange }) {
  const updateGroup = (index, key, value) => {
    const next = groups.map((group, groupIndex) =>
      groupIndex === index ? { ...group, [key]: value } : group
    );
    onChange(next);
  };
  return (
    <div>
      <h3>{title}</h3>
      {groups.map((group, index) => (
        <div className="wire-counter-group" key={`${title}-${index}`}>
          <label>
            Channels in group {index + 1}
            <input
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              value={group.count}
              onChange={(event) => updateGroup(index, "count", event.target.value)}
            />
          </label>
          <label>
            Length (in)
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={group.lengthIn}
              onChange={(event) =>
                updateGroup(index, "lengthIn", event.target.value)
              }
            />
          </label>
          {groups.length > 1 && (
            <button
              type="button"
              onClick={() => onChange(groups.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          )}
        </div>
      ))}
      <div className="wire-counter-inline">
        <button
          type="button"
          onClick={() => onChange(groups.concat([{ count: "", lengthIn: "" }]))}
        >
          Add length group
        </button>
      </div>
    </div>
  );
}

function ResultsScreen({
  form,
  result,
  onJobName,
  onNotes,
  onPrint,
  onPrintChoice,
}) {
  if (!result.valid) {
    return (
      <section className="wire-counter-panel">
        <h2>Results</h2>
        <div className="wire-counter-error">
          {result.errors.map((error) => (
            <div key={error}>{error}</div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="wire-counter-panel">
      <h2>Results</h2>
      <p className="wire-counter-note">{POWER_LENGTH_RULE}</p>
      {result.quarterStrainPinNote && (
        <p className="wire-counter-note">{result.quarterStrainPinNote}</p>
      )}
      {result.assumedColors.length > 0 && (
        <p className="wire-counter-note">
          Assumed shared-wire colors: {result.assumedColors.join(", ")}. 9205
          differential AI+ and AI- colors are confirmed white and green.
        </p>
      )}
      <div className="wire-counter-grid">
        <label>
          Job or box name (optional)
          <input
            type="text"
            value={form.jobName}
            onChange={(event) => onJobName(event.target.value)}
          />
        </label>
        <label>
          Notes (optional)
          <textarea
            value={form.notes}
            onChange={(event) => onNotes(event.target.value)}
          />
        </label>
      </div>
      <div className="wire-counter-grid">
        <label>
          Print
          <select
            value={form.printChoice || "both"}
            onChange={(event) => onPrintChoice(event.target.value)}
          >
            <option value="both">Cut list and bundle list</option>
            <option value="cut">Cut list only</option>
            <option value="bundles">Bundle list only</option>
          </select>
        </label>
      </div>
      <div className="wire-counter-actions">
        <button type="button" onClick={onPrint}>
          Print / Save as PDF
        </button>
      </div>
      <p>
        Figures below show one box and all {result.boxes} identical box
        {result.boxes === 1 ? "" : "es"}.
      </p>
      <ResultTables result={result} />
    </section>
  );
}

function cutListWithSubtotals(result) {
  const rows = [];
  let currentLength = null;
  let subtotalBox = 0;
  let subtotalAll = 0;
  const flush = () => {
    if (currentLength == null) {
      return;
    }
    rows.push({
      subtotal: true,
      cutLengthIn: currentLength,
      quantityPerBox: subtotalBox,
      quantityAllBoxes: subtotalAll,
    });
  };
  result.cutList.forEach((row) => {
    if (currentLength != null && row.cutLengthIn !== currentLength) {
      flush();
      subtotalBox = 0;
      subtotalAll = 0;
    }
    currentLength = row.cutLengthIn;
    subtotalBox += row.quantityPerBox;
    subtotalAll += row.quantityAllBoxes;
    rows.push(row);
  });
  flush();
  return rows;
}

function CutListTable({ result, showDone }) {
  return (
    <div>
      <h3>Cut list</h3>
      <table>
        <thead>
          <tr>
            {showDone && <th className="wire-counter-done">Done</th>}
            <th>Color</th>
            <th>Cut length (in)</th>
            <th>Qty per box</th>
            <th>Qty all boxes</th>
          </tr>
        </thead>
        <tbody>
          {cutListWithSubtotals(result).map((row, index) =>
            row.subtotal ? (
              <tr key={`sub-${row.cutLengthIn}-${index}`}>
                {showDone && <td />}
                <td>Subtotal at {formatInches(row.cutLengthIn)} in</td>
                <td>{formatInches(row.cutLengthIn)}</td>
                <td>{row.quantityPerBox}</td>
                <td>{row.quantityAllBoxes}</td>
              </tr>
            ) : (
              <tr key={`${row.colorKey}-${row.cutLengthIn}`}>
                {showDone && (
                  <td className="wire-counter-done">
                    <span className="wire-counter-tick" />
                  </td>
                )}
                <td>{row.colorLabel}</td>
                <td>{formatInches(row.cutLengthIn)}</td>
                <td>{row.quantityPerBox}</td>
                <td>{row.quantityAllBoxes}</td>
              </tr>
            )
          )}
        </tbody>
      </table>
    </div>
  );
}

function BundleList({ bundles, showDone }) {
  return (
    <div>
      <h3>Bundle list</h3>
      {(bundles || []).map((bundle) => (
        <section className="wire-bundle" key={bundle.heading}>
          <h4>{bundle.heading}</h4>
          <p>
            {bundle.moduleLabel}
            {bundle.configuration ? `, ${bundle.configuration}` : ""}. Use:{" "}
            {bundle.use}. Connector: {bundle.connector}. Build{" "}
            {bundle.quantityAllBoxes} identical bundle
            {bundle.quantityAllBoxes === 1 ? "" : "s"} across all boxes (
            {bundle.quantityPerBox} per box).
          </p>
          {(bundle.notes || []).map((note) => (
            <p key={note}>{note}</p>
          ))}
          <table>
            <thead>
              <tr>
                {showDone && <th className="wire-counter-done">Done</th>}
                <th>{bundle.pinKind === "terminal" ? "Terminal" : "Pin"}</th>
                <th>Color</th>
                <th>Role</th>
                <th>Channel</th>
                <th>Cut length (in)</th>
              </tr>
            </thead>
            <tbody>
              {bundle.rows.map((item, index) => (
                <tr key={`${bundle.heading}-${item.pin}-${index}`}>
                  {showDone && (
                    <td className="wire-counter-done">
                      <span className="wire-counter-tick" />
                    </td>
                  )}
                  <td>
                    {item.pin}
                    {item.otherPin ? ` / ${item.otherPin}` : ""}
                    {item.confirmed ? "" : " (not confirmed)"}
                  </td>
                  <td>{item.colorLabel}</td>
                  <td>{item.role}</td>
                  <td>{item.channel || "—"}</td>
                  <td>{formatInches(item.cutLengthIn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>Wire count per bundle: {bundle.wireCount}</p>
        </section>
      ))}
    </div>
  );
}

function ResultTables({ result }) {
  return (
    <div>
      <h3>Total length per wire color</h3>
      <table>
        <thead>
          <tr>
            <th>Color</th>
            <th>Wires per box</th>
            <th>Length per box (ft)</th>
            <th>Wires all boxes</th>
            <th>Length all boxes (ft)</th>
          </tr>
        </thead>
        <tbody>
          {result.byColor.map((row) => (
            <tr key={row.colorKey}>
              <td>{row.colorLabel}</td>
              <td>{row.wireCountPerBox}</td>
              <td>{formatFeet(row.totalLengthPerBox)}</td>
              <td>{row.wireCountAllBoxes}</td>
              <td>{formatFeet(row.totalLengthAllBoxes)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <CutListTable result={result} showDone />
      <BundleList bundles={result.bundles} showDone />

      <h3>Modules needed</h3>
      <table>
        <thead>
          <tr>
            <th>Module</th>
            <th>Use</th>
            <th>Connector</th>
            <th>Channels per module</th>
            <th>Qty per box</th>
            <th>Total channels</th>
            <th>Qty all boxes</th>
          </tr>
        </thead>
        <tbody>
          {result.modulesNeeded.map((row) => (
            <tr key={`${row.moduleId}-${row.purpose}`}>
              <td>{row.moduleLabel}</td>
              <td>{row.purpose}</td>
              <td>{row.connector}</td>
              <td>{row.channelsEach}</td>
              <td>{row.quantityPerBox}</td>
              <td>{row.totalChannels}</td>
              <td>{row.quantityAllBoxes}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Breakdown by channel type and module</h3>
      {result.breakdown.map((item) => (
        <div key={`${item.channelType}-${item.moduleId}`}>
          <p>
            {item.channelTypeLabel}: {item.channelCount} channels on{" "}
            {item.moduleLabel}
            {item.configuration ? ` ${item.configuration}` : ""}. Modules needed
            per box: {item.modulesNeeded}.
            {item.tcSplit
              ? ` Type K: ${item.tcSplit.K}. Type E: ${item.tcSplit.E}.`
              : ""}
          </p>
          <p>
            Length groups:{" "}
            {item.groups
              .map((group) =>
                group.tcType
                  ? `Type ${group.tcType}: ${group.count} at ${group.lengthIn} in`
                  : `${group.count} at ${group.lengthIn} in`
              )
              .join("; ")}
          </p>
          {item.moduleSlots && (
            <p>
              Module fill:{" "}
              {item.moduleSlots
                .map(
                  (slot) =>
                    `Module ${slot.index} holds ${slot.channelCount} channels, shared wires at ${slot.longestIn} in`
                )
                .join("; ")}
            </p>
          )}
          {item.extras &&
            item.extras.map((extra) => (
              <p key={extra.name}>
                {extra.name}: {extra.modulesNeeded} module
                {extra.modulesNeeded === 1 ? "" : "s"} at {extra.lengthIn} in.
              </p>
            ))}
        </div>
      ))}
      <p>{result.rules.assignment}</p>
    </div>
  );
}

function PrintCutList({ form, result, dateLabel }) {
  const counts = CHANNEL_TYPES.filter(
    (type) => ANALOG_TYPES.indexOf(type.id) === -1
  ).map((type) => ({
    label: type.label,
    value: form.counts[type.id] === "" ? "0" : form.counts[type.id],
    module:
      Number(form.counts[type.id]) > 0
        ? WIRE_MODULES[form.modules[type.id]].label
        : "Skipped",
  }));
  return (
    <div
      className={`wire-counter-print print-${form.printChoice || "both"}`}
    >
      <h1>Wire cut list</h1>
      <p>Date: {dateLabel}</p>
      <p>Job or box name: {form.jobName || "—"}</p>
      <p>Notes: {form.notes || "—"}</p>
      <p>
        Identical boxes: {result.boxes}. Cut lengths are in inches. Color totals are in feet. Per-box and
        all-box quantities are both listed.
      </p>
      <h2>Inputs</h2>
      <table>
        <thead>
          <tr>
            <th>Channel type</th>
            <th>Count</th>
            <th>Module</th>
          </tr>
        </thead>
        <tbody>
          {counts.map((row) => (
            <tr key={row.label}>
              <td>{row.label}</td>
              <td>{row.value}</td>
              <td>{row.module}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {ANALOG_TYPES.map((typeId) =>
        (form.analogBanks[typeId] || []).map((bank, index) => {
          const config = analogConfig(bank.configId);
          const count = bank.count === "" ? "0" : bank.count;
          if (Number(count) === 0) {
            return null;
          }
          return (
            <p key={`print-analog-${typeId}-${index}`}>
              {config.moduleLabel} {config.configuration}: {count} channels.
            </p>
          );
        })
      )}
      {Number(form.counts.tc) > 0 && (
        <p>
          TC split: Type K {form.tcSplit.K || 0}, Type E {form.tcSplit.E || 0}.
        </p>
      )}
      {Number(form.counts.valve) > 0 && (
        <div>
          <p>
            Valve command harness: {form.valveOptions.commandLengthIn} in.
            Command feedback harness: {form.valveOptions.feedbackLengthIn} in.
            Limit harness: {form.valveOptions.limitHarnessLengthIn} in.
          </p>
          <p>
            Limit D-sub wiring: all 32 Open, Close, and Return channels on each
            set. Groups:{" "}
            {(form.limitLengthGroups || [])
              .map((group) => `${group.count} at ${group.lengthIn} in`)
              .join("; ")}
          </p>
        </div>
      )}
      <h3>Length groups</h3>
      <ul>
        {result.breakdown.map((item) => (
          <li key={`print-${item.channelType}`}>
            {item.channelTypeLabel}:{" "}
            {item.groups
              .map((group) =>
                group.tcType
                  ? `Type ${group.tcType} ${group.count} at ${group.lengthIn} in`
                  : `${group.count} at ${group.lengthIn} in`
              )
              .join("; ")}
          </li>
        ))}
      </ul>
      <p>{POWER_LENGTH_RULE}</p>
      {result.quarterStrainPinNote && <p>{result.quarterStrainPinNote}</p>}
      {result.assumedColors.length > 0 && (
        <p>
          Assumed shared-wire colors: {result.assumedColors.join(", ")}. 9205
          differential AI+ and AI- colors are confirmed white and green.
        </p>
      )}
      <p>{result.rules.assignment}</p>

      <h2>Total length per wire color</h2>
      <table>
        <thead>
          <tr>
            <th>Color</th>
            <th>Wires per box</th>
            <th>Length per box (ft)</th>
            <th>Wires all boxes</th>
            <th>Length all boxes (ft)</th>
          </tr>
        </thead>
        <tbody>
          {result.byColor.map((row) => (
            <tr key={`p-color-${row.colorKey}`}>
              <td>{row.colorLabel}</td>
              <td>{row.wireCountPerBox}</td>
              <td>{formatFeet(row.totalLengthPerBox)}</td>
              <td>{row.wireCountAllBoxes}</td>
              <td>{formatFeet(row.totalLengthAllBoxes)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="wire-counter-print-cut">
        <CutListTable result={result} showDone />
      </div>
      <div className="wire-counter-print-bundles">
        <BundleList bundles={result.bundles} showDone />
      </div>

      <h2>Modules needed</h2>
      <table>
        <thead>
          <tr>
            <th>Module</th>
            <th>Use</th>
            <th>Connector</th>
            <th>Channels per module</th>
            <th>Qty per box</th>
            <th>Total channels</th>
            <th>Qty all boxes</th>
          </tr>
        </thead>
        <tbody>
          {result.modulesNeeded.map((row) => (
            <tr key={`p-mod-${row.moduleId}-${row.purpose}`}>
              <td>{row.moduleLabel}</td>
              <td>{row.purpose}</td>
              <td>{row.connector}</td>
              <td>{row.channelsEach}</td>
              <td>{row.quantityPerBox}</td>
              <td>{row.totalChannels}</td>
              <td>{row.quantityAllBoxes}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Breakdown by channel type and module</h2>
      <table>
        <thead>
          <tr>
            <th>Channel type</th>
            <th>Module</th>
            <th>Configuration</th>
            <th>Channels</th>
            <th>Modules needed per box</th>
            <th>Modules needed all boxes</th>
          </tr>
        </thead>
        <tbody>
          {result.breakdown.map((item, index) => (
            <tr key={`p-br-${item.channelType}-${index}`}>
              <td>{item.channelTypeLabel}</td>
              <td>{item.moduleLabel}</td>
              <td>{item.configuration || "—"}</td>
              <td>{item.channelCount}</td>
              <td>{item.modulesNeeded}</td>
              <td>{item.modulesNeeded * result.boxes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default WireCounter;
