import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FaSearch, FaPlus, FaTimes, FaSpinner } from 'react-icons/fa';

function SearchableDropdown({
  fetchFn,
  value,
  onChange,
  placeholder = 'Search...',
  getOptionLabel,
  getOptionValue = (item) => item.id,
  createNew = false,
  onCreateNew,
  disabled = false,
  className = '',
}) {
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState('');
  const containerRef = useRef(null);
  const debounceRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch options when query changes (with debounce)
  const fetchOptions = useCallback(async (searchTerm) => {
    setLoading(true);
    try {
      const res = await fetchFn(searchTerm || undefined);
      const result = res.data;
      setOptions(Array.isArray(result) ? result : result.data || []);
    } catch (error) {
      console.error('Failed to fetch options:', error);
      setOptions([]);
    } finally {
      setLoading(false);
    }
  }, [fetchFn]);

  useEffect(() => {
    if (showDropdown) {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        fetchOptions(query);
      }, 300);
    }
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, showDropdown, fetchOptions]);

  // Fetch initial label for the current value
  useEffect(() => {
    if (value && !showDropdown) {
      fetchOptions('');
    }
  }, [value]);

  // Update selected label when options change
  useEffect(() => {
    if (value && options.length > 0) {
      const match = options.find(opt => getOptionValue(opt) === value);
      setSelectedLabel(match ? getOptionLabel(match) : '');
    }
  }, [value, options, getOptionLabel, getOptionValue]);

  const handleSelect = (option) => {
    onChange(getOptionValue(option));
    setSelectedLabel(getOptionLabel(option));
    setQuery('');
    setShowDropdown(false);
  };

  const handleClear = () => {
    onChange(null);
    setSelectedLabel('');
    setQuery('');
  };

  const handleCreateNew = () => {
    if (onCreateNew && query.trim()) {
      onCreateNew(query.trim());
      setQuery('');
      setShowDropdown(false);
    }
  };

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* Input */}
      <div className="relative">
        <FaSearch className="absolute left-3 top-3 text-gray-400" />
        <input
          type="text"
          value={showDropdown ? query : selectedLabel}
          onChange={(e) => {
            setQuery(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          placeholder={selectedLabel || placeholder}
          disabled={disabled}
          className="w-full pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
        />
        {selectedLabel && !disabled && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
          >
            <FaTimes />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center py-3 text-gray-500">
              <FaSpinner className="animate-spin mr-2" />
              Searching...
            </div>
          )}

          {!loading && options.length === 0 && !createNew && (
            <div className="py-3 text-center text-gray-500">No results found</div>
          )}

          {!loading && options.map((option) => (
            <div
              key={getOptionValue(option)}
              onClick={() => handleSelect(option)}
              className={`px-4 py-2 cursor-pointer hover:bg-blue-50 border-b border-gray-100 last:border-0 ${value === getOptionValue(option) ? 'bg-blue-50' : ''
                }`}
            >
              <p className="font-medium text-sm">{getOptionLabel(option)}</p>
              {option.email && (
                <p className="text-xs text-gray-500">{option.email}</p>
              )}
              {option.sku && (
                <p className="text-xs text-gray-500 inline-block whitespace-nowrap">{option.sku}</p>
              )}
            </div>
          ))}

          {/* Create New Option */}
          {createNew && query.trim() && !loading && (
            <div
              onClick={handleCreateNew}
              className="px-4 py-2 cursor-pointer hover:bg-green-50 flex items-center text-green-600 font-medium text-sm"
            >
              <FaPlus className="mr-2" /> Create "{query}"
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SearchableDropdown;
