import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import type { BookFilterOptions, Format } from '@/api/types';
import { SearchField } from '@/features/catalogue/SearchField';
import { DEFAULT_SORT, type CatalogueFilters, type ParamPatch } from '@/features/catalogue/catalogueParams';
import { buildPriceBuckets, findBucket } from '@/features/catalogue/priceBuckets';
import { formatBookFormat } from '@/utils/format';

const CUSTOM_PRICE = 'custom';

interface CatalogueToolbarProps {
  filters: CatalogueFilters;
  /** Filter options from GET /books/filters; the selects are disabled until they arrive. */
  options: BookFilterOptions | undefined;
  onChange: (patch: ParamPatch) => void;
  onSearch: (query: string) => void;
}

interface FilterSelectProps {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
  children: React.ReactNode;
}

function FilterSelect({ label, value, disabled, onChange, children }: FilterSelectProps) {
  return (
    <TextField
      select
      size="small"
      label={label}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
    >
      {children}
    </TextField>
  );
}

/** Search, Language, Format, Price Range and Sort by (slide 04). All values live in the URL. */
export function CatalogueToolbar({ filters, options, onChange, onSearch }: CatalogueToolbarProps) {
  const disabled = !options;
  const buckets = options ? buildPriceBuckets(options.priceRange) : [];
  const hasPrice = filters.minPrice !== undefined || filters.maxPrice !== undefined;
  const bucket = findBucket(buckets, filters.minPrice, filters.maxPrice);
  const priceValue = bucket ? bucket.id : hasPrice ? CUSTOM_PRICE : '';

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        mb: 3,
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: '2fr repeat(4, minmax(0, 1fr))' },
      }}
    >
      <Box sx={{ gridColumn: { sm: '1 / -1', lg: 'auto' } }}>
        <SearchField value={filters.q} onSearch={onSearch} />
      </Box>

      <FilterSelect
        label="Language"
        value={filters.language}
        disabled={disabled}
        onChange={(language) => onChange({ language })}
      >
        <MenuItem value="">All</MenuItem>
        {/* A language from a hand-edited URL stays visible so the select is never blank. */}
        {filters.language && !options?.languages.includes(filters.language) && (
          <MenuItem value={filters.language}>{filters.language}</MenuItem>
        )}
        {options?.languages.map((language) => (
          <MenuItem key={language} value={language}>
            {language}
          </MenuItem>
        ))}
      </FilterSelect>

      <FilterSelect
        label="Format (Paperback, eBook etc)"
        value={filters.format}
        disabled={disabled}
        onChange={(format) => onChange({ format: format as Format | '' })}
      >
        <MenuItem value="">All</MenuItem>
        {/* While the options load, the format from the URL is shown so the select is never out of range. */}
        {(options?.formats ?? (filters.format ? [filters.format] : [])).map((format) => (
          <MenuItem key={format} value={format}>
            {formatBookFormat(format)}
          </MenuItem>
        ))}
      </FilterSelect>

      <FilterSelect
        label="Price Range"
        value={priceValue}
        disabled={disabled}
        onChange={(id) => {
          const chosen = buckets.find((candidate) => candidate.id === id);
          onChange({
            minPrice: chosen?.min !== undefined ? String(chosen.min) : undefined,
            maxPrice: chosen?.max !== undefined ? String(chosen.max) : undefined,
          });
        }}
      >
        <MenuItem value="">All</MenuItem>
        {priceValue === CUSTOM_PRICE && <MenuItem value={CUSTOM_PRICE}>Custom range</MenuItem>}
        {buckets.map((candidate) => (
          <MenuItem key={candidate.id} value={candidate.id}>
            {candidate.label}
          </MenuItem>
        ))}
      </FilterSelect>

      <FilterSelect
        label="Sort by"
        value={options?.sorts.some((sort) => sort.id === filters.sort) ? filters.sort : DEFAULT_SORT}
        disabled={disabled}
        onChange={(sort) => onChange({ sort })}
      >
        {(options?.sorts ?? [{ id: DEFAULT_SORT, label: 'Relevance' }]).map((sort) => (
          <MenuItem key={sort.id} value={sort.id}>
            {sort.label}
          </MenuItem>
        ))}
      </FilterSelect>
    </Box>
  );
}
