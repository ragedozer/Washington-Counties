import { useState } from 'react';
import { Button, Section } from './controls';
import { useAppState, useDispatch } from '../state/store';
import { isSelected, selectableFips } from '../state/selection';
import { ALL_FIPS, countyInfo } from '../data/counties';

export function SelectionSection() {
  const { selection } = useAppState();
  const dispatch = useDispatch();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const all = selectableFips();
  const selected = ALL_FIPS.filter((f) => isSelected(selection, f));

  const q = query.trim().toLowerCase();
  const matches = q
    ? ALL_FIPS.filter((f) => {
        const name = countyInfo(f)!.name.toLowerCase();
        return name.startsWith(q) || name.split(/\s+/).some((w) => w.startsWith(q)) || f.endsWith(q);
      })
    : [];
  const activeIdx = Math.min(active, Math.max(0, matches.length - 1));

  return (
    <Section title="Selection" aside={<span className="count">{selected.length} / {all.length}</span>}>
      <div className="btn-row">
        <Button onClick={() => dispatch({ type: 'selectAll', fips: all })}>Select all</Button>
        <Button onClick={() => dispatch({ type: 'clear' })} disabled={!selected.length}>
          Clear
        </Button>
        <Button onClick={() => dispatch({ type: 'invert', fips: all })}>Invert</Button>
      </div>
      <span className="text-field">
        <input
          type="search"
          placeholder="Find county…  (Enter toggles)"
          value={query}
          spellCheck={false}
          aria-label="Search counties"
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setActive(Math.max(0, Math.min(matches.length - 1, activeIdx + (e.key === 'ArrowDown' ? 1 : -1))));
            } else if (e.key === 'Enter' && matches.length) {
              dispatch({ type: 'toggle', fips: matches[activeIdx] });
            } else if (e.key === 'Escape') {
              setQuery('');
            }
          }}
        />
      </span>
      {q && (
        <div className="search-results" role="listbox" aria-label="Matching counties">
          {matches.length ? (
            matches.map((f, i) => (
              <button
                key={f}
                type="button"
                role="option"
                aria-selected={isSelected(selection, f)}
                className={`search-item ${isSelected(selection, f) ? 'on' : ''} ${i === activeIdx ? 'active' : ''}`}
                onClick={() => dispatch({ type: 'toggle', fips: f })}
                onMouseEnter={() => setActive(i)}
              >
                {countyInfo(f)!.name}
              </button>
            ))
          ) : (
            <p className="hint">No county matches “{query.trim()}”.</p>
          )}
        </div>
      )}
      {selected.length ? (
        <div className="chips">
          {selected.map((f) => (
            <button
              key={f}
              type="button"
              className="chip"
              title={`Deselect ${countyInfo(f)!.name} County`}
              onClick={() => dispatch({ type: 'toggle', fips: f })}
            >
              {countyInfo(f)!.short}
              <span aria-hidden>×</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="hint">Click or drag across counties to select, or search by name.</p>
      )}
    </Section>
  );
}
