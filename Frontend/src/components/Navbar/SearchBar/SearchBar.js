import React, { useState, useEffect, useRef, useMemo } from "react";
import axios from "axios";
import Fuse from "fuse.js";
import {
  Container,
  Input,
  SuggestionsBox,
  SuggestionItem,
  SearchIcon,
  ClearIcon,
  InputWrapper
} from "./SearchBarStyle";

const REACT_APP_API_BASE_URL = process.env.REACT_APP_API_BASE_URL;

const SearchBar = ({
  loading,
  setLoading,
  placeholder = "Search Projects...",
  setSearchProject,
  openSearchBar,
  setOpenSearchBar
}) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [projects, setProjects] = useState([]);
  const [manuallyClosed, setManuallyClosed] = useState(false); // Track manual close

  const searchRef = useRef(null);
  const employeeId = 88;

  // Fetch projects
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await axios.get(
          `${REACT_APP_API_BASE_URL}/searchProjects/employee/${employeeId}`
        );
        if (response.status === 200) {
          setProjects(response.data.projects || []);
        }
      } catch (error) {
        console.error("Error fetching projects", error);
      }
    };

    fetchProjects();
    const interval = setInterval(fetchProjects, 3000);

    return () => clearInterval(interval);
  }, []);

  // Prepare data for Fuse
  const filteredData = useMemo(() => {
    return projects.map((project) => ({
      projectName: project.projectName,
      projectSalesOrder: project.projectSalesOrder
    }));
  }, [projects]);

  const fuse = useMemo(() => {
    return new Fuse(filteredData, {
      keys: ["projectName", "projectSalesOrder"],
      threshold: 0.3
    });
  }, [filteredData]);

  // Search effect
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setOpenSearchBar(false);
      setManuallyClosed(false); // reset manual close when input cleared
      return;
    }

    const output = fuse.search(query).map((r) => r.item);
    setResults(output);

    if (!manuallyClosed) {
      setOpenSearchBar(output.length > 0);
    }
  }, [query, fuse, manuallyClosed, setOpenSearchBar]);

  // Close suggestions on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setOpenSearchBar(false);
        setManuallyClosed(true);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [setOpenSearchBar]);

  // Input handlers
  const handleInputChange = (e) => {
    setQuery(e.target.value);
    setManuallyClosed(false); // allow suggestions to open again
  };

  const handleSuggestionClick = (item) => {
    setQuery(item.projectName);
    setOpenSearchBar(false);
    setSearchProject(item.projectName);
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setSearchProject(query);
    setOpenSearchBar(false);
    setManuallyClosed(false);

  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      setOpenSearchBar(false);
      setSearchProject(query);
      if (results.length > 0) {
        setQuery(results[0].projectName);
      }
      setLoading(true);
    }
    if (e.key === "Escape") {
      setOpenSearchBar(false);
      setManuallyClosed(true);
      setSearchProject(query);
    
    }
  };

  return (
    <Container ref={searchRef}>
      <InputWrapper>
        <SearchIcon />
        <Input
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyPress}
          placeholder={placeholder}
          hasValue={query.length > 0}
        />
        {query && <ClearIcon onClick={handleClear} />}
      </InputWrapper>

      {openSearchBar && results.length > 0 && (
        <SuggestionsBox>
          {results.map((item) => (
            <SuggestionItem
              key={item.projectSalesOrder}
              onClick={() => handleSuggestionClick(item)}
            >
              {item.projectName}
            </SuggestionItem>
          ))}
        </SuggestionsBox>
      )}
    </Container>
  );
};

export default SearchBar;
