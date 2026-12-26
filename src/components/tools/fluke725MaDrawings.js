import React from "react";

const drawingStyle = {
  backgroundColor: "white",
  maxWidth: "100%",
  height: "auto",
  display: "block",
};

export const fluke725MaDrawings = [
  {
    id: "loopPower",
    src: "/instrumentation/fluke725_420_LoopPower.svg",
    alt: "Measure 4-20 mA transducer using Fluke 725 internal 24V loop power (bench test)",
    title:
      "Measure 4–20 mA Transducer using Fluke 725 internal 24V Loop Power (Bench Test)",
    note: "Bench-check a 2-wire transducer with the Fluke 725 supplying 24 V loop power. Top screen: Measure. Use the MEASURE LOOP and COM jacks.",
  },
  {
    id: "measureSeries",
    src: "/instrumentation/fluke725_420_MeasureSeries.svg",
    alt: "Measure 4-20 mA transducer in-series in an external 24V loop",
    title:
      "Measure 4–20 mA Transducer In-Series in an External 24V Loop",
    note: "Open the live loop and put the meter in series. Top screen: Measure mA. The external 24 V supply stays in the circuit.",
  },
  {
    id: "source",
    src: "/instrumentation/fluke725_420_Source.svg",
    alt: "Source 4-20 mA active into a passive DCS/PLC AI input",
    title: "Source 4–20 mA (Active into Passive DCS/PLC AI Input)",
    note: "Drive a passive analog input. Bottom screen: Source mA. Use the SOURCE/MEASURE mA+ and mA− jacks.",
  },
  {
    id: "simulate",
    src: "/instrumentation/fluke725_420_Simulate.svg",
    alt: "Simulate 2-wire 4-20 mA transducer in an external 24V loop",
    title: "Simulate 2-Wire 4–20 mA Transducer in an External 24V Loop",
    note: "Stand in for a loop-powered transmitter. Bottom screen: Source 2-Wire Sim. The DCS/PLC (or external supply) provides loop power.",
  },
];

const Fluke725MaDrawings = ({ ids, headingTag = "h3" }) => {
  const Heading = headingTag;
  const drawings = ids
    ? fluke725MaDrawings.filter((drawing) => ids.indexOf(drawing.id) !== -1)
    : fluke725MaDrawings;

  return (
    <div>
      {drawings.map((drawing) => (
        <div key={drawing.id}>
          <Heading>{drawing.title}</Heading>
          <p>{drawing.note}</p>
          <img
            style={drawingStyle}
            src={drawing.src}
            alt={drawing.alt}
          />
          <br />
        </div>
      ))}
    </div>
  );
};

export default Fluke725MaDrawings;
