import styled, { css, keyframes } from "styled-components";

// Animations
const fadeIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

const slideDown = keyframes`
  from {
    opacity: 0;
    max-height: 0;
  }
  to {
    opacity: 1;
    max-height: 200px;
  }
`;

// Styled Components
export const Container = styled.div`
  width: 20%;
  max-width: 400px;
  position: relative;
`;

export const InputWrapper = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`;

export const Input = styled.input`
  width: 100%;
  border: 1.5px solid #e1e5e9;
  padding: 4px;
  padding-right: ${props => props.loading ? '40px' : '16px'};
  font-size: 14px;
  outline: none;
  background-color: white;
  transition: all 0.2s ease-in-out;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);

  &::placeholder {
    color: #8c9ba5;
  }

  &:focus {
    border-color: #007bff;
    box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1);
    background-color: #fafbfc;
  }

  ${props => props.hasSuggestions && `
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
    border-bottom-color: transparent;
  `}
`;

export const LoadingSpinner = styled.div`
  position: absolute;
  right: 12px;
  width: 16px;
  height: 16px;
  border: 2px solid #e1e5e9;
  border-top: 2px solid #007bff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;

export const ClearButton = styled.button`
  position: absolute;
  right: 12px;
  background: none;
  border: none;
  color: #8c9ba5;
  cursor: pointer;
  padding: 4px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;

  &:hover {
    background-color: #f2f4f7;
    color: #5a6872;
  }

  &:active {
    transform: scale(0.95);
  }
`;

export const SuggestionsBox = styled.div`
  position: absolute;
  width: 100%;
  background: white;
  border: 1.5px solid #007bff;
  border-top: none;
  border-radius: 0 0 8px 8px;
  z-index: 1000;
  max-height: 200px;
  overflow-y: auto;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  animation: ${slideDown} 0.2s ease-out;

  /* Scrollbar styling */
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 0 0 8px 0;
  }

  &::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 3px;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: #a8a8a8;
  }
`;

export const SuggestionItem = styled.div`
  padding: 12px 16px;
  cursor: pointer;
  font-size: 14px;
  text-align: left;
  border-bottom: 1px solid #f0f0f0;
  transition: all 0.15s ease;
  display: flex;
  align-items: center;
  gap: 8px;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: #f8f9fa;
    transform: translateX(2px);
  }

  ${props => props.highlighted && css`
    background: #007bff;
    color: white;
  `}

  ${props => props.selected && css`
    background: #e3f2fd;
    color: #007bff;
    font-weight: 500;
  `}
`;

export const SuggestionIcon = styled.span`
  color: #8c9ba5;
  font-size: 16px;
  display: flex;
  align-items: center;

  ${SuggestionItem}:hover & {
    color: currentColor;
  }

  ${props => props.highlighted && css`
    color: currentColor;
  `}
`;

export const NoResults = styled.div`
  padding: 16px;
  text-align: center;
  color: #8c9ba5;
  font-size: 14px;
  font-style: italic;
`;

export const SearchIcon = styled.span`
  position: absolute;
  right: 12px;
  width: 20px;
  height: 20px;
  color: #666;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &::before {
    content: "🔍";
    font-size: 20px;
    font-weight: bold;
  }

  &:hover {
    color: #333;
  }
`;




export const ClearIcon = styled.div`
  position: absolute;
  right: 12px;
  width: 20px;
  height: 20px;
  color: #666;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &::before {
    content: "×";
    font-size: 20px;
    font-weight: bold;
  }

  &:hover {
    color: #333;
  }
`;