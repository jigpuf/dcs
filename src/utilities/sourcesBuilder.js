import React, { useState } from "react";
import sources from "../data/media";
import VideoBuilder from "./videoBuilder"; // Ensure this import points to your Video component

// props <SourcesBuilder workList={["nameOfSlugOnMedia",]}

const SourcesBuilder = (props) => {
  const [videoURL, setVideoURL] = useState(null);
  const [videoName, setVideoName] = useState(""); // State to hold the video name

  const newList = sources.filter((source) =>
    props.workList.includes(source.slug)
  );

  const rows = newList.map((item) => {
    return (
      <tr key={item.slug}>
        <td>{item.author}</td>
        <td>
          {item.title}
          <hr />
          <details>
            <summary>slug</summary>
            {item.slug}
          </details>
        </td>
        <td>
          <details>
            <summary>Description</summary>
            <br />
            {item.description}
          </details>
        </td>
        <td>
          <details>
            <summary>Links</summary>
            <ul>
              {item.videoEmbedURL && (
                <li>
                  <button
                    onClick={() => {
                      setVideoURL(item.videoEmbedURL);
                      setVideoName(item.slug); // Set the video name when the button is clicked
                    }}
                  >
                    Player
                  </button>
                </li>
              )}
              {item.videoURL && (
                <li>
                  <a
                    href={item.videoURL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Video
                  </a>
                </li>
              )}
              {item.audioURL && (
                <li>
                  <a
                    href={item.audioURL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Audio
                  </a>
                </li>
              )}
              {item.textURL && (
                <li>
                  <a
                    href={item.textURL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Text
                  </a>
                </li>
              )}
              {item.website && (
                <li>
                  <a
                    href={item.website}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Website
                  </a>
                </li>
              )}
            </ul>
          </details>
        </td>
        <td>{item.tags.join(", ")}</td>
      </tr>
    );
  });

  return (
    <div>
      {videoURL && (
        <>
          <VideoBuilder embed={videoURL} />
          <h3>{videoName}</h3>
        </>
      )}
      <table>
        <thead>
          <tr>
            <th>Author</th>
            <th>Title</th>
            <th>Description</th>
            <th>Sources</th>
            <th>Subjects</th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
};

export default SourcesBuilder;
