import { useCallback, useEffect, useState, type SubmitEvent } from 'react';
import SearchIcon from '@mui/icons-material/Search';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';

const DEBOUNCE_MS = 300;
const MAX_LENGTH = 100;

interface SearchFieldProps {
  /** The committed search text (from the URL). */
  value: string;
  onSearch: (query: string) => void;
}

/**
 * Search box that commits to the URL after a short pause (or on Enter), so typing does not
 * fire a request per keystroke. External changes (browser back, "Clear filters") replace the text.
 */
export function SearchField({ value, onSearch }: SearchFieldProps) {
  const [text, setText] = useState(value);
  const [committed, setCommitted] = useState(value);
  const [seenValue, setSeenValue] = useState(value);

  // Adopt a changed prop during render. A change we caused ourselves already equals `committed`.
  if (value !== seenValue) {
    setSeenValue(value);
    if (value !== committed) {
      setCommitted(value);
      setText(value);
    }
  }

  const commit = useCallback(
    (next: string) => {
      setCommitted(next);
      onSearch(next);
    },
    [onSearch],
  );

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === committed) return undefined;
    const timer = setTimeout(() => commit(trimmed), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, committed, commit]);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (trimmed !== committed) commit(trimmed);
  };

  return (
    <form role="search" onSubmit={handleSubmit}>
      <TextField
        type="search"
        label="Search you want to read here"
        placeholder="Search"
        size="small"
        fullWidth
        value={text}
        onChange={(event) => setText(event.target.value)}
        slotProps={{
          htmlInput: { maxLength: MAX_LENGTH },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton type="submit" edge="end" size="small" aria-label="Submit search">
                  <SearchIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />
    </form>
  );
}
