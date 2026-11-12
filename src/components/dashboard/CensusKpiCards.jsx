import React from 'react';
import { UsersIcon } from '../../assets/Icons';
import './KpiCards.css';

const SvgHome = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const CensusKpiCards = React.memo(({ occupiedLots, totalLots, occupancyRate, totalPopulation, totalSeniors, totalPwds }) => {
  const cards = [
    {
      label: 'Subdivision Lot Occupancy',
      value: `${occupiedLots} / ${totalLots}`,
      desc: `${occupancyRate}% Occupied`,
      iconClass: 'lots',
      svg: <SvgHome />,
    },
    {
      label: 'Registered Population',
      value: totalPopulation,
      desc: 'Total headcount across active households',
      iconClass: 'people',
      svg: <UsersIcon />,
    },
    {
      label: 'Senior Citizens (60+)',
      value: totalSeniors,
      desc: 'Priority emergency & disaster assistance',
      iconClass: 'seniors',
      svg: <UsersIcon />,
    },
    {
      label: 'PWD Occupants',
      value: totalPwds,
      desc: 'Specialized evacuation & response registry',
      iconClass: 'pwd',
      svg: <UsersIcon />,
    }
  ];

  return (
    <div className="kpi-grid">
      {cards.map((card) => (
        <div className="kpi-card" key={card.label}>
          <div className={`kpi-icon ${card.iconClass}`}>{card.svg}</div>
          <div className="kpi-content">
            <span className="kpi-value">{card.value}</span>
            <span className="kpi-label">{card.label}</span>
            {card.desc && <span className="kpi-desc" style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>{card.desc}</span>}
          </div>
        </div>
      ))}
    </div>
  );
});

export default CensusKpiCards;
