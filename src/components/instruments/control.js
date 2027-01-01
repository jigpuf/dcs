import React from "react";
import Er5k from "./smart/er5k.js";
import Heaters from "./smart/heaters.js";
import Nd9 from "./smart/nd9.js";
import Tugger from "./smart/tugger.js";
import V200 from "./dumb/v200.js";
import Valves from "./dumb/valves.js";
import ButtonMaker from "../../utilities/buttonMaker.js";
import Placeholder from "../../utilities/placeholder.js";

const Control = () => {
  const items = [
    { name: "ER5K", slug: "er5k", component: <Er5k /> },
    { name: "Heaters", slug: "heaters", component: <Heaters /> },
    { name: "ND9", slug: "nd9", component: <Nd9 /> },
    { name: "Throttle Valves", slug: "", component: <Placeholder /> },
    { name: "Tugger", slug: "tugger", component: <Tugger /> },
    { name: "V200", slug: "v200", component: <V200 /> },
    { name: "Valves", slug: "valves", component: <Valves /> },
  ];
  return (
    <div>
      <ul>
        <ButtonMaker buttons={items} />
      </ul>
    </div>
  );
};
export default Control;
