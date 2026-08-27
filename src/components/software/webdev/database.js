import React from "react";
import Placeholder from "../../../utilities/placeholder";
import ButtonMaker from "../../../utilities/buttonMaker";
import Supabase from "./databases/supabase";

const Database = () => {
  const items = [
    { name: "Supabase", slug: "Supabase", component: <Supabase /> },
  ];
  return (
    <div>
      <h1>Database Options</h1>
      <ButtonMaker buttons={items} />
    </div>
  );
};

export default Database;
