import React, { useEffect, useId, useState } from 'react';
import Markdown from 'react-markdown';
import { findLatestArchivedYear } from '../utils/festivalYearUtils';
import '../styles/shared/festival-year-notice.css';

export default function FestivalYearNotice({ festival }) {
  const { year, yearOff, notice } = festival;
  const headingId = useId();
  const [archiveYear, setArchiveYear] = useState(null);

  useEffect(() => {
    if (!yearOff) return;
    let active = true;
    findLatestArchivedYear(year).then(latestYear => {
      if (active) setArchiveYear(latestYear);
    });
    return () => { active = false; };
  }, [year, yearOff]);

  const title = notice.title || (yearOff ? `Bonnaroo is taking ${year} off` : `Bonnaroo ${year} update`);

  return (
    <section className="festival-year-notice" aria-labelledby={headingId}>
      <h2 id={headingId}>{title}</h2>
      {notice.markdown && (
        <div className="festival-year-notice-body">
          <Markdown skipHtml components={{ h1: 'h3', h2: 'h3' }}>{notice.markdown}</Markdown>
        </div>
      )}
      {yearOff && archiveYear !== null && (
        <a className="btn btn-save festival-year-archive-link" href={`/planner/?year=${archiveYear}`}>
          Browse {archiveYear} schedule
        </a>
      )}
    </section>
  );
}
