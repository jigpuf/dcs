import React, { useEffect, useMemo, useRef, useState } from "react";
import trainingData from "../data/trainingMatrix.json";
import "./training/training.css";

const PDF_HREF = process.env.PUBLIC_URL + trainingData.meta.pdf;

const Html = ({ html, className }) => {
  if (!html) return null;
  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

const flattenTopics = (areas) => {
  const list = [];
  areas.forEach((area) => {
    area.topics.forEach((topic) => {
      list.push({ ...topic, areaId: area.id, areaTitle: area.title });
      (topic.subtopics || []).forEach((sub) => {
        list.push({
          ...sub,
          areaId: area.id,
          areaTitle: area.title,
          parentId: topic.id,
        });
      });
    });
  });
  return list;
};

const stripHtml = (html) =>
  (html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-zA-Z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const topicSearchText = (topic) => {
  const bits = [
    topic.id,
    topic.title,
    topic.level,
    topic.areaTitle,
    ...(topic.sections || []).map((s) => s.heading + " " + stripHtml(s.html)),
    ...(topic.questions || []).map((q) => q.q + " " + q.a),
    ...(topic.tasks || []).map((t) => t.id + " " + t.text),
    ...(topic.tools || []).map((t) => t.name + " " + t.criteria),
    ...(topic.videos || []).map((v) => v.title + " " + v.channel),
    ...(topic.refs || []).map((r) => r.title + " " + r.source),
  ];
  return bits.join(" ").toLowerCase();
};

const levelMatches = (topicLevel, filter) => {
  if (filter === "all") return true;
  return (topicLevel || "").toLowerCase().indexOf(filter.toLowerCase()) !== -1;
};

const Training = () => {
  const areas = trainingData.areas;
  const allTopics = useMemo(() => flattenTopics(areas), [areas]);
  const topicById = useMemo(() => {
    const map = {};
    allTopics.forEach((t) => {
      map[t.id] = t;
    });
    return map;
  }, [allTopics]);

  const [view, setView] = useState("howto");
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState("");
  const [areaFilter, setAreaFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [coreOnly, setCoreOnly] = useState(false);
  const [openAnswers, setOpenAnswers] = useState({});
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const navRef = useRef(null);
  const skipFilterReset = useRef(true);

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allTopics.filter((topic) => {
      if (areaFilter !== "all" && topic.areaId !== areaFilter) return false;
      if (!levelMatches(topic.level, levelFilter)) return false;
      if (coreOnly && !topic.core) return false;
      if (q && topicSearchText(topic).indexOf(q) === -1) return false;
      return true;
    });
  }, [allTopics, query, areaFilter, levelFilter, coreOnly]);

  const searching =
    query.trim() !== "" ||
    areaFilter !== "all" ||
    levelFilter !== "all" ||
    coreOnly;

  useEffect(() => {
    if (skipFilterReset.current) {
      skipFilterReset.current = false;
      return;
    }
    setSelectedId(null);
    setView((current) => (current === "topic" ? "howto" : current));
  }, [query, areaFilter, levelFilter, coreOnly]);

  useEffect(() => {
    if (!navRef.current) return;
    const active = navRef.current.querySelector("button.active");
    if (active && active.scrollIntoView) {
      active.scrollIntoView({ block: "nearest" });
    }
  }, [view, selectedId, navOpen]);

  const openTopic = (id) => {
    setSelectedId(id);
    setView("topic");
    setOpenAnswers({});
    setShowAllAnswers(false);
    setNavOpen(false);
  };

  const openView = (next) => {
    setView(next);
    setSelectedId(null);
    setNavOpen(false);
  };

  const toggleAnswer = (key) => {
    setOpenAnswers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selected = selectedId ? topicById[selectedId] : null;
  const selectedArea = selected
    ? areas.find((a) => a.id === selected.areaId)
    : view.indexOf("area-") === 0
    ? areas.find((a) => a.id === view.slice(5))
    : null;

  return (
    <div className="training">
      <header className="training-header">
        <div className="training-header-text">
          <p className="training-kicker">Training Matrix &amp; Curriculum</p>
          <h1>{trainingData.meta.title}</h1>
          <p className="training-meta">
            {trainingData.meta.versionLabel} · {trainingData.meta.dateLong} ·{" "}
            {trainingData.meta.appliesTo}
          </p>
          <p className="training-note">{trainingData.meta.note}</p>
        </div>
        <div className="training-pdf">
          <a
            className="training-btn"
            href={PDF_HREF}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open PDF
          </a>
          <a className="training-btn training-btn-secondary" href={PDF_HREF} download>
            Download PDF
          </a>
        </div>
      </header>

      <div className="training-toolbar">
        <label className="training-search">
          <span>Search</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Topic, task, question, tool, video…"
          />
        </label>
        <label>
          <span>Area</span>
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
          >
            <option value="all">All areas</option>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.id} {area.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Level</span>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
          >
            <option value="all">All levels</option>
            <option value="Basic">Basic</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </label>
        <label className="training-check">
          <input
            type="checkbox"
            checked={coreOnly}
            onChange={(e) => setCoreOnly(e.target.checked)}
          />
          Core topics only
        </label>
        <button
          type="button"
          className="training-nav-toggle"
          onClick={() => setNavOpen((v) => !v)}
        >
          {navOpen ? "Hide contents" : "Contents"}
        </button>
      </div>

      <div className="training-layout">
        <nav
          ref={navRef}
          className={"training-nav" + (navOpen ? " open" : "")}
        >
          <button
            type="button"
            className={!searching && view === "howto" ? "active" : ""}
            onClick={() => openView("howto")}
          >
            How to Use
          </button>
          <button
            type="button"
            className={!searching && view === "summary" ? "active" : ""}
            onClick={() => openView("summary")}
          >
            Summary Matrix
          </button>
          {areas.map((area) => (
            <div key={area.id} className="training-nav-area">
              <button
                type="button"
                className={
                  !searching && view === "area-" + area.id ? "active" : ""
                }
                onClick={() => openView("area-" + area.id)}
              >
                {area.id} {area.title}
              </button>
              <ul>
                {area.topics.map((topic) => (
                  <li key={topic.id}>
                    <button
                      type="button"
                      className={selectedId === topic.id ? "active" : ""}
                      onClick={() => openTopic(topic.id)}
                    >
                      {topic.id} {topic.title}
                      {topic.core ? " ★" : ""}
                    </button>
                    {(topic.subtopics || []).map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        className={
                          "training-nav-sub" +
                          (selectedId === sub.id ? " active" : "")
                        }
                        onClick={() => openTopic(sub.id)}
                      >
                        {sub.id} {sub.title}
                      </button>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <button
            type="button"
            className={!searching && view === "appa" ? "active" : ""}
            onClick={() => openView("appa")}
          >
            Appendix A · Answers
          </button>
          <button
            type="button"
            className={!searching && view === "appb" ? "active" : ""}
            onClick={() => openView("appb")}
          >
            Appendix B · Tables
          </button>
          <button
            type="button"
            className={!searching && view === "appc" ? "active" : ""}
            onClick={() => openView("appc")}
          >
            Appendix C · Videos
          </button>
          <button
            type="button"
            className={!searching && view === "appd" ? "active" : ""}
            onClick={() => openView("appd")}
          >
            Appendix D · References
          </button>
        </nav>

        <div className="training-main">
          {searching && view !== "topic" ? (
            <SearchResults
              topics={filteredTopics}
              query={query}
              onOpen={openTopic}
            />
          ) : null}

          {!searching && view === "howto" && (
            <section>
              <h2>How to Use This Matrix</h2>
              <RevisionHistory rows={trainingData.revisionHistory} />
              <Html html={trainingData.howtoHtml} className="training-prose" />
            </section>
          )}

          {!searching && view === "summary" && (
            <SummaryMatrix areas={areas} onOpen={openTopic} />
          )}

          {!searching && selectedArea && view.indexOf("area-") === 0 && (
            <AreaView
              area={selectedArea}
              topics={filteredTopics.filter((t) => t.areaId === selectedArea.id)}
              onOpen={openTopic}
            />
          )}

          {view === "topic" && selected && (
            <TopicView
              topic={selected}
              parent={selected.parentId ? topicById[selected.parentId] : null}
              showAllAnswers={showAllAnswers}
              openAnswers={openAnswers}
              onToggleAnswer={toggleAnswer}
              onToggleAll={() => {
                setShowAllAnswers((v) => {
                  if (v) setOpenAnswers({});
                  return !v;
                });
              }}
              onOpen={openTopic}
            />
          )}

          {!searching && view === "appa" && (
            <AnswerKey topics={allTopics} onOpen={openTopic} />
          )}
          {!searching && view === "appb" && (
            <section>
              <Html
                html={trainingData.appendixTablesHtml}
                className="training-prose"
              />
            </section>
          )}
          {!searching && view === "appc" && (
            <VideoIndex topics={allTopics} onOpen={openTopic} />
          )}
          {!searching && view === "appd" && (
            <RefIndex topics={allTopics} onOpen={openTopic} />
          )}
        </div>
      </div>
    </div>
  );
};

const RevisionHistory = ({ rows }) => (
  <div className="training-rev">
    <h3>Revision History</h3>
    <div className="training-table-wrap">
    <table className="training-table">
      <thead>
        <tr>
          <th>Version</th>
          <th>Date</th>
          <th>Author</th>
          <th>Description of changes</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.version}>
            <td>{row.version}</td>
            <td>{row.date}</td>
            <td>{row.author}</td>
            <td>{row.description}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  </div>
);

const SearchResults = ({ topics, query, onOpen }) => (
  <section>
    <h2>
      {topics.length} matching topic{topics.length === 1 ? "" : "s"}
      {query.trim() ? " for “" + query.trim() + "”" : ""}
    </h2>
    {topics.length === 0 ? (
      <p>No topics match the current search and filters.</p>
    ) : (
      <ul className="training-result-list">
        {topics.map((topic) => (
          <li key={topic.id}>
            <button type="button" onClick={() => onOpen(topic.id)}>
              <strong>
                {topic.id} {topic.title}
              </strong>
              <span>
                Area {topic.areaId} · {topic.level || "Level n/a"}
                {topic.core ? " · Core" : ""}
                {topic.kind === "sub" ? " · Subtopic" : ""}
              </span>
            </button>
          </li>
        ))}
      </ul>
    )}
  </section>
);

const AreaView = ({ area, topics, onOpen }) => (
  <section>
    <p className="training-kicker">Section {area.id}</p>
    <h2>{area.title}</h2>
    <Html html={area.introHtml} className="training-prose" />
    <ul className="training-topic-cards">
      {area.topics.map((topic) => (
        <li key={topic.id}>
          <button type="button" onClick={() => onOpen(topic.id)}>
            <span className="training-card-id">{topic.id}</span>
            <span className="training-card-title">{topic.title}</span>
            <span className="training-badges">
              {topic.level ? <span>{topic.level}</span> : null}
              {topic.core ? <span className="core">Core</span> : null}
              <span>{topic.rev ? "Rev " + topic.rev : "Rev 0.1"}</span>
            </span>
          </button>
          {(topic.subtopics || []).length > 0 && (
            <ul>
              {topic.subtopics.map((sub) => (
                <li key={sub.id}>
                  <button type="button" onClick={() => onOpen(sub.id)}>
                    {sub.id} {sub.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
    {topics.length === 0 ? <p>No topics in this area match the filters.</p> : null}
  </section>
);

const SummaryMatrix = ({ areas, onOpen }) => (
  <section>
    <h2>Summary Training Matrix</h2>
    <p className="training-note">
      One row per trackable topic. Levels: 1 Aware, 2 Can do with supervision, 3
      Can do independently, 4 Can train others. ★ marks a core topic for this
      shop.
    </p>
    <div className="training-table-wrap">
      <table className="training-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Topic</th>
            <th>Rev</th>
            <th>Level</th>
            <th>Core</th>
          </tr>
        </thead>
        <tbody>
          {areas.map((area) => (
            <React.Fragment key={area.id}>
              <tr className="training-area-row">
                <td colSpan="5">
                  Section {area.id} — {area.title}
                </td>
              </tr>
              {area.topics.map((topic) => (
                <React.Fragment key={topic.id}>
                  <tr>
                    <td>{topic.id}</td>
                    <td>
                      <button
                        type="button"
                        className="training-linkish"
                        onClick={() => onOpen(topic.id)}
                      >
                        {topic.title}
                      </button>
                    </td>
                    <td>0.1</td>
                    <td>{topic.level}</td>
                    <td>{topic.core ? "★" : ""}</td>
                  </tr>
                  {(topic.subtopics || []).map((sub) => (
                    <tr key={sub.id} className="training-sub-row">
                      <td>{sub.id}</td>
                      <td>
                        <button
                          type="button"
                          className="training-linkish"
                          onClick={() => onOpen(sub.id)}
                        >
                          {sub.title}
                        </button>
                      </td>
                      <td>0.1</td>
                      <td>{sub.level}</td>
                      <td>{sub.core ? "★" : ""}</td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);

const TopicView = ({
  topic,
  parent,
  showAllAnswers,
  openAnswers,
  onToggleAnswer,
  onToggleAll,
  onOpen,
}) => (
  <article className="training-topic">
    <p className="training-kicker">
      Area {topic.areaId} · {topic.areaTitle}
      {parent ? " · " + parent.id + " " + parent.title : ""}
    </p>
    <h2>
      {topic.id} {topic.title}
    </h2>
    <div className="training-badges">
      <span>ID {topic.id}</span>
      <span>Rev {topic.rev || "0.1"}</span>
      {topic.level ? <span>{topic.level}</span> : null}
      {topic.core ? <span className="core">Core for this shop</span> : null}
      {topic.kind === "sub" ? <span>Subtopic</span> : null}
    </div>

    {(topic.blocks || []).map((block, idx) => {
      if (block.type === "content") {
        return (
          <section key={idx} className="training-block">
            {block.heading ? <h3>{block.heading}</h3> : null}
            <Html html={block.html} className="training-prose" />
          </section>
        );
      }
      if (block.type === "questions") {
        return (
          <section key={idx} className="training-block">
            <div className="training-block-head">
              <h3>{block.heading || "Questions"}</h3>
              <button
                type="button"
                className="training-btn"
                onClick={onToggleAll}
              >
                {showAllAnswers ? "Hide all answers" : "Show all answers"}
              </button>
            </div>
            <ol className="training-questions">
              {(topic.questions || []).map((item, qIdx) => {
                const key = topic.id + "-q" + qIdx;
                const open = showAllAnswers || openAnswers[key];
                return (
                  <li key={key}>
                    <Html html={item.qHtml} className="training-q" />
                    <button
                      type="button"
                      className="training-answer-toggle"
                      onClick={() => onToggleAnswer(key)}
                    >
                      {open ? "Hide answer" : "Show answer"}
                    </button>
                    {open ? (
                      <Html html={item.aHtml} className="training-answer" />
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      }
      if (block.type === "tasks") {
        return (
          <section key={idx} className="training-block">
            <h3>{block.heading || "Tasks"}</h3>
            <div className="training-table-wrap">
              <table className="training-table">
                <thead>
                  <tr>
                    <th>Task ID</th>
                    <th>Task (hands-on, observed)</th>
                    <th>Target</th>
                  </tr>
                </thead>
                <tbody>
                  {(topic.tasks || []).map((task) => (
                    <tr key={task.id}>
                      <td>{task.id}</td>
                      <td>
                        <Html html={task.html} />
                      </td>
                      <td>{task.target}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      }
      if (block.type === "tools") {
        return (
          <section key={idx} className="training-block">
            <h3>{block.heading || "Tool sign-off"}</h3>
            <div className="training-table-wrap">
              <table className="training-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Tool / equipment</th>
                    <th>Passing result</th>
                  </tr>
                </thead>
                <tbody>
                  {(topic.tools || []).map((tool) => (
                    <tr key={tool.id}>
                      <td>{tool.id}</td>
                      <td>
                        <Html html={tool.nameHtml} />
                      </td>
                      <td>
                        <Html html={tool.criteriaHtml} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      }
      return null;
    })}

    {(topic.subtopics || []).length > 0 && (
      <section className="training-block">
        <h3>Subtopics</h3>
        <ul className="training-result-list">
          {topic.subtopics.map((sub) => (
            <li key={sub.id}>
              <button type="button" onClick={() => onOpen(sub.id)}>
                <strong>
                  {sub.id} {sub.title}
                </strong>
                <span>{sub.level}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    )}

    <div className="training-media">
      <section>
        <h3>Recommended Videos</h3>
        {(topic.videos || []).length === 0 ? (
          <p className="training-empty">No verified video yet.</p>
        ) : (
          <ul>
            {topic.videos.map((video) => (
              <li key={video.url}>
                <a href={video.url} target="_blank" rel="noopener noreferrer">
                  {video.title}
                </a>
                {video.channel ? (
                  <span className="training-channel"> ({video.channel})</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h3>Reference Charts</h3>
        {(topic.refs || []).length === 0 ? (
          <p className="training-empty">No reference chart linked yet.</p>
        ) : (
          <ul>
            {topic.refs.map((ref) => (
              <li key={ref.url}>
                <a href={ref.url} target="_blank" rel="noopener noreferrer">
                  {ref.title}
                </a>
                {ref.source ? (
                  <span className="training-channel"> ({ref.source})</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  </article>
);

const AnswerKey = ({ topics, onOpen }) => (
  <section>
    <h2>Appendix A — Answer Key</h2>
    <p className="training-note">
      Trainer use. Answers are general; confirm against shop documents where
      marked.
    </p>
    {topics
      .filter((t) => (t.questions || []).length > 0)
      .map((topic) => (
        <div key={topic.id} className="training-block">
          <h3>
            <button
              type="button"
              className="training-linkish"
              onClick={() => onOpen(topic.id)}
            >
              {topic.id} {topic.title}
            </button>
          </h3>
          <ol>
            {topic.questions.map((item, idx) => (
              <li key={idx}>
                <Html html={item.qHtml} className="training-q" />
                <Html html={item.aHtml} className="training-answer" />
              </li>
            ))}
          </ol>
        </div>
      ))}
  </section>
);

const VideoIndex = ({ topics, onOpen }) => (
  <section>
    <h2>Appendix C — Video Index</h2>
    <p className="training-note">
      Videos are supplementary; they do not replace shop procedures or hands-on
      sign-off.
    </p>
    <div className="training-table-wrap">
      <table className="training-table">
        <thead>
          <tr>
            <th>Topic</th>
            <th>Video</th>
            <th>Channel</th>
          </tr>
        </thead>
        <tbody>
          {topics
            .filter((t) => t.kind === "topic")
            .map((topic) => {
              const vids = topic.videos || [];
              if (vids.length === 0) {
                return (
                  <tr key={topic.id}>
                    <td>
                      <button
                        type="button"
                        className="training-linkish"
                        onClick={() => onOpen(topic.id)}
                      >
                        {topic.id}
                      </button>
                    </td>
                    <td colSpan="2">
                      <em>No verified video yet</em>
                    </td>
                  </tr>
                );
              }
              return vids.map((video, idx) => (
                <tr key={topic.id + video.url}>
                  {idx === 0 ? (
                    <td rowSpan={vids.length}>
                      <button
                        type="button"
                        className="training-linkish"
                        onClick={() => onOpen(topic.id)}
                      >
                        {topic.id}
                      </button>
                    </td>
                  ) : null}
                  <td>
                    <a
                      href={video.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {video.title}
                    </a>
                  </td>
                  <td>{video.channel}</td>
                </tr>
              ));
            })}
        </tbody>
      </table>
    </div>
  </section>
);

const RefIndex = ({ topics, onOpen }) => (
  <section>
    <h2>Appendix D — Reference Charts &amp; Tables Index</h2>
    <p className="training-note">
      Third-party charts are convenience references. Verify against the current
      code, specification, or manufacturer data before use.
    </p>
    <div className="training-table-wrap">
      <table className="training-table">
        <thead>
          <tr>
            <th>Topic</th>
            <th>Reference</th>
            <th>Source</th>
          </tr>
        </thead>
        <tbody>
          {topics.map((topic) =>
            (topic.refs || []).map((ref) => (
              <tr key={topic.id + ref.url}>
                <td>
                  <button
                    type="button"
                    className="training-linkish"
                    onClick={() => onOpen(topic.id)}
                  >
                    {topic.id}
                  </button>
                </td>
                <td>
                  <a href={ref.url} target="_blank" rel="noopener noreferrer">
                    {ref.title}
                  </a>
                </td>
                <td>{ref.source}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </section>
);

export default Training;
