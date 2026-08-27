import React from "react";
import ButtonMaker from "../../../utilities/buttonMaker.js";
import Placeholder from "../../../utilities/placeholder.js";

const Mongo = () => {
  const setupSupabase = [
    {
      part: "Create a Supabase project",
      steps: [
        "Go to the Supabase website and sign in.",
        "Click <em>New project</em>",
        "Choose a project name, a database region, and confirm creation.",
        "Hit Create new Project",
      ],
      notes: [
        "Organization: burger eaters",
        "project name: burger recipes",
        "A password will be provided",
        "region, North and South America",
        "Security: for beginning secure database, choose Enable Data API and Enable automatic RLS",
      ],
    },
    {
      part: "Open the Database / Table Editor",
      steps: [
        "From your project dashboard, open <strong>Table Editor</strong>(often under <em>Database</em>",
      ],
      notes: ["Its in the left column of icons"],
    },
    {
      part: "Create a table",
      steps: [
        "Example",
        "In Table Editor, click <strong>New table</strong>.",
        "Enter a table name (e.g., <code>profiles</code>).",
        "Add columns (e.g., <code>id</code>, <code>email</code>,<code>created_at</code>), set data types, and choose nullability.",
        "Optionally set <strong>Primary key</strong> (Supabase commonly uses UUID <code>id</code> patterns).",
        "Click <strong>Save</strong>.",
      ],
      notes: [""],
    },
    { part: "", steps: [""], notes: [""] },
    { part: "", steps: [""], notes: [""] },
    { part: "", steps: [""], notes: [""] },
  ];
  const renderSetupSupabase = setupSupabase.map((item) => {
    const steps = item.steps.map((step) => {
      return <li>{step}</li>;
    });
    const notes = item.notes.map((note) => {
      return <li>{note}</li>;
    });
    return (
      <tr>
        <td>{item.part}</td>
        <td>
          <ol>{steps}</ol>
        </td>
        <td>
          <ol>{notes}</ol>
        </td>
      </tr>
    );
  });
  return (
    <div>
      <details>
        <summary>Mongo</summary>
        <a
          href="https://appdividend.com/2018/11/11/react-crud-example-mern-stack-tutorial/"
          target="_blank"
        >
          Mongo Tutorial
        </a>
      </details>

      <h2>Supabase</h2>
      <table>
        <tr>
          <th>Part</th>
          <th>Steps</th>
          <th>Notes</th>
        </tr>
        {renderSetupSupabase}
      </table>
      <ol>
        <li>
          <strong>Run SQL (if you prefer)</strong>:
          <ul>
            <li>
              Use the SQL editor (often under <em>SQL Editor</em>).
            </li>
            <li>Paste queries and run them to create/modify tables.</li>
          </ul>
          <p>
            <strong>Example SQL</strong>:
          </p>
          <pre>
            <code>
              create table if not exists public.profiles ( id uuid primary key
              default gen_random_uuid(), email text unique not null, created_at
              timestamptz default now() );
            </code>
          </pre>
        </li>

        <li>
          <strong>Configure Row Level Security (RLS)</strong> (important):
          <ul>
            <li>
              In many Supabase setups, RLS is enabled to secure data access.
            </li>
            <li>
              When you want users to read/write only allowed rows, create
              policies for your table.
            </li>
            <li>
              If you’re unsure, start by enabling/disabling RLS based on your
              app’s needs and test carefully.
            </li>
          </ul>
        </li>

        <li>
          <strong>Get your connection details (for app code)</strong>:
          <ul>
            <li>
              Go to <strong>Project Settings</strong> &rarr;{" "}
              <strong>Database</strong>.
            </li>
            <li>
              Copy the <strong>Connection String</strong> (or environment
              variables) for your environment.
            </li>
            <li>
              In your app, use Supabase client libraries or a Postgres driver
              with those credentials.
            </li>
          </ul>
        </li>

        <li>
          <strong>Test from your application</strong> (or using Supabase
          client):
          <ul>
            <li>
              Insert/query data to confirm your table + policies work as
              expected.
            </li>
          </ul>
        </li>
      </ol>

      <h2>Useful tips</h2>
      <ul>
        <li>
          <strong>
            Name your tables under the <code>public</code> schema
          </strong>{" "}
          unless you know you need another schema.
        </li>
        <li>
          <strong>Use UUID primary keys</strong> for multi-tenant/app-friendly
          patterns.
        </li>
        <li>
          <strong>Double-check RLS policies</strong> if your app can’t see rows
          you expect.
        </li>
      </ul>

      <h2>Want it tailored?</h2>
      <p>
        Tell me what you’re building (e.g., “user accounts + posts”, or
        “inventory app”), and whether you want to use the Supabase client or
        direct SQL—then I’ll draft a specific table schema + example policies.
      </p>
    </div>
  );
};

export default Mongo;
