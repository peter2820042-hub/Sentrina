import React from 'react';
import BillingPage from '../../components/shared/BillingPage';

function Billing({ user }) {
  return <BillingPage user={user} role="staff" />;
}

export default Billing;
