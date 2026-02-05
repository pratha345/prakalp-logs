import React, { useState, useEffect, useRef, useMemo } from "react";
import axios from "axios";
import {
  Container,
  Input,
  SuggestionsBox,
  SuggestionItem,
  InputWrapper
} from "./SearchBarStyle";

import { Clear } from "@mui/icons-material";
import { Search } from "@mui/icons-material";

import { useDispatch, useSelector } from "react-redux";
import { setSearchProjectName } from "../../../services/redux/taskOverviewSlice";


const REACT_APP_API_BASE_URL = process.env.REACT_APP_API_BASE_URL;
const SearchBar = ({
  loading,
  setLoading,
  placeholder = "Search Projects...",
  setSearchProject,
  openSearchBar,
  setOpenSearchBar
}) => {
  const dispatch = useDispatch();
  const [results, setResults] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [isSearching, setIsSearching] = useState(false);

  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const employeeId = 88;

  const searchProjectName = useSelector((state) => state.task_overview.searchProjectName);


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
    const interval = setInterval(fetchProjects, 30000); // Reduced from 3s to 30s

    return () => clearInterval(interval);
  }, []);

  // Prepare deduplicated data
  const uniqueProjects = useMemo(() => {
    const seen = new Set();
    return projects.filter(project => {
      const key = `${project.projectName.toLowerCase()}-${project.projectSalesOrder}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }, [projects]);

  // Custom search function with debounce
  const searchProjects = useMemo(() => {
    return (searchQuery) => {
      if (!searchQuery?.trim()) return [];

      const normalizedQuery = searchQuery?.toLowerCase()?.trim();

      // Exact match first
      const exactMatches = uniqueProjects.filter(project =>
        project.projectName.toLowerCase() === normalizedQuery ||
        project.projectSalesOrder.toLowerCase() === normalizedQuery
      );

      // Starts with match
      const startsWithMatches = uniqueProjects.filter(project =>
        (project.projectName.toLowerCase().startsWith(normalizedQuery) ||
          project.projectSalesOrder.toLowerCase().startsWith(normalizedQuery)) &&
        !exactMatches.includes(project)
      );

      // Contains match (word boundary preferred)
      const containsMatches = uniqueProjects.filter(project => {
        const projectNameLower = project.projectName.toLowerCase();
        const salesOrderLower = project.projectSalesOrder.toLowerCase();

        const wordBoundaryRegex = new RegExp(`\\b${normalizedQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
        const matchesWordBoundary =
          wordBoundaryRegex.test(project.projectName) ||
          wordBoundaryRegex.test(project.projectSalesOrder);

        const matchesContains =
          projectNameLower.includes(normalizedQuery) ||
          salesOrderLower.includes(normalizedQuery);

        return (matchesWordBoundary || matchesContains) &&
          !exactMatches.includes(project) &&
          !startsWithMatches.includes(project);
      });

      return [...exactMatches, ...startsWithMatches, ...containsMatches].slice(0, 10);
    };
  }, [uniqueProjects]);

  // Debounced search effect
  useEffect(() => {
    if (!searchProjectName?.trim()) {
      setResults([]);
      setOpenSearchBar(false);
      setSelectedIndex(-1);
      return;
    }

    setIsSearching(true);
    const debounceTimer = setTimeout(() => {
      const searchResults = searchProjects(searchProjectName);
      setResults(searchResults);
      setOpenSearchBar(searchResults.length > 0);
      setSelectedIndex(-1);
      setIsSearching(false);
    }, 150); // Debounce delay

    return () => clearTimeout(debounceTimer);
  }, [searchProjectName, searchProjects, setOpenSearchBar]);

  // Close suggestions on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setOpenSearchBar(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [setOpenSearchBar]);

  // Input handlers
  const handleInputChange = (e) => {
    dispatch(setSearchProjectName(e.target.value))
  };

  const handleSearch = () => {

    setOpenSearchBar(false);
    setSearchProject(searchProjectName);
    setSelectedIndex(-1);

  };

  const handleSuggestionClick = (item) => {
    dispatch(setSearchProjectName(item.projectName))

    setOpenSearchBar(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  const handleClear = () => {
    dispatch(setSearchProjectName(""))

    setResults([]);
    setSearchProject("");
    setOpenSearchBar(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyPress = (e) => {
    // Backspace - Clear results when input is empty
    if (e.key === "Backspace" && !searchProjectName?.trim()) {
      e.preventDefault();
      handleClear();
      return;
    }

    // Arrow Down
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex(prev =>
        prev < results.length - 1 ? prev + 1 : prev
      );
    }

    // Arrow Up
    else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
    }

    // Enter - Trigger search
    else if (e.key === "Enter") {
      console.log("Enter key pressed")
      e.preventDefault();

      if (selectedIndex >= 0 && results[selectedIndex]) {
        // Select the highlighted suggestion
        const selectedProject = results[selectedIndex];
        dispatch(setSearchProjectName(selectedProject.projectName));
        setOpenSearchBar(false);
        setSelectedIndex(-1);

        // Trigger search with selected project
        setSearchProject(selectedProject.projectName);
      } else if (results.length > 0) {
        // Select first result if available
        dispatch(setSearchProjectName(results[0].projectName));
        setOpenSearchBar(false);
        setSelectedIndex(-1);

        // Trigger search with first project
        setSearchProject(results[0].projectName);
      } else if (searchProjectName?.trim()) {
        // Trigger search with current input
        handleSearch();
      }
    }

    // Escape
    else if (e.key === "Escape") {
      setOpenSearchBar(false);
      inputRef.current?.blur();
    }
  };

  const handleInputFocus = () => {
    if (searchProjectName?.trim() && results.length > 0) {
      setOpenSearchBar(true);
    }
  };

  return (
    <Container ref={searchRef}>
      <InputWrapper>
        <Input
          ref={inputRef}
          value={searchProjectName}
          onChange={handleInputChange}
          onKeyDown={handleKeyPress}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          hasValue={searchProjectName?.length > 0}
          aria-label="Search projects"
          aria-autocomplete="list"
          aria-controls="search-suggestions"
          aria-expanded={openSearchBar}
        />
        {searchProjectName && (
          <>
            <Search
              onClick={handleSearch}
              style={{
                cursor: 'pointer',
                color: '#1976d2',
                fontSize: '24px',
                padding: '4px',
                borderRadius: '4px',
                transition: 'all 0.2s ease',
                marginRight: '6px',
                marginLeft: "8px"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#e3f2fd';
                e.currentTarget.style.transform = 'scale(1.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.transform = 'scale(1)';
              }}
              aria-label="Execute search"
              titleAccess="Search"
            />
            <Clear
              onClick={handleClear}
              style={{
                cursor: 'pointer',
                color: '#666',
                fontSize: '24px',
                padding: '4px',
                borderRadius: '4px',
                transition: 'all 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#ffebee';
                e.currentTarget.style.color = '#d32f2f';
                e.currentTarget.style.transform = 'scale(1.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = '#666';
                e.currentTarget.style.transform = 'scale(1)';
              }}
              aria-label="Clear search"
              titleAccess="Clear"
            />
          </>
        )}
      </InputWrapper>

      {openSearchBar && (
        <SuggestionsBox id="search-suggestions" role="listbox">
          {isSearching ? (
            <SuggestionItem style={{ color: '#999', fontStyle: 'italic' }}>
              Searching...
            </SuggestionItem>
          ) : results.length > 0 ? (
            results.map((item, index) => (
              <SuggestionItem
                key={`${item.projectSalesOrder}-${index}`}
                onClick={() => handleSuggestionClick(item)}
                role="option"
                aria-selected={selectedIndex === index}
                style={{
                  backgroundColor: selectedIndex === index ? '#f0f0f0' : 'transparent',
                  cursor: 'pointer'
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: '2px' }}>
                  {item.projectName}
                </div>
                <div style={{ fontSize: '0.85em', color: '#666' }}>
                  SO: {item.projectSalesOrder}
                </div>
              </SuggestionItem>
            ))
          ) : (
            <SuggestionItem style={{ color: '#999', fontStyle: 'italic' }}>
              No results found
            </SuggestionItem>
          )}
        </SuggestionsBox>
      )}
    </Container>
  );
};

export default SearchBar;