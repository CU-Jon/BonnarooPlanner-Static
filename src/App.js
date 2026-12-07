// src/App.js
import React, { useState, useEffect, useRef } from 'react';
import PlannerBuilder from './components/PlannerBuilder';
import PlannerView from './components/PlannerView';
import Footer from './components/Footer';
import {
  HTML_TITLE_FALLBACK,
  HTML_TITLE_TEMPLATE,
  availableYears,
  newestConfiguredYear
} from './config';
import { fetchFestivalYear } from './utils/festivalYearUtils';
import { savePlan, loadPlan } from './utils/plannerExporter';
import { decodeSelections } from './utils/shareUtils';

export default function App() {
  const [view, setView] = useState('builder');
  const [selections, setSelections] = useState([]);
  const [festival, setFestival] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pendingLoad, setPendingLoad] = useState(null);
  const fileInputRef = useRef(null);
  const year = festival?.year ?? null;

  useEffect(() => {
    let active = true;
    async function init() {
      const search = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const requestedYear = Number(search.get('year'));
      const shareParam = hash.get('share');
      const sharedPlan = shareParam ? decodeSelections(shareParam) : null;
      const sharedYear = Number(sharedPlan?.year);
      let initialYear = availableYears.includes(requestedYear) ? requestedYear : newestConfiguredYear;
      if (Number.isInteger(sharedYear) && sharedYear >= 1000 && sharedYear <= 9999) {
        initialYear = sharedYear;
      }

      const loadedFestival = initialYear === null ? null : await fetchFestivalYear(initialYear);
      if (!active) return;
      setFestival(loadedFestival);
      if (loadedFestival?.hasSchedule && loadedFestival.year === sharedYear) {
        const decoded = decodeSelections(shareParam, loadedFestival.schedule);
        setSelections(decoded?.selections ?? []);
      }
      setLoading(false);
    }
    init();
    return () => { active = false; };
  }, []);

  function handleBuild(allSelections) {
    setSelections(allSelections);
    setView('planner');
  }

  function handleRestart() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    handleYearChange(newestConfiguredYear);
  }

  async function handleYearChange(newYear, newSelections = []) {
    setLoading(true);
    setFestival(newYear === null ? null : await fetchFestivalYear(newYear));
    setSelections(newSelections);
    setView('builder');
    setLoading(false);
  }

  function handleSavePlan() {
    if (!selections.length) {
      alert('No events selected to save.');
      return;
    }
    savePlan(selections, year);
  }

  function triggerLoadPlan() {
    fileInputRef.current && fileInputRef.current.click();
  }

  async function handleLoadPlanFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    e.target.value = '';
    try {
      const data = await loadPlan(file);
      if (data.year !== year) {
        setPendingLoad(data);
      } else {
        setSelections(data.selections);
        setView('builder');
      }
    } catch (err) {
      alert(`Could not load plan: ${err}`);
    }
  }

  function applyPendingWithYear(useYear) {
    const pending = pendingLoad;
    setPendingLoad(null);
    if (useYear !== year) {
      handleYearChange(useYear, pending.selections);
      return;
    }
    setSelections(pending.selections);
    setView('builder');
  }

  useEffect(() => {
    if (!year) {
      document.title = HTML_TITLE_FALLBACK;
    } else {
      document.title = HTML_TITLE_TEMPLATE.replace('{year}', year);
    }
  }, [year]);

  return (
    <div className="page-wrap">
      <header className="site-header">
        <div className="site-header-home no-print">
          <a href="/" className="btn btn-home">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Home
          </a>
        </div>
        <img src="/assets/logo.svg" alt="The Arch" className="site-header-logo" />
        <h1>
          Bonnaroo <span>{year || ''}</span> Planner
        </h1>
        {festival?.hasSchedule && <p>Build your perfect festival schedule</p>}
      </header>

      <main>
        {loading && (
          <div className="loading-status">Loading schedule...</div>
        )}

        {!loading && view === 'builder' && festival && (
          <PlannerBuilder
            festival={festival}
            setYear={handleYearChange}
            onBuild={handleBuild}
            initialSelections={selections}
            onLoad={triggerLoadPlan}
          />
        )}

        {!loading && view === 'planner' && (
          <PlannerView
            selections={selections}
            year={year}
            onRestart={handleRestart}
            onBack={() => setView('builder')}
            onSave={handleSavePlan}
          />
        )}
      </main>

      <Footer />

      <input
        type="file"
        accept=".json"
        ref={fileInputRef}
        style={{ display: 'none' }}
        onChange={handleLoadPlanFile}
      />

      {pendingLoad && (
        <div className="modal-backdrop">
          <div className="modal">
            <h2>Year Mismatch</h2>
            <p>
              This plan was saved for Bonnaroo <strong>{pendingLoad.year}</strong>,
              but you currently have <strong>{year}</strong> loaded.
              How would you like to load it?
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-build"
                onClick={() => applyPendingWithYear(pendingLoad.year)}
              >
                Switch to {pendingLoad.year}
              </button>
              {festival?.hasSchedule && (
                <button
                  type="button"
                  className="btn btn-save"
                  onClick={() => applyPendingWithYear(year)}
                >
                  Load with current year ({year})
                </button>
              )}
              <button
                type="button"
                className="btn btn-back"
                onClick={() => setPendingLoad(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
