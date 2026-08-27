import React from "react";

const Supabase = () => {
  ///////////////////Account Setup
  const accountSetup = [
    {
      step: "Go to Supabase Website",
      details: [
        <a href="https://supabase.com/" target="_blank">
          Supabase Website
        </a>,
      ],
      picture:
        "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTimqU7_eGmUArCGAb8xvAgDP55MlMQoMMy4UkhFC8DVg&s=10",
    },
    {
      step: "Set up new account to get to dashboard",
      details: [
        "Click Start your project/start for free",
        "Sign in using github is best option",
        "Accept terms and you will go to a new dashboard",
      ],
      picture: "",
    },
    {
      step: "Create Org",
      details: [
        "On the first time in, an org will be created usually with your name.",
        "The account is the account for the org that is being created",
        "If the org is under a free account, only free projects can enter under the org",
        "Don't allow other administrators unless you really want it because the administrators  projects are limited by the free account tier.",
      ],
      picture: "",
    },
    {
      step: "Free account limits",
      details: [
        "Free accounts only allow 2 active projects",
        "500 MB per project allowed",
        "1 GB file storage",
        "Largest file 50 MB",
        "If you need more projects, then you can create another free org to avoid paying for an account",
      ],
      picture: "",
    },
  ];
  ///////////////////////////////////Project setup
  const createProject = [
    {
      step: "Create New Project",
      details: [
        "Click Create project",
        "Choose free organization",
        "Create password",
        "Click create new project",
      ],
      picture: "",
    },
    {
      step: "Get URL",
      details: [
        "After a bit there will be a URL that pops up.  Copy that eg. https://xxxxxxxxxxxxxxxxxxxx.supabase.co",
        "Enable Data API -> Yes",
        "Automatically expose new tables -> No(Safer more control)",
        "Enable automatic RLS -> Yes(Security best practice)",
      ],
      picture: "",
    },
    {
      step: "Get API keys that you will use",
      details: [
        "Go to Project Settings-> API",
        "You should already have the URL",
        "anon / public key — safe to use in the browser only if Row Level Security is on.",
        "service_role key — full admin access. Never put this in frontend code, Git, or client env vars.",
      ],
      picture: "",
    },
    {
      step: "Create Database Table",
      details: [
        "Open Table editor",
        "Name the new table",
        "Add columns to the table that represent attributes of each item. Each column will have a name and eaach row will have an id column to give it a unique identity",
        "Each column will need a name and a data type, and possible settings on how the data will act ",
        "Leave Realtime turned off for simple projects",
        "Save the table",
      ],
      picture: "",
    },
  ];
  ////////////////Setting up React
  const reactSetup = [
    {
      step: "Get library in app",
      details: [
        "In terminal navigate to the root folder of the React project (the folder that contains package.json).",
        "npm install @supabase/supabase-js",
      ],
      picture: "",
    },
    {
      step: "Create .env file",
      details: [
        "In the project root, created a file named .env",
        "REACT_APP_SUPABASE_URL=https://your-project-id.supabase.co",
        "REACT_APP_SUPABASE_ANON_KEY=your-long-anon-key-here",
      ],
      picture: "",
    },
    {
      step: "Create Supabase Client",
      details: [""],
      picture: "",
    },
    {
      step: "Set up Permissions",
      details: [""],
      picture: "",
    },
    {
      step: "Create policies",
      details: [""],
      picture: "",
    },
  ];
  //////////////////////////////////Coding React for Database
  const databaseCoding = [
    {
      step: "Placeholder",
      details: ["placeholder"],
      picture: "",
    },
  ];
  ///////////////////////////////////Render tables
  const render = (section) => {
    return section.map((item, index) => {
      const details = item.details.map((detail, i) => (
        <li key={i}>{detail}</li>
      ));

      return (
        <tr key={index}>
          <td>{item.step}</td>
          <td>
            <ol>{details}</ol>
          </td>
          <td>
            {item.picture ? <img src={item.picture} alt={item.step} /> : null}
          </td>
        </tr>
      );
    });
  };

  return (
    <div>
      <h1>Supabase</h1>
      <h3>Description</h3>
      <details>
        <table>
          <tr>
            <td>
              Supabase is a hosting service for databases that works well with
              react and has a free tier that will handle a lot of the basic
              level database uses
            </td>
          </tr>
        </table>
      </details>

      <h3>Setting up account on Supabase</h3>
      <details>
        <table>
          <tr>
            <th>Step</th>
            <th>details</th>
            <th>Picture</th>
          </tr>
          {render(accountSetup)}
        </table>
      </details>
      <h3>Setting up project/table</h3>
      <details>
        <table>
          <tr>
            <th>Step</th>
            <th>details</th>
            <th>Picture</th>
          </tr>
          {render(createProject)}
        </table>
      </details>
      <h3>Set up the react app to handle Supabase</h3>
      <details>
        <table>
          <tr>
            <th>Step</th>
            <th>details</th>
            <th>Picture</th>
          </tr>
          {render(reactSetup)}
        </table>
      </details>
      <h3>React code</h3>

      <details>
        <table>
          <tr>
            <th>Step</th>
            <th>details</th>
            <th>Picture</th>
          </tr>
          {render(databaseCoding)}
        </table>
      </details>
    </div>
  );
};

export default Supabase;
