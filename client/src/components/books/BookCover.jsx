import { useEffect, useMemo, useState } from 'react';
import { getBookCoverCandidates, getCategoryMeta } from '../../utils/bookCover.js';

function getTitleMonogram(title) {
  if (!title) return 'B';
  const words = String(title).trim().split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export default function BookCover({ book, size = 'card', className = '' }) {
  const title = book?.title || 'Untitled Book';
  const category = book?.category || 'Catalog';
  const isbn = book?.isbn || '';
  const coverImageUrl = book?.cover_image_url || '';
  const authors = Array.isArray(book?.authors)
    ? book.authors
    : typeof book?.authors === 'string' && book.authors.trim()
      ? [book.authors.trim()]
      : [];

  const candidates = useMemo(
    () => getBookCoverCandidates(coverImageUrl, isbn),
    [coverImageUrl, isbn]
  );
  const candidatesKey = candidates.join('|');

  const [candidateIndex, setCandidateIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setCandidateIndex(0);
    setLoaded(false);
  }, [candidatesKey]);

  const currentSrc = candidates[candidateIndex] || null;
  const theme = getCategoryMeta(category);

  function advanceCandidate() {
    setLoaded(false);
    setCandidateIndex((prev) => prev + 1);
  }

  function handleLoad(event) {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    if (naturalWidth < 10 || naturalHeight < 10) {
      advanceCandidate();
      return;
    }
    setLoaded(true);
  }

  const fallbackStyle = {
    '--cover-from': theme.coverFrom,
    '--cover-to': theme.coverTo,
  };

  return (
    <div
      className={`book-cover book-cover--${size} ${
        loaded ? 'book-cover--loaded' : ''
      } ${className}`.trim()}
      style={fallbackStyle}
    >
      <div className="book-cover-fallback" aria-hidden={Boolean(currentSrc && loaded)}>
        <span className="book-cover-spine" />
        {size === 'thumb' ? (
          <span className="book-cover-monogram">{getTitleMonogram(title)}</span>
        ) : (
          <div className="book-cover-fallback-inner">
            <span className="book-cover-fallback-cat">{category}</span>
            <span className="book-cover-fallback-title">{title}</span>
            {authors.length > 0 && (
              <span className="book-cover-fallback-author">
                {authors.slice(0, 2).join(', ')}
              </span>
            )}
          </div>
        )}
      </div>

      {currentSrc && (
        <img
          key={currentSrc}
          src={currentSrc}
          alt={`Cover of ${title}`}
          loading="lazy"
          decoding="async"
          className={`book-cover-img ${loaded ? 'book-cover-img--visible' : ''}`}
          onLoad={handleLoad}
          onError={advanceCandidate}
        />
      )}
    </div>
  );
}
