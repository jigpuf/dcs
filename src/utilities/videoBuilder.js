import React from "react";

const VideoBuilder = (props) => {
  return (
    <div>
      {props.embed && (
        <iframe
          width="60%"
          height="400"
          src={props.embed}
          title="YouTube video player"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerpolicy="strict-origin-when-cross-origin"
          allowfullscreen
        ></iframe>
      )}
      <h2>{props.name}</h2>
    </div>
  );
};

export default VideoBuilder;
