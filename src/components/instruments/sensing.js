import React from "react";
import Accelerometers from "./dumb/accels.js";
import Anemometer from "./dumb/anemometer.js";
import Coriolis from "./smart/coriolis.js";
import CT from "./dumb/ct.js";
import Flame from "./dumb/flame.js";
import Flow from "./dumb/flowMeter.js";
import Gas from "./smart/gas.js";
import Level from "./smart/level.js";
import Limit from "./dumb/limit.js";
import LoadCell from "./dumb/loadCell.js";
import LoadPin from "./dumb/loadPin.js";
import LVDT from "./dumb/lvdt.js";
import Mics from "./dumb/mics.js";
import Philtec from "./dumb/philtec.js";
import Potentiometer from "./dumb/pot.js";
import Pressure from "./dumb/pressure.js";
import Prox from "./dumb/prox.js";
import Strain from "./dumb/strain.js";
import Temperature from "./dumb/temperature.js";
import ButtonMaker from "../../utilities/buttonMaker.js";

const Sensing = () => {
  const items = [
    { name: "Accelerometers", slug: "accels", component: <Accelerometers /> },
    { name: "Anemometer", slug: "anemometer", component: <Anemometer /> },
    { name: "Coriolis", slug: "coriolis", component: <Coriolis /> },
    { name: "CT", slug: "ct", component: <CT /> },
    { name: "Flame Detectors", slug: "flame", component: <Flame /> },
    { name: "Flow Meter", slug: "flow", component: <Flow /> },
    { name: "Gas Sensors", slug: "gas", component: <Gas /> },
    { name: "Level Transmitters", slug: "level", component: <Level /> },
    { name: "Limits", slug: "limits", component: <Limit /> },
    { name: "Load Cell", slug: "lc", component: <LoadCell /> },
    { name: "Load Pin", slug: "lp", component: <LoadPin /> },
    { name: "LVDT", slug: "lvdt", component: <LVDT /> },
    { name: "Microphones", slug: "microphones", component: <Mics /> },
    { name: "Philtec", slug: "philtec", component: <Philtec /> },
    { name: "Potentiometer", slug: "pot", component: <Potentiometer /> },
    { name: "Pressure", slug: "pressure", component: <Pressure /> },
    { name: "Proximity", slug: "prox", component: <Prox /> },
    { name: "Strain Gauge", slug: "sg", component: <Strain /> },
    { name: "Temperature", slug: "tempFeedback", component: <Temperature /> },
  ];
  return (
    <div>
      <ul>
        <ButtonMaker buttons={items} />
      </ul>
    </div>
  );
};
export default Sensing;
