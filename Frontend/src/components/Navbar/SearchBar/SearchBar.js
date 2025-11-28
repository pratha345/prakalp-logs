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

const SearchBar = ({ placeholder = "Search Projects...", setSearchProject }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const searchRef = useRef(null);
  const [projects, setProjects] = useState([]);

  const employeeId = 88;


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

    // Fetch once immediately on mount
    fetchProjects();

    // Fetch every 10 seconds
    const interval = setInterval(() => {
      fetchProjects();
    }, 20000); // 10000ms = 10 sec

    // Cleanup interval on unmount
    return () => clearInterval(interval);
  }, []);



  // Use useMemo to optimize filtered data calculation
  const filteredData = useMemo(() => {
    const result = projects?.map(project => ({
      projectName: project.projectName,
      projectSalesOrder: project.projectSalesOrder
    })) || [];





    return result;
  }, [projects]);
  // Use useMemo for Fuse instance to prevent recreation on every render
  const fuse = useMemo(() => {
    return new Fuse(filteredData, {
      keys: ["projectName", "projectSalesOrder"],
      threshold: 0.3,
    });
  }, [filteredData]); // Recreate only when filteredData changes

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    const output = fuse.search(query).map((r) => r.item);
    setResults(output);
    setIsOpen(output.length > 0);
  }, [query, fuse]); // Add fuse to dependencies

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleInputChange = (e) => {
    setQuery(e.target.value);
  };

  const handleSuggestionClick = (item) => {
    setQuery(item.projectName);
    setIsOpen(false);

    setSearchProject(item.projectName);


  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setIsOpen(false);

  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      setIsOpen(false); // Close suggestion box

      setSearchProject(query);
      if (results.length > 0) {
        setQuery(results[0].projectName);
      }

    }

    // Close suggestions on Escape key
    if (e.key === 'Escape') {
      setIsOpen(false);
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
        {query && (
          <ClearIcon onClick={handleClear} />
        )}
      </InputWrapper>

      {isOpen && (
        <SuggestionsBox>
          {results.map((item, index) => (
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