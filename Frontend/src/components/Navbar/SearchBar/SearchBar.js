import React, { useState, useEffect, useRef, useMemo } from "react";
import axios from "axios";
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
  const [manuallyClosed, setManuallyClosed] = useState(false);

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

  // Prepare deduplicated data
  const uniqueProjects = useMemo(() => {
    const seen = new Set();
    return projects.filter(project => {
      // Create unique key combining name and sales order
      const key = `${project.projectName.toLowerCase()}-${project.projectSalesOrder}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }, [projects]);

  // Custom 100% accurate search function
  const searchProjects = useMemo(() => {
    return (searchQuery) => {
      if (!searchQuery.trim()) return [];

      const normalizedQuery = searchQuery.toLowerCase().trim();
      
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
        
        // Check if query matches word boundaries
        const wordBoundaryRegex = new RegExp(`\\b${normalizedQuery}`, 'i');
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

      // Combine results in priority order
      return [...exactMatches, ...startsWithMatches, ...containsMatches].slice(0, 10);
    };
  }, [uniqueProjects]);

  // Search effect
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setOpenSearchBar(false);
      setManuallyClosed(false);
      return;
    }

    const searchResults = searchProjects(query);
    setResults(searchResults);

    if (!manuallyClosed) {
      setOpenSearchBar(searchResults.length > 0);
    }
  }, [query, searchProjects, manuallyClosed, setOpenSearchBar]);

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
    setManuallyClosed(false);
  };

  const handleSuggestionClick = (item) => {
    setQuery(item.projectName);
    setOpenSearchBar(false);
    setSearchProject(item.projectName);
    setManuallyClosed(true);
    setLoading(true);
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setSearchProject("");
    setOpenSearchBar(false);
    setManuallyClosed(false);
    setLoading(true);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      setOpenSearchBar(false);
      setManuallyClosed(true);
      
      if (results.length > 0) {
        const selectedProject = results[0].projectName;
        setQuery(selectedProject);
        setSearchProject(selectedProject);
      } else {
        setSearchProject(query);
      }
      setLoading(true);
    }
    if (e.key === "Escape") {
      setOpenSearchBar(false);
      setManuallyClosed(true);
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
          {results.map((item, index) => (
            <SuggestionItem
              key={`${item.projectSalesOrder}-${index}`}
              onClick={() => handleSuggestionClick(item)}
            >
              <div style={{ fontWeight: 600, marginBottom: '2px' }}>
                {item.projectName}
              </div>
              <div style={{ fontSize: '0.85em', color: '#666' }}>
                SO: {item.projectSalesOrder}
              </div>
            </SuggestionItem>
          ))}
        </SuggestionsBox>
      )}
    </Container>
  );
};

export default SearchBar;