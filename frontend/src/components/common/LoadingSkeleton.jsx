import React from 'react';

export const SkeletonTable = ({ rows = 4, cols = 4 }) => (
  <div className="data-table-wrapper" aria-busy="true">
    <table className="data-table">
      <tbody>
        {Array.from({ length: rows }).map((_, r) => (
          <tr key={r}>
            {Array.from({ length: cols }).map((__, c) => (
              <td key={c}><div className="skeleton" style={{ height: 14, width: c === 0 ? '70%' : '50%' }} /></td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const SkeletonCardList = ({ count = 3 }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }} aria-busy="true">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="card-surface" style={{ padding: 24 }}>
        <div className="skeleton" style={{ height: 18, width: '55%', marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 12, width: '90%', marginBottom: 8 }} />
        <div className="skeleton" style={{ height: 12, width: '65%' }} />
      </div>
    ))}
  </div>
);

export const SkeletonMetricGrid = ({ count = 4 }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }} aria-busy="true">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="card-surface" style={{ padding: 20 }}>
        <div className="skeleton" style={{ height: 12, width: '40%', marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 28, width: '55%' }} />
      </div>
    ))}
  </div>
);
