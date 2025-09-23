import React, { useState } from "react";
import sources from "../data/media";
import SourcesBuilder from "./sourcesBuilder";

const AllSources = () => {
  //Manage Variables
  const [searchTerms, setSearchTerms] = useState([]);
  const [newSearchTerm, setNewSearchTerm] = useState("");

  // Function to handle search term changes
  const handleSearchTermChange = (e) => {
    setNewSearchTerm(e.target.value);
  };

  // Function to handle search term submission
  const handleSearchSubmit = () => {
    if (newSearchTerm.trim() !== "") {
      setSearchTerms([...searchTerms, newSearchTerm.trim().toLowerCase()]);
      setNewSearchTerm("");
    }
  };

  // Function to handle search term deletion
  const handleSearchTermDelete = (index) => {
    const updatedSearchTerms = [...searchTerms];
    updatedSearchTerms.splice(index, 1);
    setSearchTerms(updatedSearchTerms);
  };

  // Filter and sort the sources
  const filteredSources = sources.filter((item) =>
    searchTerms.every(
      (term) =>
        item.author.toLowerCase().includes(term) ||
        item.title.toLowerCase().includes(term) ||
        item.slug.toLowerCase().includes(term) ||
        item.tags.some((tag) => tag.toLowerCase().includes(term))
    )
  );
  const newList = filteredSources.map((item) => {
    return item.slug;
  });

  return (
    <div>
      <input
        type="text"
        placeholder="Search media sources"
        value={newSearchTerm}
        onChange={handleSearchTermChange}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            handleSearchSubmit();
          }
        }}
      />
      <button onClick={handleSearchSubmit}>Add Search Term</button>
      <div>
        <h4>Current Search Terms:</h4>
        {searchTerms.map((term, index) => (
          <div key={index}>
            {term}{" "}
            <button onClick={() => handleSearchTermDelete(index)}>
              Delete
            </button>
          </div>
        ))}
      </div>

      <SourcesBuilder workList={newList} />
    </div>
  );
};

export default AllSources;
